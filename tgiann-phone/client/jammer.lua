---Jammers on the client while tgiann-voice does not run (shared/jammer.lua). The same file in TGIANN Phone and TGIANN
---Radio: the props and pickup prompts of this script's own jammers (local objects within DRAW metres), and whether a
---live jammer of any of the two scripts covers the player (JammerClient.covered), checked once a second while any
---jammer exists.

JammerClient = {}

local DRAW = 120.0
local CHECK_MS = 1000
local PICKUP_EVENT = ("%s:jammerPickup"):format(cache.resource)

---own jammer id -> local prop.
---@type table<string, number>
local props = {}
---own jammer id -> pickup prompt shown.
---@type table<string, boolean>
local prompts = {}
---@type table<"radio"|"phone", boolean>
local covered = { radio = false, phone = false }
---@type (fun(kind: "radio"|"phone", on: boolean))[]
local listeners = {}
local checking = false

---@param kind "radio"|"phone"
---@return boolean
function JammerClient.covered(kind)
    return covered[kind]
end

---Runs when a jammer starts or stops covering the player for a kind
---@param fn fun(kind: "radio"|"phone", on: boolean)
function JammerClient.onChange(fn)
    listeners[#listeners + 1] = fn
end

---@param id string
local function removeProp(id)
    local prop = props[id]
    props[id] = nil
    if prop and DoesEntityExist(prop) then DeleteEntity(prop) end
end

---@param id string
local function removePrompt(id)
    if not prompts[id] then return end
    prompts[id] = nil
    tgiLibExports:RemoveDrawTextUi(("%s:jammer:%s"):format(cache.resource, id))
end

---@param id string
---@param jammer JammerData
local function spawnProp(id, jammer)
    props[id] = 0
    local loaded, model = pcall(lib.requestModel, JammerShared.MODEL)
    -- the model did not load in time: the next check tries again
    if not loaded then
        if props[id] == 0 then props[id] = nil end
        return
    end
    -- removed while the model loaded
    if props[id] ~= 0 then
        SetModelAsNoLongerNeeded(model)
        return
    end
    -- picked up while the model loaded
    if JammerShared.all()[JammerShared.key(id)] ~= jammer then
        props[id] = nil
        SetModelAsNoLongerNeeded(model)
        return
    end
    local prop = CreateObject(model, jammer.x, jammer.y, jammer.z, false, false, false)
    SetModelAsNoLongerNeeded(model)
    SetEntityHeading(prop, jammer.heading)
    PlaceObjectOnGroundProperly(prop)
    FreezeEntityPosition(prop, true)
    props[id] = prop
end

---@param id string
---@param jammer JammerData
local function addPrompt(id, jammer)
    prompts[id] = true
    tgiLibExports:AddDrawTextUi({
        name = ("%s:jammer:%s"):format(cache.resource, id),
        button = "E",
        text = t("JAMMER_PICKUP"),
        coords = vector3(jammer.x, jammer.y, jammer.z + 0.5),
        maxDistance = 3.0,
        pressDistance = 1.8,
        car = false,
        onPressed = function() TriggerServerEvent(PICKUP_EVENT, id) end,
    })
end

---@param kind "radio"|"phone"
---@param on boolean
local function setCovered(kind, on)
    if covered[kind] == on then return end
    covered[kind] = on
    for i = 1, #listeners do listeners[i](kind, on) end
end

---`stopping`: a resource that is stopping: its jammers and tgiann-voice's takeover end now.
---@param stopping? string
local function check(stopping)
    local coords = GetEntityCoords(cache.ped)
    local voice = JammerShared.voiceRunning(stopping)
    for _, jammer in pairs(JammerShared.all()) do
        local id = jammer.id
        if jammer.owner == cache.resource and id then
            local distance = #(coords - vector3(jammer.x, jammer.y, jammer.z))
            if not voice and distance <= DRAW then
                if not props[id] then CreateThread(function() spawnProp(id, jammer) end) end
                if not prompts[id] then addPrompt(id, jammer) end
            else
                removeProp(id)
                removePrompt(id)
            end
        end
    end
    setCovered("radio", not voice and JammerShared.covers("radio", coords.x, coords.y, coords.z, stopping))
    setCovered("phone", not voice and JammerShared.covers("phone", coords.x, coords.y, coords.z, stopping))
end

local function startChecking()
    if checking then return end
    checking = true
    CreateThread(function()
        while next(JammerShared.all()) do
            check()
            Wait(CHECK_MS)
        end
        setCovered("radio", false)
        setCovered("phone", false)
        checking = false
    end)
end

JammerShared.onChange(function(key, jammer)
    local owner, id = JammerShared.parseKey(key)
    if owner == cache.resource and id and not jammer then
        removeProp(id)
        removePrompt(id)
    end
    if jammer then startChecking() end
end)
startChecking()

-- a jammer's script stopping or tgiann-voice starting changes what covers without a key change
AddEventHandler("onClientResourceStart", function() if next(JammerShared.all()) then check() end end)
AddEventHandler("onClientResourceStop", function(resource)
    if resource ~= cache.resource and next(JammerShared.all()) then check(resource) end
end)

---The item was used: crouch, put it down in front, tell the server where
RegisterNetEvent(("%s:jammerPlace"):format(cache.resource), function()
    local ped = cache.ped
    if cache.vehicle or IsEntityDead(ped) then return end
    lib.playAnim(ped, "pickup_object", "pickup_low", 8.0, 8.0, 1000, 0)
    Wait(600)
    local front = GetOffsetFromEntityInWorldCoords(ped, 0.0, 0.6, 0.0)
    local coords = GetEntityCoords(ped)
    -- the floor below the ped's own height, not a counter or shelf it faces
    local found, ground = GetGroundZFor_3dCoord(front.x, front.y, front.z, false)
    local z = found and JammerShared.inReach(coords.x, coords.y, coords.z, front.x, front.y, ground) and ground or coords.z - 0.95
    TriggerServerEvent(("%s:jammerPlaced"):format(cache.resource), front.x, front.y, z, GetEntityHeading(ped))
end)

AddEventHandler("onResourceStop", function(resource)
    if resource ~= cache.resource then return end
    for id in pairs(props) do removeProp(id) end
    for id in pairs(prompts) do removePrompt(id) end
end)
