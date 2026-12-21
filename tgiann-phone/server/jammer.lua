---Jammers placed from the `jammer` item while tgiann-voice does not run (shared/jammer.lua). The same file in TGIANN
---Phone and TGIANN Radio: the framework keeps the last registration of an item, so whichever script registered last
---places it; the other one registers again when that script or tgiann-voice stops. Jammers stay in GlobalState
---across a restart of their script and are adopted again at its start.

JammerServer = {}

local SIBLINGS = { ["tgiann-phone"] = true, ["tgiann-radio-v2"] = true, ["tgiann-voice"] = true }
local PLACE_EVENT = ("%s:jammerPlace"):format(cache.resource)

---jammer id -> placer's citizen id, also in the server KVP so the limit holds across a restart.
---@type table<string, string>
local placedBy = {}
local PLACER_KVP = "jammer:"
---source -> game timer until its placing is accepted.
---@type table<number, number>
local pending = {}
---source -> game timer of its next allowed use.
---@type table<number, number>
local nextUse = {}
local counter = 0
local expiring = false

---@param cid string
---@return number
local function placedCount(cid)
    local count = 0
    for _, by in pairs(placedBy) do
        if by == cid then count = count + 1 end
    end
    return count
end

---@param id string
local function remove(id)
    placedBy[id] = nil
    DeleteResourceKvpNoSync(PLACER_KVP .. id)
    JammerShared.publish(id, nil)
end

---Removes this script's jammers whose battery ran out, every 5 s while any has one
local function watchBatteries()
    if expiring then return end
    expiring = true
    CreateThread(function()
        while true do
            local now, any = GetGameTimer(), false
            for key, jammer in pairs(JammerShared.all()) do
                local owner, id = JammerShared.parseKey(key)
                if owner == cache.resource and jammer.ends then
                    if jammer.ends <= now then remove(id --[[@as string]]) else any = true end
                end
            end
            if not any then break end
            Wait(5000)
        end
        expiring = false
    end)
end

---@param jammer JammerData
---@param cid string|nil
---@param id? string
local function add(jammer, cid, id)
    if not id then
        counter = counter + 1
        id = tostring(counter)
    end
    placedBy[id] = cid
    if cid then SetResourceKvpNoSync(PLACER_KVP .. id, cid) end
    JammerShared.publish(id, jammer)
    if jammer.ends then watchBatteries() end
end

-- the jammers of this script's last run: the server game timer goes on across a restart
---jammer id -> placer's citizen id.
---@type table<string, string>
local placers = {}
local find = StartFindKvp(PLACER_KVP)
repeat
    local name = FindKvp(find)
    if name then placers[name:sub(#PLACER_KVP + 1)] = GetResourceKvpString(name) end
until not name
EndFindKvp(find)
for key, jammer in pairs(JammerShared.all()) do
    local owner, id = JammerShared.parseKey(key)
    if owner == cache.resource and id then
        counter = math.max(counter, tonumber(id) or 0)
        placedBy[id] = placers[id]
        placers[id] = nil
        if jammer.ends then watchBatteries() end
    end
end
-- placers of jammers that did not come back (the server restarted)
for id in pairs(placers) do DeleteResourceKvpNoSync(PLACER_KVP .. id) end

---Returns `x`, `y`, `z`.
---@param src number
---@return number|nil, number|nil, number|nil
local function pedCoords(src)
    local ped = GetPlayerPed(src)
    if ped == 0 then return nil end
    local coords = GetEntityCoords(ped)
    return coords.x, coords.y, coords.z
end

---On foot and alive: placing and picking up need both
---@param src number
---@return boolean
local function canHandle(src)
    local ped = GetPlayerPed(src)
    return ped ~= 0 and GetVehiclePedIsIn(ped, false) == 0 and not tgiLib.IsTargetDead(src)
end

---Whether a live jammer of the kind covers the player's server position (calls, messages, radio talk check it)
---@param src number
---@param kind "radio"|"phone"
---@return boolean
function JammerServer.covers(src, kind)
    if JammerShared.voiceRunning() then return false end
    local x, y, z = pedCoords(src)
    return x ~= nil and JammerShared.covers(kind, x, y, z)
end

---@param src number
local function use(src)
    if JammerShared.voiceRunning() or not config.jammer.active then return end
    if (nextUse[src] or 0) > GetGameTimer() then return end
    nextUse[src] = GetGameTimer() + 1000
    if not canHandle(src) then return end
    local player = tgiLib.getPlayer(src)
    if not player then return end
    if placedCount(tostring(player:getCid())) >= config.jammer.perPlayer then
        Notify(src, "JAMMER_LIMIT", "error")
        return
    end
    pending[src] = GetGameTimer() + 10000
    TriggerClientEvent(PLACE_EVENT, src)
end

---`stopping`: a resource that is stopping.
---@param stopping? string
local function register(stopping)
    if JammerShared.voiceRunning(stopping) then return end
    tgiLib.CreateUseableItem(JammerShared.ITEM, use)
end

register()
AddEventHandler("onResourceStop", function(resource)
    -- the item may point at the stopped script now
    if SIBLINGS[resource] and resource ~= cache.resource then register(resource) end
end)

RegisterNetEvent(("%s:jammerPlaced"):format(cache.resource),
    ---@param x any
    ---@param y any
    ---@param z any
    ---@param heading any
    function(x, y, z, heading)
        local src = source
        local deadline = pending[src]
        pending[src] = nil
        if not deadline or deadline < GetGameTimer() or JammerShared.voiceRunning() or not config.jammer.active then return end
        local spot = JammerShared.read({ x = x, y = y, z = z, heading = heading })
        if not spot or not canHandle(src) then return end
        local px, py, pz = pedCoords(src)
        if not px or not JammerShared.inReach(px, py, pz, spot.x, spot.y, spot.z) then return end
        local player = tgiLib.getPlayer(src)
        if not player then return end
        local cid = tostring(player:getCid())
        if placedCount(cid) >= config.jammer.perPlayer then return end
        if not player:removeItem(JammerShared.ITEM, 1) then return end
        local minutes = config.jammer.duration
        add({
            x = spot.x, y = spot.y, z = spot.z,
            heading = spot.heading % 360.0,
            radius = config.jammer.radius + 0.0,
            radio = true,
            phone = true,
            ends = minutes > 0 and GetGameTimer() + minutes * 60000 or nil,
        }, cid)
        Notify(src, "JAMMER_PLACED", "success")
    end)

RegisterNetEvent(("%s:jammerPickup"):format(cache.resource),
    ---@param id any
    function(id)
        local src = source
        if type(id) ~= "string" or #id > 12 then return end
        local jammer = JammerShared.all()[JammerShared.key(id)]
        if not jammer or not canHandle(src) then return end
        local px, py, pz = pedCoords(src)
        if not px or not JammerShared.inReach(px, py, pz, jammer.x, jammer.y, jammer.z) then return end
        local player = tgiLib.getPlayer(src)
        if not player then return end
        -- taken before the item is given: a give that fails puts it back, and a second pickup meanwhile finds nothing
        local by = placedBy[id]
        remove(id)
        if player:addItem(JammerShared.ITEM, 1) then return end
        add(jammer, by, id)
        Notify(src, "JAMMER_FULL", "error")
    end)

AddEventHandler("playerDropped", function()
    pending[source] = nil
    nextUse[source] = nil
end)
