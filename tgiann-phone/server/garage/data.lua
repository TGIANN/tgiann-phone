---Garage data adapter: picks the backend at call time and returns normalised vehicles.
---Backends: tgiann-realparking when it is started, else ai-vehicles on ai-core, else the framework tables
---(qbx / qb / esx, jg columns).

GarageData = {}

---@return "realparking"|"aicore"|"framework"
function GarageData.backendName()
    if GarageRealparking.active() then return "realparking" end
    return GarageAiCore.active() and "aicore" or "framework"
end

---@return GarageBackend
function GarageData.backend()
    if GarageRealparking.active() then return GarageRealparking end
    return GarageAiCore.active() and GarageAiCore or GarageFramework
end

---@param entries GarageEntry[]
---@param citizenid string
local function applyMeta(entries, citizenid)
    local meta = GarageMeta.of(citizenid)
    for i = 1, #entries do
        local vehicle = entries[i].vehicle
        local row = meta[vehicle.plate]
        if row then
            if row.nickname then vehicle.nickname = row.nickname end
            vehicle.favorite = row.favorite
        end
    end
end

---@param entries GarageEntry[]
local function applyLive(entries)
    local live = GarageUtil.liveVehicles()
    for i = 1, #entries do
        local entry = entries[i]
        local entity = live[entry.vehicle.plate]
        if entity then
            entry.entity = entity
            GarageNormalize.applyLive(entry.vehicle, entity)
            local impound = entry.vehicle.impound
            if impound and not impound["until"] then entry.vehicle.impound = nil end
            entry.vehicle.garage = nil
        end
    end
end

---Every vehicle the character owns or has shared with them.
---@param session PhoneSession
---@return GarageEntry[]
function GarageData.list(session)
    local entries = GarageData.backend().list(session.citizenid, nil, GarageUtil.playerCoords(session.source))
    applyLive(entries)
    applyMeta(entries, session.citizenid)
    return entries
end

---`plate`: normalised plate.
---@param session PhoneSession
---@param plate string
---@return GarageEntry?
function GarageData.find(session, plate)
    local entries = GarageData.list(session)
    for i = 1, #entries do
        if entries[i].vehicle.plate == plate then return entries[i] end
    end
    return nil
end

---@param entries GarageEntry[]
---@return PhoneVehicle[]
function GarageData.toPayload(entries)
    ---@type table<integer, PhoneVehicle>
    local list = {}
    for i = 1, #entries do list[i] = entries[i].vehicle end
    return list
end

---Whether the character owns the vehicle (shared vehicles are not owned).
---@param entry GarageEntry
---@param citizenid string
---@return boolean
function GarageData.isOwner(entry, citizenid)
    return entry.ownerCid == citizenid and entry.vehicle.shared == nil
end

---Map point of a vehicle: live entity, parked slot, last saved position, garage or impound.
---@param entry GarageEntry
---@param from? vector3
---@return { x: number, y: number, live: boolean, label?: string }?
function GarageData.locate(entry, from)
    local vehicle = entry.vehicle
    local entity = entry.entity
    if entity and DoesEntityExist(entity) then
        local coords = GetEntityCoords(entity)
        return { x = coords.x, y = coords.y, live = true, label = vehicle.nickname or vehicle.label or vehicle.plate }
    end
    if vehicle.state == "impounded" then
        local garage = vehicle.impound and vehicle.impound.garage
        if not garage then
            garage = GarageLocations.toPayload(GarageLocations.nearestImpound(GarageData.backendName(), from, GarageModels.kind(vehicle.hash)))
        end
        return garage and { x = garage.x, y = garage.y, live = false, label = garage.label } or nil
    end
    local garageLabel = vehicle.garage and vehicle.garage.label or nil
    local point = entry.parked or entry.lastCoords or vehicle.garage
    if not point then return nil end
    return { x = point.x, y = point.y, live = false, label = garageLabel or vehicle.nickname or vehicle.plate }
end
