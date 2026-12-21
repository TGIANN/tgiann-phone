---Paid plans of social profiles (premium, verified badge): purchase as a one-time, timed or renewing plan,
---cancel/resume, and the loop that renews subscriptions and ends expired plans. Admin grants are never charged.
---Each plan keeps its state in <plan>_until/_admin/_auto/_citizenid/_since/_lifetime columns; verified also keeps
---the `verified` flag every reader uses in sync.

---@class (exact) SocialPlans
---@field list SocialPlan[]
---@field isPlan fun(plan: any):boolean
---@field settingsOf fun(app: string, plan: SocialPlan):SocialPlanSettings?
---@field graceOf fun(app: string, plan: SocialPlan):number
---@field log fun(app: string, plan: SocialPlan, profileId: number, kind: SocialPlanLogKind, amount: number, by?: string)
---@field holds fun(row: SocialProfileRow, plan: SocialPlan):boolean
---@field holdsSql fun(app: string, plan: SocialPlan, alias: string):string, any[]
---@field syncVerified fun(app: string, profileId: number):boolean
---@field status fun(row: SocialProfileRow, plan: SocialPlan):SocialPlanStatus
---@field payerOf fun(row: SocialProfileRow, plan: SocialPlan):string?
---@field charge fun(citizenid: string, amount: number, settings: SocialPlanSettings):boolean
---@field buy fun(app: string, plan: SocialPlan, row: SocialProfileRow, citizenid: string):boolean, string?
---@field cancel fun(app: string, plan: SocialPlan, row: SocialProfileRow):boolean, string?
---@field resume fun(app: string, plan: SocialPlan, row: SocialProfileRow):boolean, string?
---@field adminSet fun(app: string, plan: SocialPlan, profileId: number, mode: "permanent"|"days"|"revoke", days?: number, by: string)
---@field run fun()
SocialPlans = {} --@as SocialPlans

local DAY = 86400000
local LOOP_SECONDS = 600
local BATCH = 200
local running = false
---"app:plan:profileId" with a purchase in progress.
---@type table<string, boolean>
local busy = {}
---"app:plan" -> epoch ms of the previous loop pass.
---@type table<string, number>
local lastPass = {}

SocialPlans.list = { "premium", "verified" } --@as SocialPlan[]

local PLANS = { premium = true, verified = true }

---@param plan any
---@return boolean
function SocialPlans.isPlan(plan)
    return PLANS[plan] == true
end

---@param app string
---@param plan SocialPlan
---@return SocialPlanSettings?
function SocialPlans.settingsOf(app, plan)
    local instance = SocialApp.get(app)
    local hook = instance and instance.hooks.plan
    local settings = hook and hook(plan) or nil
    if settings then settings.app = app end
    return settings
end

---Grace time (ms) a failed renewal keeps the plan on.
---@param app string
---@param plan SocialPlan
---@return number
function SocialPlans.graceOf(app, plan)
    local settings = SocialPlans.settingsOf(app, plan)
    return settings and math.max(0, math.floor(tonumber(settings.graceDays) or 0)) * DAY or 0
end

---@param row SocialProfileRow
---@param plan SocialPlan
---@param field "until"|"admin"|"auto"|"citizenid"|"since"|"lifetime"
---@return any
local function col(row, plan, field)
    return row[plan .. "_" .. field]
end

---@param app string
---@param plan SocialPlan
---@param profileId number
---@param kind SocialPlanLogKind
---@param amount number
---@param by? string
function SocialPlans.log(app, plan, profileId, kind, amount, by)
    MySQL.insert.await(
        "INSERT INTO tgiann_phone_social_premium_log (app, product, profile_id, kind, amount, at, `by`) VALUES (?, ?, ?, ?, ?, ?, NULLIF(?, ''))",
        { app, plan, profileId, kind, math.floor(amount or 0), SocialApp.now(), by and tostring(by):sub(1, 60) or "" }
    )
end

---@param app string
---@param plan SocialPlan
---@param profileId number
---@param event SocialPlanEvent
---@param amount? number
local function emit(app, plan, profileId, event, amount)
    local instance = SocialApp.get(app)
    local hook = instance and instance.hooks.onPlan
    if hook then hook(plan, profileId, event, amount) end
end

---Plan held right now: admin grant, bought for good, inside the paid period, or inside the grace days of a failed renewal.
---@param row SocialProfileRow
---@param plan SocialPlan
---@return boolean
function SocialPlans.holds(row, plan)
    if SocialApp.bool(col(row, plan, "admin")) or SocialApp.bool(col(row, plan, "lifetime")) then return true end
    local untilAt = tonumber(col(row, plan, "until"))
    if not untilAt then return false end
    local grace = SocialApp.bool(col(row, plan, "auto")) and row.app and SocialPlans.graceOf(row.app, plan) or 0
    return untilAt + grace > SocialApp.now()
