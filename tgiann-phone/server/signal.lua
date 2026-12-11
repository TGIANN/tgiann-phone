---Cell signal: clients measure their bars (client/signal.lua) and report them; calls and messages check them here.
---config.signal.active turns it on. Towers and dead zones are admin lib records (shared/admin/signal.lua) that reach
---every player as snapshot + deltas; the map editor in the panel writes them through the callback below, which
---checks the admin, clamps every value and commits one record per edit.

local TOWERS, ZONES = "signalTowers", "signalZones"
local LABEL_MAX = 40
local RANGE_MIN = 50
local RANGE_MAX = 20000
local RANGE_GAP = 50
local RADIUS_MAX = 5000
local MAP_LIMIT = 20000
local MLO_MATCH = 1.0

---@type table<number, number> source -> bars
local barsOf = {}

SignalStore = {}

---@return boolean
function SignalStore.active()
    return config.signal.active == true
end

---@param source number
---@return number bars 0-4 (always 4 with the signal system off); tgiann-voice measures them while it runs, jammers included
function SignalStore.bars(source)
    if PhoneVoice.running() then return PhoneVoice.bars(source) end
    -- checked at the server position: a client cannot leave a jammer out of its report
    if JammerServer.covers(source, "phone") then return 0 end
    if not SignalStore.active() then return 4 end
    return barsOf[source] or 4
end

---@param source number
---@return boolean
function SignalStore.noService(source)
    return SignalStore.bars(source) <= 0
end

RegisterNetEvent("tgiann-phone:signal", function(bars)
    bars = tonumber(bars)
    if not bars then return end
    barsOf[source] = math.max(0, math.min(4, math.floor(bars)))
end)

AddEventHandler("playerDropped", function()
    barsOf[source] = nil
end)

-- A phone that loses its signal leaves its call here too: the hang-up its own client sends is not trusted.
-- tgiann-voice measures the bars while it runs (its jammers included) and raises this on the server for every change.
AddEventHandler("tgiann-voice:signalChanged", function(source, kind, bars)
    if kind == "phone" and bars == 0 then Calls.leave(source, true) end
end)

