---ai-core backend: owned vehicles of ai-vehicles, garages and impounds of ai-garages. The valet spawns through
---ai-vehicles, which applies the stored look and fuel, gives the keys and marks the vehicle out.

GarageAiCore = {}

local VEHICLES = "ai-vehicles"
local SPAWN_TIMEOUT = 10000

---@return boolean
function GarageAiCore.active()
    return config.framework == "aicore" and IsResourceStarted(VEHICLES)
end

---@type table<string, PhoneVehicleState>
local STATES = { garage = "garaged", out = "out", impound = "impounded" }

---`owned`: ai-vehicles OwnedVehicle.
---@param owned table
---@param citizenid string
---@param from? vector3
---@return GarageEntry?
local function fromVehicle(owned, citizenid, from)
    local plate = GarageUtil.plate(owned.plate)
    if not plate then return nil end
    local props = type(owned.props) == "table" and owned.props or {}
    local state = STATES[owned.state] or "garaged"
    local vehicle = GarageNormalize.vehicle({
        plate = plate,
        props = props,
        state = state,
        spawnName = owned.model,
        hash = joaat(owned.model),
        fuel = owned.fuel,
        engine = owned.engine,
        body = owned.body,
    })

    if state == "garaged" then
        vehicle.garage = GarageLocations.toPayload(GarageLocations.get("aicore", owned.garage))
    elseif state == "impounded" then
        local location = GarageLocations.get("aicore", owned.garage) or GarageLocations.nearestImpound("aicore", from, GarageModels.kind(vehicle.hash))
        vehicle.impound = { fee = location and location.fee or 0, garage = GarageLocations.toPayload(location) }
    end

    return { vehicle = vehicle, props = props, ownerCid = citizenid, rawPlate = owned.plate, vehicleId = owned.id }
end

---ai-vehicles keeps the vehicles of online characters (the phone's owner always is).
---`citizenid`: ai-core's citizenid is the character id.
---@diagnostic disable-next-line: unused-local
---@param citizenid string
---@param _job? string
---@param from? vector3
---@return GarageEntry[]
function GarageAiCore.list(citizenid, _job, from)
    ---@type any[]
    local owned = exports[VEHICLES]:GetVehicles({ type = "character", id = tostring(citizenid) }) or {}
    ---@type GarageEntry[]
    local list = {}
    for i = 1, #owned do
        local entry = fromVehicle(owned[i], citizenid, from)
        if entry then list[#list + 1] = entry end
    end
    return list
end

---@return boolean
function GarageAiCore.canTakeOut()
    return true
end

---Spawns the vehicle through ai-vehicles at the valet's spot.
---Returns `entity`.
---@param source number
---@param entry GarageEntry
---@param point { x: number, y: number, z: number, h: number }
---@return number?
function GarageAiCore.spawn(source, entry, point)
    if not entry.vehicleId then return nil end
    local p = promise.new()
    exports[VEHICLES]:SpawnVehicle(entry.vehicleId, { x = point.x, y = point.y, z = point.z, heading = point.h }, source,
        ---@param netId any
        function(netId)
            p:resolve(netId or false)
        end, "garage")
    SetTimeout(SPAWN_TIMEOUT, function() p:resolve(false) end)
    ---@type number|false
    local netId = Citizen.Await(p)
    if not netId then return nil end
    local entity = NetworkGetEntityFromNetworkId(netId)
    if entity == 0 or not DoesEntityExist(entity) then return nil end
    SetEntityRoutingBucket(entity, GetPlayerRoutingBucket(source))
    return entity
end

---ai-vehicles marked it out when it spawned it.
---@return boolean
function GarageAiCore.takeOut()
    return true
end
