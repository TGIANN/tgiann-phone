---Health awards: checked after every tracker upload. Daily ones at most once a day, streaks when a ring closes, lifetime
---totals every few minutes. Earned awards keep a count with the first and last time, and send a notification.

PhoneHealthAwards = {}

local LIFETIME_EVERY_MS = 10 * 60 * 1000
local STREAK_DAYS = 120

---Daily awards: repeatable, at most once per day. `test(day, goals)`.
local DAILY = {
    { id = "perfect_day", test =
        ---@param d table
        ---@param g table
        ---@return boolean
        function(d, g) return d.kcal >= g.move and d.exercise >= g.exercise and d.stand >= g.stand end },
    { id = "double_move", test =
        ---@param d table
        ---@param g table
        ---@return boolean
        function(d, g) return d.kcal >= g.move * 2 end },
    { id = "triple_move", test =
        ---@param d table
        ---@param g table
        ---@return boolean
        function(d, g) return d.kcal >= g.move * 3 end },
    { id = "steps_10k", test =
        ---@param d table
        ---@return boolean
        function(d) return d.steps >= 10000 end },
    { id = "steps_20k", test =
        ---@param d table
        ---@return boolean
        function(d) return d.steps >= 20000 end },
    { id = "heart_180", test =
        ---@param d table
        ---@return boolean
        function(d) return d.hrMax >= 180 end, once = true },
    { id = "first_move", test =
        ---@param d table
        ---@param g table
        ---@return boolean
        function(d, g) return d.kcal >= g.move end, once = true },
    { id = "first_exercise", test =
        ---@param d table
        ---@param g table
        ---@return boolean
        function(d, g) return d.exercise >= g.exercise end, once = true },
    { id = "first_stand", test =
        ---@param d table
        ---@param g table
        ---@return boolean
        function(d, g) return d.stand >= g.stand end, once = true },
}

---Lifetime totals (one time each).
local LIFETIME = {
    { id = "steps_100k", column = "steps", target = 100000 },
    { id = "steps_1m", column = "steps", target = 1000000 },
    { id = "walk_marathon", column = "walk_m", target = 42195 },
    { id = "walk_500k", column = "walk_m", target = 500000 },
    { id = "cycle_100k", column = "cycle_m", target = 100000 },
    { id = "swim_5k", column = "swim_m", target = 5000 },
    { id = "floors_100", column = "climb_m", target = 300 },
    { id = "floors_1000", column = "climb_m", target = 3000 },
}

---Move streak milestones and the perfect week (every 7 perfect days in a row).
local MOVE_STREAKS = { [7] = "move_streak_7", [30] = "move_streak_30", [100] = "move_streak_100" }

---@type table<number, { day: string, got: table<string, boolean>, best: number?, streaked: boolean? }>
local dayState = {}
---last lifetime check per account.
---@type table<number, number>
local lifetimeAt = {}

---@param mask integer
---@return integer
local function bitCount(mask)
    local count = 0
    for i = 0, 23 do
        if (mask >> i) & 1 == 1 then count = count + 1 end
    end
    return count
end

---@alias HealthAwardMap table<string, { count: number, first: number, last: number }>

---@param accountId number
---@return HealthAwardMap
local function loadAwards(accountId)
    local row = MySQL.single.await("SELECT `awards` FROM `tgiann_phone_health_profile` WHERE `account_id` = ?", { accountId })
    return row and type(row.awards) == "string" and json.decode(row.awards) or {}
end
PhoneHealthAwards.load = loadAwards

---@param account PhoneAccount
---@param awards HealthAwardMap
---@param id string
local function grant(account, awards, id)
    local now = os.time() * 1000
    local entry = awards[id] or { count = 0, first = now }
    entry.count = entry.count + 1
    entry.last = now
    awards[id] = entry
    MySQL.insert.await(
        "INSERT INTO `tgiann_phone_health_profile` (`account_id`, `awards`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `awards` = VALUES(`awards`)",
        { account.id, json.encode(awards) }
    )
    Notifications.add(account, {
        app = "health",
        category = "awards",
        title = t("UI_HEALTH_AWARD_EARNED"),
        message = t("UI_HEALTH_AWARD_" .. id:upper()),
        clickData = { app = "health", award = id },
    })