end

---SQL condition (1/0) matching holds() for a profiles alias.
---`alias`: profiles table alias.
---Returns `sql`, `params`.
---@param app string
---@param plan SocialPlan
---@param alias string
---@return string, any[]
function SocialPlans.holdsSql(app, plan, alias)
    local p = alias .. "." .. plan
    local sql = ("(%s_admin = 1 OR %s_lifetime = 1 OR (%s_until IS NOT NULL AND %s_until + (CASE WHEN %s_auto = 1 THEN ? ELSE 0 END) > ?))")
        :format(p, p, p, p, p)
    return sql, { SocialPlans.graceOf(app, plan), SocialApp.now() }
end

---Writes the `verified` flag readers use from the plan columns; returns whether it changed.
---Returns `changed`.
---@param app string
---@param profileId number
---@return boolean
function SocialPlans.syncVerified(app, profileId)
    local holds, params = SocialPlans.holdsSql(app, "verified", "p")
    local changed = MySQL.update.await(
        ("UPDATE tgiann_phone_social_profiles p SET p.verified = %s WHERE p.app = ? AND p.id = ? AND p.verified <> %s"):format(holds, holds),
        { params[1], params[2], app, profileId, params[1], params[2] }
    )
    return (tonumber(changed) or 0) > 0
end

---@param app string
---@param plan SocialPlan
---@param profileId number
local function afterChange(app, plan, profileId)
    if plan == "verified" then SocialPlans.syncVerified(app, profileId) end
end

---@param row SocialProfileRow
---@param plan SocialPlan
---@return SocialPlanStatus
function SocialPlans.status(row, plan)
    local admin = SocialApp.bool(col(row, plan, "admin"))
    local lifetime = SocialApp.bool(col(row, plan, "lifetime"))
    local auto = SocialApp.bool(col(row, plan, "auto"))
    local untilAt = tonumber(col(row, plan, "until"))
    local now = SocialApp.now()
    return {
        on = SocialPlans.holds(row, plan),
        admin = admin,
        lifetime = lifetime,
        auto = auto,
        ["until"] = untilAt,
        since = tonumber(col(row, plan, "since")),
        inGrace = not admin and not lifetime and auto and untilAt ~= nil and untilAt <= now and untilAt + SocialPlans.graceOf(row.app, plan) > now,
    }
end

---Citizen who pays: the one who bought it, else an online character of the account, else the last saved one.
---@param row SocialProfileRow
---@param plan SocialPlan
---@return string?
function SocialPlans.payerOf(row, plan)
    local payer = col(row, plan, "citizenid")
    if type(payer) == "string" and payer ~= "" then return payer end
    local instance = SocialApp.get(row.app)
    local hook = instance and instance.hooks.payerOf
    return hook and hook(row.account_id) or nil
end

---Takes the whole amount from the citizen's bank, cash or the custom money account, or nothing.
---@param citizenid string
---@param amount number
---@param settings SocialPlanSettings
---@return boolean
function SocialPlans.charge(citizenid, amount, settings)
    if settings.moneyType == "cash" then return MoneyUtility.chargeAccount(citizenid, "cash", amount) end
    if settings.moneyType == "custom" then return MoneyUtility.chargeAccount(citizenid, settings.customAccount, amount) end
    return MoneyUtility.chargeBank(citizenid, amount, settings.reason, (settings.app or "social") .. "-" .. settings.plan, "subscription")
end

---Plan money goes to the city treasury ledger when billing runs; without billing it simply leaves the economy.
---A custom currency is not money, it never reaches the ledger.
---@param amount number
---@param settings SocialPlanSettings
local function toTreasury(amount, settings)
    if amount <= 0 or settings.moneyType == "custom" then return end
    local instance = SocialApp.get(settings.app)
    local hook = instance and instance.hooks.onRevenue
    if hook then hook(amount, settings.plan) end
end

