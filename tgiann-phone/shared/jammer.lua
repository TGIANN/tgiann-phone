---Signal jammers of TGIANN Phone and TGIANN Radio while tgiann-voice does not run (it brings its own jammers then).
---shared/jammer.lua, server/jammer.lua and client/jammer.lua are the same files in both scripts. Every jammer is one
---GlobalState key "tgiann-jammer:<resource>:<id>": the script that placed it draws its prop and serves its pickup,
---both scripts cut their own kind (calls / radio) inside every jammer whose script runs. Settings: config.jammer
---{ active, radius, duration (minutes, 0 = until picked up), perPlayer }.

JammerShared = {
    ITEM = "jammer",
    MODEL = "ch_prop_ch_mobile_jammer_01x",
}

local VOICE = "tgiann-voice"
local REACH, FEET, STEP = 2.0, 1.0, 1.0

---@class (exact) JammerData
---@field x number
---@field y number
---@field z number
---@field heading number
---@field radius number
---@field radio boolean
---@field phone boolean
---@field ends number|nil server game timer when its battery runs out
---@field owner? string the script that placed it, filled when the key is stored
---@field id? string its id in that script, filled when the key is stored

---key -> jammer, every script's.
---@type table<string, JammerData>
local list = {}
---@type (fun(key: string, jammer: JammerData|nil))[]
local listeners = {}

---`stopping`: a resource that is stopping (its state may still read "started").
---@param stopping? string
---@return boolean
function JammerShared.voiceRunning(stopping)
    return stopping ~= VOICE and GetResourceState(VOICE) == "started"
end

---@param id string
---@return string
function JammerShared.key(id)
    return ("tgiann-jammer:%s:%s"):format(cache.resource, id)
end

---Returns `owner` (resource), `id`.
---@param key string
---@return string|nil, string|nil
function JammerShared.parseKey(key)
    return key:match("^tgiann%-jammer:([%w_%-]+):(%d+)$")
end

---@param value any
---@return number|nil
local function coord(value)
    return type(value) == "number" and value == value and math.abs(value) < 20000 and value or nil
end

---@param value any
---@return JammerData|nil
function JammerShared.read(value)
    if type(value) ~= "table" then return nil end
    local x, y, z = coord(value.x), coord(value.y), coord(value.z)
    if not x or not y or not z then return nil end
    return {
        x = x, y = y, z = z,
        heading = coord(value.heading) or 0.0,
        radius = math.max(1.0, math.min(5000.0, coord(value.radius) or 30.0)),
        radio = value.radio == true,
        phone = value.phone == true,
        ends = type(value.ends) == "number" and value.ends == value.ends and value.ends or nil,
    }
end

---Within reach of a player at px, py, pz (about 1 m above the feet): 2 m flat, height within 1 m of the feet.
---@param px number
---@param py number
---@param pz number
---@param x number
---@param y number
---@param z number
---@return boolean
function JammerShared.inReach(px, py, pz, x, y, z)
    local dx, dy = px - x, py - y
    return dx * dx + dy * dy <= REACH * REACH and math.abs(pz - FEET - z) <= STEP
end

---Every jammer (key -> jammer); a stopped script's keys are in it, `live` tells them apart.
---@return table<string, JammerData>
function JammerShared.all()
    return list
end

---`stopping`: a resource that is stopping (its state may still read "started").
---@param key string
---@param stopping? string
---@return boolean
function JammerShared.live(key, stopping)
    local owner = list[key] and list[key].owner
    return owner ~= nil and owner ~= stopping and GetResourceState(owner) == "started"
end

---Whether a live jammer of the kind covers a point.
---`stopping`: a resource that is stopping.
---@param kind "radio"|"phone"
---@param x number
---@param y number
---@param z number
---@param stopping? string
---@return boolean
function JammerShared.covers(kind, x, y, z, stopping)
    for key, jammer in pairs(list) do
        if jammer[kind] then
            local dx, dy, dz = x - jammer.x, y - jammer.y, z - jammer.z
            if dx * dx + dy * dy + dz * dz <= jammer.radius * jammer.radius and JammerShared.live(key, stopping) then return true end
        end
    end
    return false
end

---@param fn fun(key: string, jammer: JammerData|nil)
function JammerShared.onChange(fn)
    listeners[#listeners + 1] = fn
end

---@param key string
---@param value any
local function set(key, value)
    local owner, id = JammerShared.parseKey(key)
    if not owner then return end
    local jammer = value ~= nil and JammerShared.read(value) or nil
    if jammer == nil and list[key] == nil then return end
    if jammer then jammer.owner, jammer.id = owner, id end
    list[key] = jammer
    for i = 1, #listeners do listeners[i](key, jammer) end
end

---Server: writes a key of this script (nil removes it) and applies it here at once.
---@param id string
---@param jammer JammerData|nil
function JammerShared.publish(id, jammer)
    local key = JammerShared.key(id)
    GlobalState[key] = jammer
    set(key, jammer)
end

for _, key in ipairs(GetStateBagKeys("global") or {}) do
    if JammerShared.parseKey(key) then set(key, GlobalState[key]) end
end

AddStateBagChangeHandler(nil, "global", function(_, key, value)
    set(key, value)
end)
