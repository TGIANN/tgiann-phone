---Bank app: thin bridge to the tgiann-bank API exports plus live deltas through its hooks.
---Every session that loaded the bank snapshot keeps receiving deltas (even with the UI closed)
---until the player drops.

local BANK = "tgiann-bank"

---sources that loaded the bank snapshot.
---@type table<number, boolean>
local loaded = {}

-- Who gets an account's deltas: built from each loaded snapshot and kept current by the accountAdded /
-- accountRemoved / accountDeleted hooks, so a hook only visits that account's phones instead of every
-- phone that ever opened the app
---iban -> sources whose snapshot has the account.
---@type table<string, table<number, true>>
local viewers = {}
---source -> ibans of its snapshot.
---@type table<number, table<string, true>>
local viewing = {}
---source -> citizenid of its snapshot.
---@type table<number, string>
local loadedCid = {}

---@param source number
---@param iban string
local function watch(source, iban)
    viewers[iban] = viewers[iban] or {}
    viewers[iban][source] = true
    viewing[source] = viewing[source] or {}
    viewing[source][iban] = true
end

---@param source number
---@param iban string
local function unwatch(source, iban)
    local set = viewers[iban]
    if set then
        set[source] = nil
        if not next(set) then viewers[iban] = nil end
    end
    if viewing[source] then viewing[source][iban] = nil end
end

---@param source number
local function unwatchAll(source)
    for iban in pairs(viewing[source] or {}) do unwatch(source, iban) end
    viewing[source] = nil
    loadedCid[source] = nil
end

---@return boolean
local function bankReady()
    return IsResourceStarted(BANK)
end

---@param source number
---@return PhoneSession?
local function getReadySession(source)
    local session = Sessions.getReady(source)
    if not session then return nil end
    return session
end

---@param source number
---@param cb fun(session: PhoneSession):table
---@return table
local function withSession(source, cb)
    if not bankReady() then return { ok = false, error = "UI_BANK_UNAVAILABLE" } end
    local session = getReadySession(source)
    if not session then return { ok = false, error = "UI_BANK_UNAVAILABLE" } end
    return cb(session)
end

-- ---------------------------------------------------------------------------
-- Simple bank (no tgiann-bank): one card on the framework bank money, send by phone number.
-- Requests go through money cards in Messages.
-- ---------------------------------------------------------------------------

---@param session PhoneSession
---@return table
local function simpleAccount(session)
    return {
        id = 1,
        iban = session:getNumber() or "",
        type = "player_main",
        owner = session.citizenid,
        name = session:getDisplayName(),
        balance = PhoneMoney.balance(session),
        notifications = {},
        perms = { can_transfer = true, can_view_balance = true },
    }
end

---@param handler fun(session: PhoneSession, data: table):table
---@return fun(source: integer, data: any):table
local function simple(handler)
    return
        ---@param source integer
        ---@param data any
        ---@return table
        function(source, data)
            local session = getReadySession(source)
            if not session then return { ok = false, error = "UI_BANK_UNAVAILABLE" } end
            return handler(session, type(data) == "table" and data or {})
        end
end

-- ai-core: the simple bank shows the character's "bank" movements from ai-core's ledger (read only)
local AI_CORE = config.framework == "aicore"
local HISTORY_LIMIT = 200
-- the simple bank's one account (simpleAccount's id)
local LEDGER_ACCOUNT_ID = 1
---@type table<string, number>
local PERIOD_SECONDS = { day = 86400, week = 604800, month = 2592000 }

---`timestamp`: epoch seconds.
---@param amount number
---@param reason string
---@param balance number
---@param timestamp number
---@param id number
---@param accountId number
---@param actor? string
---@return table
local function ledgerRow(amount, reason, balance, timestamp, id, accountId, actor)
    return {
        id = id,
        accountid = accountId,
        type = amount < 0 and "outcome" or "income",
        amount = math.abs(amount),
        timestamp = timestamp,
        name = reason,
        balance = balance,
        actor = actor,
    }
end

---ai-core's ledger rows of the player's bank account for a period (ai-lib `money.history`, waits)
---@param session PhoneSession
---@param period string
---@return table[]
local function ledgerHistory(session, period)
    local seconds = PERIOD_SECONDS[period]
    local page = tgiLib.GetMoneyHistory({ source = session.source, account = "bank" }, {
        since = seconds and os.time() - seconds or nil,
        limit = HISTORY_LIMIT,
    })
    local history = {}
    ---@type table<string, any>[]
    local rows = page.rows or {}
    for i, row in ipairs(rows) do
        history[i] = ledgerRow(row.amount, row.reason, row.balance, row.at, row.id, LEDGER_ACCOUNT_ID, row.actor)
    end
    return history
