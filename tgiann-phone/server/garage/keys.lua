---Key script bridge of Garage: who holds keys, handing keys over, door locks.
GarageKeys = {}

local QBX_GRANT_TTL = 30000

---Returns `resource` (name of the key script in use (tgiann-lib's choice under the phone's garage setting)).
---@return string?
function GarageKeys.system()
    return tgiLib.VehicleKeySystem(config.garage.keys)
end

---`plate`: normalised plate.
---@param source number
---@param plate string
---@param entity? number
---@return boolean
function GarageKeys.has(source, plate, entity)
    return tgiLib.HasVehicleKey(source, plate, entity, config.garage.keys)
end

---Gives a player keys of a vehicle (share without realparking).
---`plate`: normalised plate.
---`entity`: needed by qbx_vehiclekeys.
---@param source number
---@param plate string
---@param entity? number
---@return boolean
function GarageKeys.give(source, plate, entity)
    return tgiLib.GiveVehicleKeyTo(source, plate, entity, "temporary", config.garage.keys)
end

---@param entity number
---@param locked boolean
function GarageKeys.setLocked(entity, locked)
    local status = locked and 2 or 1
    SetVehicleDoorsLocked(entity, status)
    local system = GarageKeys.system()
    if system == "tgiann-hotwire" then
        Entity(entity).state:set("changeLockStatus", status, true)
    elseif system == "qbx_vehiclekeys" then
        Entity(entity).state:set("doorslockstate", status, true)
    end
end

---@type table<number, { netId: number, expires: number }>
local qbxGrants = {}

---Lets the client ask for qbx keys of the vehicle the valet just spawned for it (one use, short lived).
---@param source number
---@param netId number
function GarageKeys.allowQbxGrant(source, netId)
    qbxGrants[source] = { netId = netId, expires = GetGameTimer() + QBX_GRANT_TTL }
end

RegisterNetEvent("tgiann-phone:garageGiveKeys",
    ---@param netId any
    function(netId)
        local source = source
        local grant = qbxGrants[source]
        qbxGrants[source] = nil
        if not grant or grant.netId ~= netId or GetGameTimer() > grant.expires then return end
        if GarageKeys.system() ~= "qbx_vehiclekeys" or not HasExport("qbx_vehiclekeys", "GiveKeys") then return end
        local entity = NetworkGetEntityFromNetworkId(netId)
        if not entity or entity == 0 or not DoesEntityExist(entity) then return end
        exports.qbx_vehiclekeys:GiveKeys(source, entity)
    end)

AddEventHandler("playerDropped", function()
    qbxGrants[source] = nil
end)
