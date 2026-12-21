---Health app: the tracker's minute uploads checked against the time that passed, kept per account per server day
---with hourly bins, the account's goals and its leaderboard visibility.

PhoneHealth = {}

local MAX_ELAPSED_S = 180
---Per second ceilings of a single upload.
local CAPS = { steps = 3.5, walk = 10, cycle = 22, swim = 3, climb = 3, kcal = 0.3, exercise = 1, stand = 1 }
local HR_MIN, HR_MAX = 30, 230
local HISTORY_MAX_DAYS = 366

---last upload per player (GetGameTimer).
---@type table<number, number>
local lastUpload = {}
---}> today's row per account.
---@type table<number, { day: string, row: table }>
local today = {}
---}> standing seconds of the current hour per account.
---@type table<number, { hour: number, seconds: number }>
local standing = {}

---@param offset? integer
---@return string
local function dayKey(offset)
    return os.date("%Y-%m-%d", os.time() + (offset or 0) * 86400)
end

---@return PhoneHealthHour[]
local function emptyHours()
    local hours = {}
    for i = 1, 24 do hours[i] = { s = 0, k = 0, n = 0, x = 0, a = 0, c = 0 } end
    return hours
end

---@param accountId number
---@param day string
---@return table
local function emptyRow(accountId, day)
    return {
        account_id = accountId, day = day, steps = 0, walk_m = 0, cycle_m = 0, swim_m = 0, climb_m = 0, kcal = 0,
        exercise_s = 0, stand_hours = 0, hr_min = 0, hr_max = 0, hr_sum = 0, hr_count = 0, rest_sum = 0, rest_count = 0,
        hours = emptyHours(),
    }
end

---@param accountId number
---@return table
local function todayRow(accountId)
    local day = dayKey()
    local cached = today[accountId]
    if cached and cached.day == day then return cached.row end
    local row = MySQL.single.await("SELECT * FROM `tgiann_phone_health_days` WHERE `account_id` = ? AND `day` = ?", { accountId, day })
    if row then
        row.day = day
        row.hours = type(row.hours) == "string" and json.decode(row.hours) or emptyHours()
    else
        row = emptyRow(accountId, day)
    end
    today[accountId] = { day = day, row = row }
    return row
end

---@param row table
local function saveRow(row)
    MySQL.insert.await([[INSERT INTO `tgiann_phone_health_days`
        (`account_id`, `day`, `steps`, `walk_m`, `cycle_m`, `swim_m`, `climb_m`, `kcal`, `exercise_s`, `stand_hours`, `hr_min`, `hr_max`, `hr_sum`, `hr_count`, `rest_sum`, `rest_count`, `hours`)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE `steps` = VALUES(`steps`), `walk_m` = VALUES(`walk_m`), `cycle_m` = VALUES(`cycle_m`), `swim_m` = VALUES(`swim_m`),
        `climb_m` = VALUES(`climb_m`), `kcal` = VALUES(`kcal`), `exercise_s` = VALUES(`exercise_s`), `stand_hours` = VALUES(`stand_hours`),
        `hr_min` = VALUES(`hr_min`), `hr_max` = VALUES(`hr_max`), `hr_sum` = VALUES(`hr_sum`), `hr_count` = VALUES(`hr_count`),
        `rest_sum` = VALUES(`rest_sum`), `rest_count` = VALUES(`rest_count`), `hours` = VALUES(`hours`)]], {
        row.account_id, row.day, math.floor(row.steps), math.floor(row.walk_m), math.floor(row.cycle_m), math.floor(row.swim_m),
        math.floor(row.climb_m), math.floor(row.kcal), math.floor(row.exercise_s), row.stand_hours, row.hr_min, row.hr_max,
        row.hr_sum, row.hr_count, row.rest_sum, row.rest_count, json.encode(row.hours),
    })
end

---@param value any
---@param cap number
---@return number
local function clampDelta(value, cap)
    local n = tonumber(value)
    if not n or n ~= n or n < 0 then return 0 end
    return math.min(n, cap)
end

---@param value any
---@return integer?
local function heartRate(value)
    local n = tonumber(value)
    if not n or n ~= n or n < HR_MIN or n > HR_MAX then return nil end
    return math.floor(n)
end