end

local SIMPLE = {
    bankData = simple(function(session)
        loaded[session.source] = true
        return { ok = true, simple = true, ledger = AI_CORE, citizenid = session.citizenid, myNumber = session:getNumber(), accounts = { simpleAccount(session) }, historyChannels = {} }
    end),
    bankHistory = simple(function(session, data)
        if not AI_CORE then return { ok = true, history = {} } end
        return { ok = true, history = ledgerHistory(session, tostring(data.period or "month")) }
    end),
    bankTransfer = simple(function(session, data)
        local ok, err, target = PhoneMoney.send(session, tostring(data.target or ""), data.amount, data.note)
        if not ok then return { ok = false, message = err } end
        return { ok = true, message = "UI_MONEY_SENT", params = { tonumber(data.amount) or 0, target and target.name or "" } }
    end),
    bankResolveTarget = simple(function(_, data)
        local target = PhoneMoney.target(tostring(data.target or ""))
        if not target then return { ok = false, error = "UI_BANK_TARGET_NOT_FOUND" } end
        return { ok = true, iban = target.number }
    end),
}

---Callback that answers from tgiann-bank while it runs and from the simple bank otherwise.
---@param name string
---@param handler fun(source: number, data: any):table
local function register(name, handler)
    lib.callback.register("tgiann-phone:" .. name,
        ---@param data any
        function(source, data)
            if bankReady() or not SIMPLE[name] then return handler(source, data) end
            return SIMPLE[name](source, data)
        end)
end

---Bank results carry a lang key in `message`; the UI shows it through the phone lang table.
---@param result table
---@return table
local function fromBankResult(result)
    if type(result) ~= "table" then return { ok = false, error = "UI_BANK_FAILED" } end
    return { ok = result.success == true, message = result.message, params = result.params, data = result }
end

register("bankData", function(source)
    return withSession(source, function(session)
        loaded[source] = true
        local accounts = exports[BANK]:GetPlayerAccounts(session.citizenid)
        unwatchAll(source)
        loadedCid[source] = session.citizenid
        for i = 1, #accounts do watch(source, accounts[i].iban) end
        return {
            ok = true,
            citizenid = session.citizenid,
            myNumber = session:getNumber(),
            accounts = accounts,
            historyChannels = exports[BANK]:GetHistoryChannels(),
        }
    end)
end)

register("bankHistory", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        local history = exports[BANK]:GetHistory(session.citizenid, data.iban, data.period)
        if not history then return { ok = false, error = "UI_BANK_NO_ACCESS" } end
        return { ok = true, history = history }
    end)
end)

register("bankTransfer", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:Transfer(session.citizenid, data.iban, data.target, tonumber(data.amount) or 0, data.note))
    end)
end)

register("bankAsk", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:AskMoney(session.citizenid, data.iban, data.target, tonumber(data.amount) or 0))
    end)
end)

register("bankNotification", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:HandleNotification(session.citizenid, tonumber(data.id) or 0, data.action))
    end)
end)

register("bankCreateAccount", function(source)
    return withSession(source, function(session)
        return fromBankResult(exports[BANK]:CreateAccount(session.citizenid))
    end)
end)

register("bankDeleteAccount", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:DeleteAccount(session.citizenid, data.iban))
    end)
end)

register("bankLeaveAccount", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:LeaveSharedAccount(session.citizenid, data.iban))
    end)
end)

register("bankRename", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:RenameAccount(session.citizenid, data.iban, data.name))
    end)
end)

register("bankSetCardColor", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:SetCardColor(session.citizenid, data.iban, data.color))
    end)
end)

register("bankSharedUsers", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        local users = exports[BANK]:GetSharedUsers(session.citizenid, data.iban)
        if not users then return { ok = false, error = "UI_BANK_NO_ACCESS" } end
        return { ok = true, users = users }
    end)
end)

register("bankAddSharedUser", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:AddSharedUser(session.citizenid, data.iban, data.target))
    end)
end)

register("bankRemoveSharedUser", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:RemoveSharedUser(session.citizenid, data.iban, data.citizenid))
    end)
end)