---`citizenid`: payer.
---Returns `ok`, `error`.
---@param app string
---@param plan SocialPlan
---@param row SocialProfileRow
---@param citizenid string
---@return boolean, string?
function SocialPlans.buy(app, plan, row, citizenid)
    local settings = SocialPlans.settingsOf(app, plan)
    if not settings or not settings.active then return false, ("UI_SOCIAL_MSG_%s_OFF"):format(plan:upper()) end
    local now = SocialApp.now()
    if SocialApp.bool(col(row, plan, "admin")) or SocialApp.bool(col(row, plan, "lifetime")) or (tonumber(col(row, plan, "until")) or 0) > now then
        return false, ("UI_SOCIAL_MSG_%s_ALREADY"):format(plan:upper())
    end
    local key = ("%s:%s:%d"):format(app, plan, row.id)
    if busy[key] then return false, "UI_SOCIAL_MSG_COOLDOWN" end
    busy[key] = true
    local price = math.max(0, math.floor(settings.price or 0))
    if not SocialPlans.charge(citizenid, price, settings) then
        busy[key] = nil
        return false, "UI_SOCIAL_MSG_NO_MONEY"
    end
    toTreasury(price, settings)
    local once = settings.mode == "once"
    local untilAt = once and 0 or now + math.max(1, settings.periodDays) * DAY
    MySQL.update.await(
        ("UPDATE tgiann_phone_social_profiles SET %s_until = NULLIF(?, 0), %s_since = COALESCE(%s_since, ?), %s_auto = ?, %s_lifetime = ?, %s_citizenid = ? WHERE app = ? AND id = ?")
            :format(plan, plan, plan, plan, plan, plan),
        { untilAt, now, settings.mode == "subscription" and 1 or 0, once and 1 or 0, citizenid, app, row.id }
    )
    afterChange(app, plan, row.id)
    SocialPlans.log(app, plan, row.id, "buy", price, citizenid)
    busy[key] = nil
    return true
end

---Turns auto renewal off; the plan stays until the paid period ends.
---Returns `ok`, `error`.
---@param app string
---@param plan SocialPlan
---@param row SocialProfileRow
---@return boolean, string?
function SocialPlans.cancel(app, plan, row)
    if SocialApp.bool(col(row, plan, "admin")) or not SocialApp.bool(col(row, plan, "auto")) or not col(row, plan, "until") then return false, "UI_SOCIAL_MSG_FAILED" end
    MySQL.update.await(("UPDATE tgiann_phone_social_profiles SET %s_auto = 0 WHERE app = ? AND id = ?"):format(plan), { app, row.id })
    afterChange(app, plan, row.id)
    SocialPlans.log(app, plan, row.id, "cancel", 0, nil)
    return true
end

---Turns auto renewal back on while the paid period still runs (subscription plans only).
---Returns `ok`, `error`.
---@param app string
---@param plan SocialPlan
---@param row SocialProfileRow
---@return boolean, string?
function SocialPlans.resume(app, plan, row)
    local settings = SocialPlans.settingsOf(app, plan)
    if not settings or settings.mode ~= "subscription" then return false, "UI_SOCIAL_MSG_FAILED" end
    if SocialApp.bool(col(row, plan, "admin")) or (tonumber(col(row, plan, "until")) or 0) <= SocialApp.now() then return false, "UI_SOCIAL_MSG_FAILED" end
    MySQL.update.await(("UPDATE tgiann_phone_social_profiles SET %s_auto = 1 WHERE app = ? AND id = ? AND %s_admin = 0"):format(plan, plan), { app, row.id })
    return true
end

---Admin grant: permanent, a number of extra days, or a full revoke (purchases included).
---@param app string
---@param plan SocialPlan
---@param profileId number
---@param mode "permanent"|"days"|"revoke"
---@param days? number
---@param by string
function SocialPlans.adminSet(app, plan, profileId, mode, days, by)
    local now = SocialApp.now()
    if mode == "permanent" then
        MySQL.update.await(("UPDATE tgiann_phone_social_profiles SET %s_admin = 1, %s_since = COALESCE(%s_since, ?) WHERE app = ? AND id = ?"):format(plan, plan, plan), { now, app, profileId })
        SocialPlans.log(app, plan, profileId, "grant", 0, by)
    elseif mode == "revoke" then
        MySQL.update.await(("UPDATE tgiann_phone_social_profiles SET %s_admin = 0, %s_lifetime = 0, %s_until = NULL, %s_auto = 0 WHERE app = ? AND id = ?"):format(plan, plan, plan, plan), { app, profileId })
        SocialPlans.log(app, plan, profileId, "revoke", 0, by)
    else
        local extra = assert(days, "SocialPlans.adminSet: mode \"days\" needs days")
        MySQL.update.await(
            ("UPDATE tgiann_phone_social_profiles SET %s_until = GREATEST(COALESCE(%s_until, 0), ?) + ?, %s_admin = 0, %s_since = COALESCE(%s_since, ?) WHERE app = ? AND id = ?"):format(plan, plan, plan, plan, plan),
            { now, extra * DAY, now, app, profileId }
        )
        SocialPlans.log(app, plan, profileId, "grant", 0, by)
    end
    afterChange(app, plan, profileId)
end

---Returns `at` (epoch ms of the last failed renewal).
---@param app string
---@param plan SocialPlan
---@param profileId number
---@return number?
local function lastFailAt(app, plan, profileId)
    return tonumber(MySQL.scalar.await(
        "SELECT MAX(at) FROM tgiann_phone_social_premium_log WHERE app = ? AND product = ? AND profile_id = ? AND kind = 'fail'",
        { app, plan, profileId }
    ))
