---Clock app: alarms, world clock cities, saved timers and the running timer / stopwatch of an account.
---One row per account, every section a JSON column the UI replaces as a whole.

local MAX_LABEL = 40
local MAX_LAPS = 200
local MAX_ID = 24
local ALL_DAYS = 127
local MAX_TIMER_MS = 86399000
local COLUMNS = { alarms = true, cities = true, presets = true, timer = true, stopwatch = true, prefs = true }

---@type table<number, number|false>
local pushedAccount = {}

---@return table<string, boolean>
local function soundSet()
    ---@type table<string, boolean>
    local set = {}
    for _, sound in ipairs(config.clock.sounds or {}) do
        set[sound.id] = true
    end
    return set
end

---@return string
local function defaultSound()
    local first = (config.clock.sounds or {})[1]
    return first and first.id or "clock_radar"
end

---@param value any
---@return string
local function cleanLabel(value)
    if type(value) ~= "string" then return "" end
    return value:gsub("[%c]", ""):sub(1, MAX_LABEL)
end

---@param value any
---@return string?
local function cleanId(value)
    if type(value) ~= "string" or #value > MAX_ID or not value:match("^[%w_%-]+$") then return nil end
    return value
end

---@param value any
---@param min number
---@param max number
---@return integer?
local function cleanInt(value, min, max)
    value = tonumber(value)
    if not value or value ~= value then return nil end
    value = math.floor(value)
    if value < min or value > max then return nil end
    return value
end

---@param value any
---@param sounds table<string, boolean>
---@return string
local function cleanSound(value, sounds)
    if type(value) == "string" and sounds[value] then return value end
    return defaultSound()
end