register("bankSetPerm", function(source, data)
    return withSession(source, function(session)
        if type(data) ~= "table" then return { ok = false } end
        return fromBankResult(exports[BANK]:SetSharedUserPerm(session.citizenid, data.iban, data.citizenid, data.perm, data.value == true))
    end)
end)

---Resolves a typed target (IBAN or phone number) so the UI can confirm before sending.
register("bankResolveTarget", function(source, data)
    return withSession(source, function()
        if type(data) ~= "table" then return { ok = false } end
        local iban = exports[BANK]:ResolveIban(data.target)
        if not iban then return { ok = false, error = "UI_BANK_TARGET_NOT_FOUND" } end
        return { ok = true, iban = iban }
    end)
end)

-- ---------------------------------------------------------------------------
-- Live deltas + phone notifications through the bank hooks
-- ---------------------------------------------------------------------------

---@param iban string
---@param cb fun(source: number, session: PhoneSession)
local function forEachMember(iban, cb)
    local set = viewers[iban]
    if not set then return end
    -- the access check stays for the few phones of the account (a changed character, a lost permission)
    for source in pairs(set) do
        -- a locked / signed out phone skips this delta but keeps watching, as before
        local session = getReadySession(source)
        if session then
            if session.citizenid == loadedCid[source] and exports[BANK]:HasAccountAccess(session.citizenid, iban) then
                cb(source, session)
            else
                unwatch(source, iban)
            end
        end
    end
end

---@param citizenid string
---@param cb fun(source: number, session: PhoneSession)
local function forEachOfCitizen(citizenid, cb)
    for source, cid in pairs(loadedCid) do
        if cid == citizenid then
            local session = getReadySession(source)
            if session and session.citizenid == citizenid then
                cb(source, session)
            end
        end
    end
end

---@param source number
---@param delta table
local function pushDelta(source, delta)
    TriggerClientEvent("tgiann-phone:bankDelta", source, delta)
end

---Phone notification for everyone who can see the account (online phones only).
---@param iban string
---@param message string
---@param exceptSource? number
local function notifyMembers(iban, message, exceptSource)
    forEachMember(iban, function(source)
        if source == exceptSource then return end
        AddPhoneNotification(source, { app = "bank", category = "account", title = t("BANK_NOTIF_TITLE"), message = message, clickData = { app = "bank", iban = iban } })
    end)
end

---@param amount number
---@return string
local function money(amount)
    local formatted = tostring(math.floor(tonumber(amount) or 0)):reverse():gsub("(%d%d%d)", "%1,"):reverse():gsub("^,", "")
    return "$" .. formatted
end

---@type table<string, fun(h: table):string>
local HISTORY_NOTIF = {
    ---@param h table
    income = function(h) return t("BANK_NOTIF_INCOME", money(h.amount), h.name or h.targetIban or "") end,
    ---@param h table
    outcome = function(h) return t("BANK_NOTIF_OUTCOME", money(h.amount), h.targetIban or "") end,
    ---@param h table
    deposit = function(h) return t("BANK_NOTIF_DEPOSIT", money(h.amount)) end,
    ---@param h table
    withdraw = function(h) return t("BANK_NOTIF_WITHDRAW", money(h.amount)) end,
}

local hooksRegistered = false