end

---One due subscription: renew, record a failure inside the grace days, or end it. Only subscription plans renew.
---@param app string
---@param plan SocialPlan
---@param settings SocialPlanSettings
---@param row SocialProfileRow
local function renewRow(app, plan, settings, row)
    local now = SocialApp.now()
    local untilAt = tonumber(col(row, plan, "until")) or now
    local period = math.max(1, settings.periodDays) * DAY
    local price = math.max(0, math.floor(settings.price or 0))
    local renews = settings.active and settings.mode == "subscription"
    local payer = renews and SocialPlans.payerOf(row, plan) or nil
    if payer and SocialPlans.charge(payer, price, settings) then
        toTreasury(price, settings)
        local nextAt = untilAt + period
        if nextAt <= now then nextAt = now + period end
        MySQL.update.await(
            ("UPDATE tgiann_phone_social_profiles SET %s_until = ?, %s_citizenid = ? WHERE app = ? AND id = ? AND %s_admin = 0 AND %s_auto = 1"):format(plan, plan, plan, plan),
            { nextAt, payer, app, row.id }
        )
        afterChange(app, plan, row.id)
        SocialPlans.log(app, plan, row.id, "renew", price, payer)
        emit(app, plan, row.id, "renewed", price)
        return
    end
    if not renews or now > untilAt + math.max(0, settings.graceDays) * DAY then
        MySQL.update.await(("UPDATE tgiann_phone_social_profiles SET %s_auto = 0 WHERE app = ? AND id = ? AND %s_admin = 0"):format(plan, plan), { app, row.id })
        afterChange(app, plan, row.id)
        SocialPlans.log(app, plan, row.id, "expire", 0, nil)
        emit(app, plan, row.id, "expired")
        return
    end
    local failAt = lastFailAt(app, plan, row.id)
    if not failAt or now - failAt >= DAY then SocialPlans.log(app, plan, row.id, "fail", price, payer) end
    if not failAt or failAt < untilAt then emit(app, plan, row.id, "failed", price) end
end

---Non-renewing plans (cancelled or timed) whose paid period ran out since the previous pass: their badge goes away.
---@param app string
---@param plan SocialPlan
---@param from number
---@param to number
local function endLapsed(app, plan, from, to)
    local rows = MySQL.query.await(
        ("SELECT id FROM tgiann_phone_social_profiles WHERE app = ? AND %s_admin = 0 AND %s_lifetime = 0 AND %s_auto = 0 AND %s_until > ? AND %s_until <= ? LIMIT ?"):format(plan, plan, plan, plan, plan),
        { app, from, to, BATCH }
    ) or {}
    for _, row in ipairs(rows) do
        afterChange(app, plan, row.id)
        emit(app, plan, row.id, "ended")
        Wait(50)
    end
end

---Verified flags whose plan ran out while the server was down or between passes.
---@param app string
local function clearStaleVerified(app)
    local holds, params = SocialPlans.holdsSql(app, "verified", "p")
    local rows = MySQL.query.await(
        ("SELECT p.id FROM tgiann_phone_social_profiles p WHERE p.app = ? AND p.verified = 1 AND NOT %s LIMIT ?"):format(holds),
        { app, params[1], params[2], BATCH }
    ) or {}
    for _, row in ipairs(rows) do
        if SocialPlans.syncVerified(app, row.id) then emit(app, "verified", row.id, "ended") end
        Wait(50)
    end
end

---One pass over every app and plan.
function SocialPlans.run()
    if running then return end
    running = true
    for app in pairs(SocialApp.instances) do
        for _, plan in ipairs(SocialPlans.list) do
            local settings = SocialPlans.settingsOf(app, plan)
            if settings then
                local now = SocialApp.now()
                local rows = MySQL.query.await(
                    ("SELECT * FROM tgiann_phone_social_profiles WHERE app = ? AND %s_admin = 0 AND %s_auto = 1 AND %s_until IS NOT NULL AND %s_until <= ? ORDER BY %s_until LIMIT ?"):format(plan, plan, plan, plan, plan),
                    { app, now, BATCH }
                ) or {}
                for _, row in ipairs(rows) do
                    renewRow(app, plan, settings, row)
                    Wait(50)
                end
                local passKey = app .. ":" .. plan
                if lastPass[passKey] then endLapsed(app, plan, lastPass[passKey], now) end
                lastPass[passKey] = now
                if plan == "verified" then clearStaleVerified(app) end
            end
        end
    end
    running = false
end

MySQL.ready(function()
    CreateThread(function()
        while true do
            SocialPlans.run()
            Wait(LOOP_SECONDS * 1000)
        end
    end)
end)
