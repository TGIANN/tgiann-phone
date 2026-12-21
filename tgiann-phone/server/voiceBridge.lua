---TGIANN Voice support. While tgiann-voice runs it measures the cell signal for calls from this phone's towers, dead
---zones and signal settings (pushed here, again on every panel edit and whenever tgiann-voice starts), its jammers
---included; SignalStore reads the bars from it. The phone keeps its own call effect and routing.

local VOICE = "tgiann-voice"
local TOWERS, ZONES = "signalTowers", "signalZones"

PhoneVoice = {}

---@return boolean
function PhoneVoice.running()
    return GetResourceState(VOICE) == "started"
end

---Returns `bars` (0-4).
---@param source number
---@return number
function PhoneVoice.bars(source)
    ---@type boolean, any
    local ok, bars = pcall(function() return exports[VOICE]:getPlayerSignal(source, "phone") end)
    return ok and tonumber(bars) or 4
end

---Voice settings as they ran before the phone set them, given back when the phone stops
---@type table<string, any>?
local saved
---What the phone set last: a setting someone changed since keeps their value when the phone stops
---@type table<string, any>
local pushed = {}
local ready = false

---A setting as tgiann-voice runs it (checked, with its default)
---@param key string
---@return any
local function voiceSetting(key)
    return GlobalState[("%s:setting:%s"):format(VOICE, key)]
end

---The phone's towers and zones, for calls only: the radio keeps tgiann-voice's own map
---@return { towers: table[], zones: table[] }
local function signalSet()
    local towers, zones = {}, {}
    for _, row in pairs(AdminPanel.All(TOWERS)) do
        if tonumber(row.x) and tonumber(row.y) then
            towers[#towers + 1] = { x = row.x, y = row.y, z = tonumber(row.z) or 0.0, fullRange = tonumber(row.fullRange) or 500, maxRange = tonumber(row.maxRange) or 1500, kinds = { "phone" } }
        end
    end
    for _, row in pairs(AdminPanel.All(ZONES)) do
        if tonumber(row.x) and tonumber(row.y) then
            zones[#zones + 1] = { type = row.type, x = row.x, y = row.y, z = tonumber(row.z) or 0.0, radius = tonumber(row.radius), penalty = tonumber(row.penalty) or 1, kinds = { "phone" } }
        end
    end
    return { towers = towers, zones = zones }
end

local function push()
    -- the panel's records are loaded first: an empty set would read 0 bars for every call
    if not ready or not PhoneVoice.running() then return end
    local voice = exports[VOICE]
    local next = {
        signalPhone = config.signal.active == true,
        signalInterval = config.signal.checkInterval,
        signalInteriorPenalty = tonumber(AdminPanel.Settings("signal").interiorPenalty) or 1,
    }
    if not saved then
        saved = {}
        for key in pairs(next) do saved[key] = voiceSetting(key) end
    end
    pushed = next
    voice:useOwnEffect("phone")
    voice:setSignalTowers(signalSet())
    voice:setConfig({ settings = next })
end

local pending = false

---Sends the towers and settings once, on the next tick (many edits in one tick send once)
function PhoneVoice.push()
    if pending then return end
    pending = true
    SetTimeout(0, function()
        pending = false
        push()
    end)
end

-- the map editor commits towers and zones itself and pushes from there (server/signal.lua); the panel's own edits and
-- the importer raise these
AdminPanel.OnReady(function()
    ready = true
    PhoneVoice.push()
end)
AdminPanel.OnApplied("signal", PhoneVoice.push)
AdminPanel.OnApplied("signalTowers", PhoneVoice.push)
AdminPanel.OnApplied("signalZones", PhoneVoice.push)

AddEventHandler("onServerResourceStart", function(resource)
    if resource ~= VOICE then return end
    -- a new run of tgiann-voice starts from its own files
    saved = nil
    PhoneVoice.push()
end)

AddEventHandler("onResourceStop", function(resource)
    if resource ~= cache.resource or not saved or not PhoneVoice.running() then return end
    ---@type table<string, any>
    local restore, any = {}, false
    for key, value in pairs(saved) do
        if value ~= nil and voiceSetting(key) == pushed[key] then
            restore[key] = value
            any = true
        end
    end
    if any then pcall(function() exports[VOICE]:setConfig({ settings = restore }) end) end
end)