end

---`value`: oxmysql DATE (string, or ms timestamp with dateStrings off).
---@param value any
---@return string
local function dayString(value)
    if type(value) == "number" then return os.date("%Y-%m-%d", math.floor(value / 1000)) end
    return tostring(value):sub(1, 10)
end

---Days in a row (today included) the test held; a day with no row breaks the run.
---@param accountId number
---@param test fun(row: table):boolean
---@return integer
local function streakOf(accountId, test)
    local rows = MySQL.query.await(
        "SELECT `day`, `kcal`, `exercise_s`, `stand_hours` FROM `tgiann_phone_health_days` WHERE `account_id` = ? AND `day` < ? ORDER BY `day` DESC LIMIT ?",
        { accountId, os.date("%Y-%m-%d"), STREAK_DAYS }
    ) or {}
    local streak = 1
    for i, row in ipairs(rows) do
        if dayString(row.day) ~= os.date("%Y-%m-%d", os.time() - i * 86400) or not test(row) then break end
        streak = streak + 1
    end
    return streak
end

---`row`: today's health row.
---@param account PhoneAccount
---@param row table
function PhoneHealthAwards.check(account, row)
    local accountId = account.id
    local goals = PhoneHealth.loadProfile(accountId).goals
    local day = {
        kcal = row.kcal, exercise = math.floor(row.exercise_s / 60), stand = bitCount(row.stand_hours),
        steps = row.steps, hrMax = row.hr_max,
    }
    local state = dayState[accountId]
    if not state or state.day ~= row.day then
        state = { day = row.day, got = {} }
        dayState[accountId] = state
    end

    ---@type HealthAwardMap?
    local awards
    ---@return HealthAwardMap
    local function ensure()
        awards = awards or loadAwards(accountId)
        return awards
    end

    for _, award in ipairs(DAILY) do
        if not state.got[award.id] and award.test(day, goals) then
            state.got[award.id] = true
            if not (award.once and ensure()[award.id]) then grant(account, ensure(), award.id) end
        end
    end

    -- A new best Move day (only once there is an earlier day to beat)
    if state.best == nil then
        ---@type number?
        local best = MySQL.scalar.await("SELECT MAX(`kcal`) FROM `tgiann_phone_health_days` WHERE `account_id` = ? AND `day` < ?", { accountId, row.day })
        state.best = tonumber(best) or 0
    end
    if state.best > 0 and day.kcal > state.best and not state.got.move_record then
        state.got.move_record = true
        grant(account, ensure(), "move_record")
    end

    -- Streaks once the Move ring closes today
    if not state.streaked and day.kcal >= goals.move then
        state.streaked = true
        local moveStreak = streakOf(accountId, function(r) return r.kcal >= goals.move end)
        if MOVE_STREAKS[moveStreak] then grant(account, ensure(), MOVE_STREAKS[moveStreak]) end
        if day.exercise >= goals.exercise and day.stand >= goals.stand then
            local perfect = streakOf(accountId, function(r)
                return r.kcal >= goals.move and r.exercise_s / 60 >= goals.exercise and bitCount(r.stand_hours) >= goals.stand
            end)
            if perfect > 0 and perfect % 7 == 0 then grant(account, ensure(), "perfect_week") end
        end
    end

    local now = GetGameTimer()
    if now - (lifetimeAt[accountId] or -LIFETIME_EVERY_MS) >= LIFETIME_EVERY_MS then
        lifetimeAt[accountId] = now
        local totals = MySQL.single.await(
            "SELECT SUM(`steps`) AS steps, SUM(`walk_m`) AS walk_m, SUM(`cycle_m`) AS cycle_m, SUM(`swim_m`) AS swim_m, SUM(`climb_m`) AS climb_m FROM `tgiann_phone_health_days` WHERE `account_id` = ?",
            { accountId }
        ) or {}
        for _, award in ipairs(LIFETIME) do
            if (tonumber(totals[award.column]) or 0) >= award.target and not ensure()[award.id] then grant(account, ensure(), award.id) end
        end
    end
end