---@param list any
---@param max number
---@param clean fun(item: any):any
---@return table
local function cleanList(list, max, clean)
    local out = {}
    if type(list) ~= "table" then return out end
    for i = 1, math.min(#list, max) do
        local item = clean(list[i])
        if item ~= nil then out[#out + 1] = item end
    end
    return out
end

---@type table<string, fun(value: any):any>
local CLEANERS = {}

---@param value any
---@return table
function CLEANERS.alarms(value)
    ---@type table<string, boolean>, table<string, true>
    local sounds, seen = soundSet(), {}
    return cleanList(value, config.clock.maxAlarms or 30,
        ---@return table?
        function(alarm)
            if type(alarm) ~= "table" then return nil end
            local id = cleanId(alarm.id)
            local hour, minute = cleanInt(alarm.hour, 0, 23), cleanInt(alarm.minute, 0, 59)
            if not id or seen[id] or not hour or not minute then return nil end
            seen[id] = true
            return {
                id = id,
                hour = hour,
                minute = minute,
                days = cleanInt(alarm.days, 0, ALL_DAYS) or 0,
                label = cleanLabel(alarm.label),
                sound = cleanSound(alarm.sound, sounds),
                snooze = alarm.snooze ~= false,
                enabled = alarm.enabled == true,
            }
        end)
end

---@param value any
---@return table
function CLEANERS.cities(value)
    ---@type table<string, boolean>
    local seen = {}
    return cleanList(value, config.clock.maxCities or 20,
        ---@return string?
        function(city)
            if type(city) ~= "string" or #city > 40 or not city:match("^[%l%d_]+$") or seen[city] then return nil end
            seen[city] = true
            return city
        end)
end

---@param value any
---@return table
function CLEANERS.presets(value)
    ---@type table<string, boolean>
    local seen = {}
    return cleanList(value, config.clock.maxPresets or 12,
        ---@return table?
        function(preset)
            if type(preset) ~= "table" then return nil end
            local id = cleanId(preset.id)
            local seconds = cleanInt(preset.seconds, 1, MAX_TIMER_MS // 1000)
            if not id or seen[id] or not seconds then return nil end
            seen[id] = true
            return { id = id, label = cleanLabel(preset.label), seconds = seconds }
        end)
end

---@param value any
---@return table?
function CLEANERS.timer(value)
    if type(value) ~= "table" then return nil end
    local duration = cleanInt(value.duration, 1000, MAX_TIMER_MS)
    if not duration then return nil end
    ---@type { duration: integer, label: string, status?: string, endsAt?: number, remaining?: integer }
    local timer = { duration = duration, label = cleanLabel(value.label) }
    if value.status == "running" then
        timer.status = "running"
        timer.endsAt = tonumber(value.endsAt)
        if not timer.endsAt then return nil end
    elseif value.status == "paused" then
        timer.status = "paused"
        timer.remaining = cleanInt(value.remaining, 0, duration)
        if not timer.remaining then return nil end
    else
        return nil
    end
    return timer
end

---@param value any
---@return table?
function CLEANERS.stopwatch(value)
    if type(value) ~= "table" then return nil end
    local elapsed = tonumber(value.elapsed)
    if not elapsed or elapsed < 0 then return nil end
    local stopwatch = {
        status = value.status == "running" and "running" or "paused",
        elapsed = math.floor(elapsed),
        laps = cleanList(value.laps, MAX_LAPS,
            ---@return integer?
            function(lap)
                lap = tonumber(lap)
                return lap and lap >= 0 and math.floor(lap) or nil
            end),
        startedAt = nil --[[@as number?]],
    }
    if stopwatch.status == "running" then
        stopwatch.startedAt = tonumber(value.startedAt)
        if not stopwatch.startedAt then return nil end
    end
    return stopwatch
end

---@param value any
---@return { timerSound: string }
function CLEANERS.prefs(value)
    local sounds = soundSet()
    value = type(value) == "table" and value or {}
    return { timerSound = cleanSound(value.timerSound, sounds) }
end

---Config label: a language key, or plain text when no such key exists.
---@param value string
---@return string
local function configLabel(value)
    return type(value) == "string" and (t(value) or value) or ""
end

---@return table[]
local function defaultPresets()
    local list = {}
    for i, preset in ipairs(config.clock.defaultPresets or {}) do
        list[#list + 1] = { id = "d" .. i, label = configLabel(preset.label), seconds = preset.seconds }
    end
    return list
end

---@return string[]
local function defaultCities()
    ---@type string[]
    local list = {}
    for _, row in ipairs(config.clock.defaultCities or {}) do list[#list + 1] = row.city end
    return list
end

---@param raw any
---@return any
local function decode(raw)
    if type(raw) ~= "string" or raw == "" then return nil end
    return json.decode(raw)
end

---@param accountId number
---@return table
local function loadState(accountId)
    local row = MySQL.single.await(
        "SELECT alarms, cities, presets, timer, stopwatch, prefs FROM tgiann_phone_clock WHERE account_id = ?",
        { accountId }
    ) or {}
    local sounds = {}
    for _, sound in ipairs(config.clock.sounds or {}) do
        sounds[#sounds + 1] = { id = sound.id, label = sound.label ~= "" and configLabel(sound.label) or sound.id }
    end
    local cities = decode(row.cities)
    local presets = decode(row.presets)
    return {
        config = {
            snoozeMinutes = config.clock.snoozeMinutes or 9,
            ringSeconds = config.clock.ringSeconds or 300,
            maxAlarms = config.clock.maxAlarms or 30,
            maxCities = config.clock.maxCities or 20,
            maxPresets = config.clock.maxPresets or 12,
            sounds = sounds,
        },
        alarms = CLEANERS.alarms(decode(row.alarms)),
        cities = CLEANERS.cities(cities == nil and defaultCities() or cities),
        presets = CLEANERS.presets(presets == nil and defaultPresets() or presets),
        timer = CLEANERS.timer(decode(row.timer)) or false,
        stopwatch = CLEANERS.stopwatch(decode(row.stopwatch)) or false,
        prefs = CLEANERS.prefs(decode(row.prefs)),
    }
end

lib.callback.register("tgiann-phone:clockGet", function(source)
    local session = Sessions.getReady(source)
    if not session or not PhoneApps.isEnabled("clock") then return false end
    return loadState(session.account.id)
end)

lib.callback.register("tgiann-phone:clockSave",
    ---@param source number
    ---@param data { section: string, value: any }
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" or not COLUMNS[data.section] or not PhoneApps.isEnabled("clock") then return false end
        local value = CLEANERS[data.section](data.value)
        local encoded = value ~= nil and json.encode(value) or nil
        MySQL.insert.await(
            ("INSERT INTO tgiann_phone_clock (account_id, %s) VALUES (?, ?) ON DUPLICATE KEY UPDATE %s = VALUES(%s)"):format(data.section, data.section, data.section),
            { session.account.id, encoded }
        )
        return true
    end)

---Sends the clock of the account now on the player's phone, once per account change.
---@param playerId number
local function pushState(playerId)
    local session = Sessions.bySource[playerId]
    local accountId = session and session.status == "ready" and session.account and session.account.id or false
    if not PhoneApps.isEnabled("clock") then accountId = false end
    if (pushedAccount[playerId] or false) == accountId then return end
    pushedAccount[playerId] = accountId
    TriggerClientEvent("tgiann-phone:clockState", playerId, accountId and loadState(accountId) or false)
end

AddEventHandler("tgiann-phone:hook:sessionChanged", function(playerId)
    CreateThread(function()
        pushState(playerId)
    end)
end)

AddEventHandler("tgiann-phone:hook:sessionDestroyed", function(playerId)
    if not pushedAccount[playerId] then return end
    pushedAccount[playerId] = nil
    TriggerClientEvent("tgiann-phone:clockState", playerId, false)
end)

AddEventHandler("playerDropped", function()
    pushedAccount[source] = nil
end)
