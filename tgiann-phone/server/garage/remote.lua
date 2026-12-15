---Garage remote key: lock, unlock, lights + horn, engine for a vehicle near the player.
local GarageServer = __tlua['tgiann-phone/server/garage/callbacks'].GarageServer;
local GarageData = __tlua['tgiann-phone/server/garage/data'].GarageData;
local GarageKeys = __tlua['tgiann-phone/server/garage/keys'].GarageKeys;
local GarageUtil = __tlua['tgiann-phone/server/garage/util'].GarageUtil;

local RATE_MS = 1500

local ACTION_SETTING = { lock = "lock", unlock = "lock", lights = "lights", engine = "engine" }

---@type table<number, number> source -> game timer of the last action
local lastAction = {}

local function canControl(source, session, plate, entity)
    if GarageData.find(session, plate) then return true end
    return GarageKeys.has(source, plate, entity)
end

local function runRemote(source, plate, action)
    local session = GarageUtil.session(source)
    local remote = config.garage.remote
    if not session or remote.enabled ~= true then return { ok = false, error = "remote_disabled" } end
    local setting = ACTION_SETTING[action]
    if not setting or not (remote.actions and remote.actions[setting]) then return { ok = false, error = "remote_disabled" } end

    local now = GetGameTimer()
    if lastAction[source] and now - lastAction[source] < RATE_MS then return { ok = false, error = "busy" } end
    lastAction[source] = now

    local entity = GarageUtil.findLive(plate)
    if not entity then return { ok = false, error = "not_spawned" } end
    local coords = GarageUtil.playerCoords(source)
    if not coords or GetEntityRoutingBucket(entity) ~= GetPlayerRoutingBucket(source)
        or #(GetEntityCoords(entity) - coords) > (tonumber(remote.range) or 60.0) then
        return { ok = false, error = "too_far" }
    end
    if not canControl(source, session, plate, entity) then return { ok = false, error = "no_keys" } end

    local state
    if action == "lock" or action == "unlock" then
        state = action == "lock"
        GarageKeys.setLocked(entity, state)
    elseif action == "engine" then
        state = not GetIsVehicleEngineRunning(entity)
    end

    local owner = NetworkGetEntityOwner(entity)
    if not owner or owner <= 0 then owner = source end
    TriggerClientEvent("tgiann-phone:garageRemoteFx", owner, NetworkGetNetworkIdFromEntity(entity), action, state)
    return { ok = true }
end

lib.callback.register("tgiann-phone:garageRemote", function(source, data)
    local session, plate = GarageServer.request(source, data)
    if not session or not plate or type(data.action) ~= "string" then return { ok = false, error = "failed" } end
    return runRemote(source, plate, data.action)
end)

AddEventHandler("playerDropped", function()
    lastAction[source] = nil
end)
-- built from remote.tlua by cfx-lua-ls