local function registerHooks()
    if hooksRegistered or not bankReady() then return end
    hooksRegistered = true
    local bank = exports[BANK]

    -- the bank waits for its hooks: the work runs on the next tick, so a money action never waits for the
    -- phone (deltas and notification inserts); threads start in creation order, deltas keep their order
    ---@param event string
    ---@param fn fun(payload: table)
    local function on(event, fn)
        bank:RegisterHook(event,
            ---@param payload table
            function(payload)
                CreateThread(function() fn(payload) end)
            end)
    end

    on("balanceChanged", function(payload)
        forEachMember(payload.iban, function(source, session)
            if not exports[BANK]:CanViewBalance(session.citizenid, payload.iban) then return end
            pushDelta(source, { type = "balance", iban = payload.iban, balance = payload.balance })
        end)
    end)

    -- a history row carries the balance after it: only members who may see the balance get the row and its notification
    on("historyAdded", function(payload)
        local build = HISTORY_NOTIF[payload.history.type]
        local message = build and build(payload.history)
        forEachMember(payload.iban, function(source, session)
            if not exports[BANK]:CanViewBalance(session.citizenid, payload.iban) then return end
            pushDelta(source, { type = "history", iban = payload.iban, history = payload.history })
            if message then
                AddPhoneNotification(source, { app = "bank", category = "account", title = t("BANK_NOTIF_TITLE"), message = message, clickData = { app = "bank", iban = payload.iban } })
            end
        end)
    end)

    on("notificationAdded", function(payload)
        forEachMember(payload.iban, function(source)
            pushDelta(source, { type = "notifAdded", iban = payload.iban, notification = payload.notification })
        end)
        if payload.notification.type == "wants" then
            notifyMembers(payload.iban, t("BANK_NOTIF_REQUEST", payload.notification.targetName or payload.notification.targetIban, money(payload.notification.amount)))
        end
    end)

    on("notificationRemoved", function(payload)
        forEachMember(payload.iban, function(source)
            pushDelta(source, { type = "notifRemoved", iban = payload.iban, id = payload.id })
        end)
    end)

    on("requestResolved", function(payload)
        if payload.action == "paid" then return end -- the income history row already notifies
        notifyMembers(payload.iban, t(payload.action == "declined" and "BANK_NOTIF_REQUEST_DECLINED" or "BANK_NOTIF_REQUEST_CANCELLED", money(payload.amount)))
    end)

    on("accountAdded", function(payload)
        forEachOfCitizen(payload.citizenid, function(source)
            watch(source, payload.iban)
            pushDelta(source, { type = "accountAdded", account = payload.account })
        end)
    end)

    on("accountRemoved", function(payload)
        forEachOfCitizen(payload.citizenid, function(source)
            unwatch(source, payload.iban)
            pushDelta(source, { type = "accountRemoved", iban = payload.iban })
        end)
    end)

    on("accountDeleted", function(payload)
        for source in pairs(viewers[payload.iban] or {}) do
            unwatch(source, payload.iban)
            pushDelta(source, { type = "accountRemoved", iban = payload.iban })
        end
    end)

    on("accountRenamed", function(payload)
        forEachMember(payload.iban, function(source)
            pushDelta(source, { type = "accountRenamed", iban = payload.iban, name = payload.name })
        end)
    end)

    on("accountFrozenChanged", function(payload)
        forEachMember(payload.iban, function(source)
            pushDelta(source, { type = "accountFrozen", iban = payload.iban, frozen = payload.frozen == true })
        end)
    end)

    on("accountColorChanged", function(payload)
        forEachMember(payload.iban, function(source)
            pushDelta(source, { type = "accountColor", iban = payload.iban, cardColor = payload.cardColor or false })
        end)
    end)

    on("sharedUserAdded", function(payload)
        forEachMember(payload.iban, function(source)
            pushDelta(source, { type = "sharedUserAdded", iban = payload.iban, user = payload.user })
        end)
    end)

    on("sharedUserRemoved", function(payload)
        forEachMember(payload.iban, function(source)
            pushDelta(source, { type = "sharedUserRemoved", iban = payload.iban, citizenid = payload.citizenid })
        end)
    end)

    on("sharedUserPermChanged", function(payload)
        forEachMember(payload.iban, function(source)
            pushDelta(source, { type = "sharedUserPerm", iban = payload.iban, citizenid = payload.citizenid, perm = payload.perm, value = payload.value })
        end)
    end)
end

CreateThread(registerHooks)

AddEventHandler("onResourceStart", function(resource)
    if resource == BANK then
        hooksRegistered = false
        -- inside the bank's own onResourceStart its exports can fail ("Execution of function reference in script host failed"): register a tick later
        SetTimeout(0, registerHooks)
    end
end)

-- ai-core: every change of the character's bank money reaches its open bank app as a balance and a history row.
-- The ledger row is written a moment later by ai-core, so the live row carries its own (negative) id.
if AI_CORE then
    local liveRowId = 0
    AddEventHandler("ai-core:moneyChanged",
        ---@param src integer
        ---@param account string
        ---@param balance number
        ---@param delta number
        ---@param reason? string
        function(src, account, balance, delta, reason)
            if account ~= "bank" or not loaded[src] or bankReady() then return end
            local session = getReadySession(src)
            if not session then return end
            local iban = session:getNumber() or ""
            liveRowId = liveRowId - 1
            pushDelta(src, { type = "balance", iban = iban, balance = balance })
            pushDelta(src, { type = "history", iban = iban, history = ledgerRow(delta, reason or "", balance, os.time(), liveRowId, LEDGER_ACCOUNT_ID) })
        end)
end

AddEventHandler("playerDropped", function()
    loaded[source] = nil
    unwatchAll(source)
end)