-- Without tgiann-voice the phone's own jammers are checked at the players' server positions, once a second and only
-- while a call and a jammer both exist
CreateThread(function()
    while true do
        Wait(1000)
        if next(Calls.byId) and next(JammerShared.all()) and not PhoneVoice.running() then
            local jammed = {}
            for _, call in pairs(Calls.byId) do
                for _, p in pairs(call.participants) do
                    if p.state == "joined" and p.source and JammerServer.covers(p.source, "phone") then
                        jammed[#jammed + 1] = p.source
                    end
                end
            end
            for i = 1, #jammed do Calls.leave(jammed[i], true) end
        end
    end
end)

-- Map editor (admin panel)

---@param value any
---@param min number
---@param max number
---@param fallback number
---@return number
local function clampNumber(value, min, max, fallback)
    local number = tonumber(value)
    if not number or number ~= number then return fallback end
    return math.max(min, math.min(max, number))
end

---@param fullRange any
---@param maxRange any
---@param fallbackFull number
---@param fallbackMax number
---@return number fullRange, number maxRange
local function cleanRanges(fullRange, maxRange, fallbackFull, fallbackMax)
    local full = math.floor(clampNumber(fullRange, RANGE_MIN, RANGE_MAX - RANGE_GAP, fallbackFull))
    local max = math.floor(clampNumber(maxRange, RANGE_MIN, RANGE_MAX, fallbackMax))
    return full, math.max(full + RANGE_GAP, max)
end

---@param value any
---@param fallback number
---@return number
local function cleanPenalty(value, fallback)
    return math.floor(clampNumber(value, 1, 4, fallback))
end

---Trimmed, at most LABEL_MAX characters (not bytes: street names carry no accents, typed names may).
---@param value any
---@return string
local function cleanLabel(value)
    if type(value) ~= "string" then return "" end
    -- cut before any pattern: "%s+$" backtracks on long runs of spaces (16 KB froze the thread for seconds)
    local text = value:sub(1, LABEL_MAX * 4)
    local length, bad = utf8.len(text)
    -- invalid bytes, or the cut split the last character: keep the valid start
    if not length then text = text:sub(1, bad - 1) end
    text = text:gsub("^%s+", ""):gsub("%s+$", "")
    if utf8.len(text) > LABEL_MAX then text = text:sub(1, utf8.offset(text, LABEL_MAX + 1) - 1) end
    return text
end

---@param value any
---@param limit number
---@return number?
local function coord(value, limit)
    local number = tonumber(value)
    if not number or number ~= number or math.abs(number) > limit then return nil end
    return number + 0.0
end

local nextId = 1

---A key no tower or zone has (a hand-edited data file can hold keys past nextId).
---@return string
local function newKey()
    while AdminPanel.Get(TOWERS, tostring(nextId)) or AdminPanel.Get(ZONES, tostring(nextId)) do nextId = nextId + 1 end
    local key = tostring(nextId)
    nextId = nextId + 1
    return key
end

AdminPanel.OnReady(function()
    for _, file in ipairs({ TOWERS, ZONES }) do
        for key in pairs(AdminPanel.All(file)) do
            local id = tonumber(key)
            if id and id >= nextId then nextId = math.floor(id) + 1 end
        end
    end
end)

-- the new tower ranges keep a gap between full signal and range, like a tower's own
AdminPanel.Rule("signal", function(record)
    if record and (tonumber(record.maxRange) or 0) < (tonumber(record.fullRange) or 0) + RANGE_GAP then return false, "UI_ADMIN_SIGNAL_ERR_RANGES" end
    return true
end)

-- towers and zones change only through the map editor (callback below)
for _, file in ipairs({ TOWERS, ZONES }) do
    AdminPanel.Rule(file, function() return false, "ADMIN_ERR_INVALID", "towers and zones are edited on the map" end)
end

---A name nobody uses yet: "Vespucci Blvd, Pillbox Hill", then "... 2".
---@param base any
---@param fallback string
---@param except string? key of the record being renamed
---@return string
local function freeLabel(base, fallback, except)
    base = cleanLabel(base)
    if base == "" then base = fallback end
    local used = {}
    for _, file in ipairs({ TOWERS, ZONES }) do
        for key, row in pairs(AdminPanel.All(file)) do
            if key ~= except and row.label then used[row.label] = true end
        end
    end
    local label, count = base, 1
    while used[label] do
        count = count + 1
        local short = utf8.len(base) > LABEL_MAX - 4 and base:sub(1, utf8.offset(base, LABEL_MAX - 3) - 1) or base
        label = ("%s %d"):format(short, count)
    end
    return label
end

---@param file string
---@param key string
---@param value table|nil nil deletes
local function commit(file, key, value)
    AdminPanel.Commit({ file = file, action = value and "create" or "delete", key = key, value = value })
    PhoneVoice.push()
end

---Where the edit puts the place: the admin's own position (here) or the map point with the ground height their game read.
---@param source number
---@param payload table
---@return number? x, number? y, number? z
local function placeOf(source, payload)
    if payload.here then
        local coords = GetEntityCoords(GetPlayerPed(source))
        return coords.x, coords.y, coords.z
    end
    local x, y = coord(payload.x, MAP_LIMIT), coord(payload.y, MAP_LIMIT)
    if not x or not y then return nil, nil, nil end
    return x, y, coord(payload.z, 1000) or 0.0
end

---The interior origin the admin's game read; refused when another MLO zone already has it.
---@param payload table
---@param except string? key of the zone being moved
---@return table? origin, string? errKey
local function interiorOf(payload, except)
    local origin = type(payload.interior) == "table" and payload.interior or {}
    local x, y, z = coord(origin.x, MAP_LIMIT), coord(origin.y, MAP_LIMIT), coord(origin.z, 1000)
    if not x or not y or not z then return nil, "UI_ADMIN_SIGNAL_ERR_NO_INTERIOR" end
    for key, zone in pairs(AdminPanel.All(ZONES)) do
        if key ~= except and zone.type == "mlo" and math.abs(zone.x - x) < MLO_MATCH and math.abs(zone.y - y) < MLO_MATCH then
            return nil, "UI_ADMIN_SIGNAL_ERR_MLO_EXISTS"
        end
    end
    return { x = x, y = y, z = z }, nil
end

---@param kind any
---@return string file
local function fileOf(kind)
    return kind == "zone" and ZONES or TOWERS
end

local GONE = "UI_ADMIN_SIGNAL_ERR_GONE"

---@type table<string, fun(payload: table, source: number): table>
local OPS = {
    addTower = function(payload, source)
        local x, y, z = placeOf(source, payload)
        if not x or not y or not z then return { ok = false } end
        local settings = AdminPanel.Settings("signal")
        local full, max = cleanRanges(settings.fullRange, settings.maxRange, 500, 1500)
        local key = newKey()
        commit(TOWERS, key, { label = freeLabel(payload.name, "Tower"), customLabel = false, x = x, y = y, z = z, fullRange = full, maxRange = max })
        return { ok = true, key = key }
    end,
    addZone = function(payload, source)
        local record
        if payload.type == "mlo" then
            local origin, errKey = interiorOf(payload)
            if not origin then return { ok = false, msgKey = errKey } end
            record = { type = "mlo", x = origin.x, y = origin.y, z = origin.z, penalty = cleanPenalty(payload.penalty, 2) }
        else
            local x, y, z = placeOf(source, payload)
            if not x or not y or not z then return { ok = false } end
            record = { type = "sphere", x = x, y = y, z = z, radius = clampNumber(payload.radius, 5, RADIUS_MAX, 100), penalty = cleanPenalty(payload.penalty, 4) }
        end
        local key = newKey()
        record.label, record.customLabel = freeLabel(payload.name, "Dead zone"), false
        commit(ZONES, key, record)
        return { ok = true, key = key }
    end,
    -- label, ranges, radius or penalty of one place
    update = function(payload)
        local file, key = fileOf(payload.kind), tostring(payload.key)
        local row = AdminPanel.Get(file, key)
        if not row then return { ok = false, msgKey = GONE } end
        local value = table.clone(row)
        if payload.label ~= nil then
            local label = cleanLabel(payload.label)
            if label ~= "" then value.label, value.customLabel = freeLabel(label, label, key), true end
        end
        if file == TOWERS and (payload.fullRange ~= nil or payload.maxRange ~= nil) then
            value.fullRange, value.maxRange = cleanRanges(payload.fullRange or row.fullRange, payload.maxRange or row.maxRange, row.fullRange, row.maxRange)
        end
        if file == ZONES then
            if payload.radius ~= nil and row.type == "sphere" then value.radius = clampNumber(payload.radius, 5, RADIUS_MAX, row.radius or 100) end
            if payload.penalty ~= nil then value.penalty = cleanPenalty(payload.penalty, row.penalty) end
        end
        -- nothing changed: no write, no broadcast to every player (the client then does not wait for a patch)
        if lib.table.matches(value, row) then return { ok = true, same = true } end
        commit(file, key, value)
        return { ok = true }
    end,
    -- dragged on the map, "move to me" or "use my interior"; a name the admin did not type follows the new spot
    move = function(payload, source)
        local file, key = fileOf(payload.kind), tostring(payload.key)
        local row = AdminPanel.Get(file, key)
        if not row then return { ok = false, msgKey = GONE } end
        local value = table.clone(row)
        if row.type == "mlo" then
            local origin, errKey = interiorOf(payload, key)
            if not origin then return { ok = false, msgKey = errKey } end
            value.x, value.y, value.z = origin.x, origin.y, origin.z
        else
            local x, y, z = placeOf(source, payload)
            if not x or not y or not z then return { ok = false } end
            value.x, value.y, value.z = x, y, z
        end
        if not row.customLabel then value.label = freeLabel(payload.name, row.label, key) end
        commit(file, key, value)
        return { ok = true }
    end,
    remove = function(payload)
        local file, key = fileOf(payload.kind), tostring(payload.key)
        if not AdminPanel.Get(file, key) then return { ok = false, msgKey = GONE } end
        commit(file, key, nil)
        return { ok = true }
    end,
}

-- one write budget per admin, like the panel's own patches
---@diagnostic disable-next-line: undefined-global
local budget = AdminPanelWriteBudget:new(30, 10)
AddEventHandler("playerDropped", function() budget:forget(source) end)

lib.callback.register("tgiann-phone:admin:signal", function(source, op, payload)
    if not AdminPanel.IsAdmin(source) then return { ok = false, msgKey = "UI_ADMIN_SIGNAL_ERR_NO_PERM" } end
    local handler = type(op) == "string" and OPS[op]
    if not handler then return { ok = false } end
    if not budget:take(source) then return { ok = false, msgKey = "UI_ADMIN_SIGNAL_ERR_RATE_LIMIT" } end
    return handler(type(payload) == "table" and payload or {}, source)
end)

Export("GetSignalBars", SignalStore.bars)
Export("HasNoSignal", SignalStore.noService)