RegisterNetEvent("tgiann-phone:healthFlush",
    ---@param data any
    function(data)
        local src = source
        if type(data) ~= "table" or not PhoneApps.isEnabled("health") then return end
        local now = GetGameTimer()
        local elapsed = math.min(MAX_ELAPSED_S, (now - (lastUpload[src] or (now - config.health.flushSeconds * 1000))) / 1000)
        lastUpload[src] = now
        if elapsed < 5 then return end
        local session = Sessions.getReady(src)
        if not session then return end

        local accountId = session.account.id
        local row = todayRow(accountId)
        local hour = os.date("*t").hour
        local bin = row.hours[hour + 1]
        ---@type table<string, number>
        local d = {}
        for key, cap in pairs(CAPS) do d[key] = clampDelta(data[key], cap * elapsed) end

        row.steps = row.steps + d.steps
        row.walk_m = row.walk_m + d.walk
        row.cycle_m = row.cycle_m + d.cycle
        row.swim_m = row.swim_m + d.swim
        row.climb_m = row.climb_m + d.climb
        row.kcal = row.kcal + d.kcal
        row.exercise_s = row.exercise_s + d.exercise
        bin.s = bin.s + math.floor(d.steps)
        bin.k = bin.k + d.kcal

        local count = math.floor(clampDelta(data.hrCount, elapsed))
        local low, high = heartRate(data.hrMin), heartRate(data.hrMax)
        if count > 0 and low and high then
            local sum = math.min(clampDelta(data.hrSum, HR_MAX * count), high * count)
            row.hr_min = row.hr_count == 0 and low or math.min(row.hr_min, low)
            row.hr_max = math.max(row.hr_max, high)
            row.hr_sum = row.hr_sum + sum
            row.hr_count = row.hr_count + count
            bin.n = bin.c == 0 and low or math.min(bin.n, low)
            bin.x = math.max(bin.x, high)
            bin.a = bin.a + sum
            bin.c = bin.c + count
            local restCount = math.floor(clampDelta(data.restCount, count))
            if restCount > 0 then
                row.rest_sum = row.rest_sum + math.min(clampDelta(data.restSum, HR_MAX * restCount), high * restCount)
                row.rest_count = row.rest_count + restCount
            end
        end

        -- A stand hour needs one minute on the feet within that hour
        local stand = standing[accountId]
        if not stand or stand.hour ~= hour then
            stand = { hour = hour, seconds = 0 }
            standing[accountId] = stand
        end
        stand.seconds = stand.seconds + d.stand
        if stand.seconds >= 60 then row.stand_hours = row.stand_hours | (1 << hour) end

        saveRow(row)
        PhoneHealthAwards.check(session.account, row)
        TriggerEvent("tgiann-phone:hook:healthUpdated", src, accountId, row)
    end)

---@param accountId number
---@return PhoneHealthProfile
local function loadProfile(accountId)
    local row = MySQL.single.await("SELECT * FROM `tgiann_phone_health_profile` WHERE `account_id` = ?", { accountId })
    local goals = row and type(row.goals) == "string" and json.decode(row.goals) or {}
    local defaults = config.health.goals
    return {
        goals = {
            move = tonumber(goals.move) or defaults.move,
            exercise = tonumber(goals.exercise) or defaults.exercise,
            stand = tonumber(goals.stand) or defaults.stand,
            steps = tonumber(goals.steps) or defaults.steps,
        },
        hidden = row ~= nil and row.hidden == 1,
    }
end
PhoneHealth.loadProfile = loadProfile

---Day rows as the UI reads them (hours only for today).
---@param row table
---@param withHours? boolean
---@return PhoneHealthDay
local function dayOut(row, withHours)
    return {
        day = row.day, steps = math.floor(row.steps), walk = math.floor(row.walk_m), cycle = math.floor(row.cycle_m), swim = math.floor(row.swim_m),
        climb = math.floor(row.climb_m), kcal = math.floor(row.kcal), exercise = math.floor(row.exercise_s / 60), standHours = row.stand_hours,
        hrMin = row.hr_min, hrMax = row.hr_max, hrAvg = row.hr_count > 0 and math.floor(row.hr_sum / row.hr_count) or 0,
        hrRest = row.rest_count > 0 and math.floor(row.rest_sum / row.rest_count) or 0,
        hours = withHours and row.hours or nil,
    }
end

lib.callback.register("tgiann-phone:healthGet",
    ---@param data any
    ---@return PhoneHealthData|false
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or not PhoneApps.isEnabled("health") then return false end
        local accountId = session.account.id
        local days = math.floor(math.min(HISTORY_MAX_DAYS, math.max(1, tonumber(type(data) == "table" and data.days) or 7)))
        local history = MySQL.query.await(
            "SELECT * FROM `tgiann_phone_health_days` WHERE `account_id` = ? AND `day` >= ? AND `day` < ? ORDER BY `day`",
            { accountId, dayKey(-(days - 1)), dayKey() }
        ) or {}
        ---@type table<integer, PhoneHealthDay>
        local list = {}
        for i = 1, #history do
            local row = history[i]
            row.day = type(row.day) == "number" and os.date("%Y-%m-%d", math.floor(row.day / 1000)) or tostring(row.day)
            list[i] = dayOut(row, false)
        end
        local profile = loadProfile(accountId)
        return {
            today = dayOut(todayRow(accountId), true), history = list, goals = profile.goals, hidden = profile.hidden, hour = os.date("*t").hour,
            awards = PhoneHealthAwards.load(accountId),
        }
    end)

---@param value any
---@param min number
---@param max number
---@return integer?
local function goalValue(value, min, max)
    local n = tonumber(value)
    if not n or n ~= n then return nil end
    return math.floor(math.min(max, math.max(min, n)))
end

lib.callback.register("tgiann-phone:healthGoals",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" then return false end
        local goals = {
            move = goalValue(data.move, 50, 3000),
            exercise = goalValue(data.exercise, 5, 300),
            stand = goalValue(data.stand, 1, 24),
            steps = goalValue(data.steps, 500, 100000),
        }
        if not goals.move or not goals.exercise or not goals.stand or not goals.steps then return false end
        MySQL.insert.await(
            "INSERT INTO `tgiann_phone_health_profile` (`account_id`, `goals`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `goals` = VALUES(`goals`)",
            { session.account.id, json.encode(goals) }
        )
        return true
    end)

---Drops the cached day of an account (its health data was erased).
---@param accountId number
function PhoneHealth.forget(accountId)
    today[accountId] = nil
    standing[accountId] = nil
end

AddEventHandler("playerDropped", function()
    lastUpload[source] = nil
end)

CreateThread(function()
    MySQL.query.await("DELETE FROM `tgiann_phone_health_days` WHERE `day` < ?", { dayKey(-config.health.keepDays) })
end)
