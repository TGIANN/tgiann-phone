---Framework vehicle tables: qbx / qb player_vehicles, esx owned_vehicles (+ esx_garage columns),
---with jg-advancedgarages columns taking over when that garage runs.

GarageFramework = {}

local JG = "jg-advancedgarages"

---Returns `tableName`, `ownerColumn`, `propsColumn`.
---@return string, string, string
local function tableOf()
    if config.qbx or config.framework == "qb" then return "player_vehicles", "citizenid", "mods" end
    return "owned_vehicles", "owner", "vehicle"
end

---@return boolean
local function jgActive()
    local tableName = tableOf()
    return IsResourceStarted(JG) and GarageUtil.columns(tableName).in_garage == true
end

---@param value any
---@return boolean
local function truthy(value)
    return value == true or tonumber(value) == 1
end

---@param row table
---@param jg boolean
---@return PhoneVehicleState
local function stateOf(row, jg)
    if jg then
        if truthy(row.impound) then return "impounded" end
        return truthy(row.in_garage) and "garaged" or "out"
    end
    if config.qbx or config.framework == "qb" then
        local state = tonumber(row.state)
        if state == 0 then return "out" end
        if state == 2 then return "impounded" end
        return "garaged"
    end
    if row.stored == nil then return "garaged" end
    local stored = tonumber(row.stored) or (row.stored == true and 1 or 0)
    if stored == 2 then return "impounded" end
    return stored == 1 and "garaged" or "out"
end

---@param row table
---@param jg boolean
---@param kind "car"|"air"|"boat"
---@param from? vector3
---@return PhoneVehicleImpound
local function impoundOf(row, jg, kind, from)
    local location, fee, reason, untilMs
    if jg then
        local data = GarageUtil.decode(row.impound_data) or {}
        reason = type(data.reason) == "string" and data.reason ~= "" and data.reason or nil
        fee = tonumber(data.charge or data.cost or data.fee or data.price)
        local retrieval = tonumber(data.retrieval_date or data.retrievalDate or data.release)
        if retrieval then
            if retrieval < 100000000000 then retrieval = retrieval * 1000 end
            if retrieval > os.time() * 1000 then untilMs = retrieval end
        end
        location = GarageLocations.get("framework", row.garage_id)
    elseif config.qbx or config.framework == "qb" then
        fee = tonumber(row.depotprice)
        location = GarageLocations.get("framework", row.garage)
    else
        location = GarageLocations.get("framework", row.pound)
    end
    location = location or GarageLocations.nearestImpound("framework", from, kind)
    return {
        reason = reason,
        fee = fee or (location and location.fee) or 0,
        ["until"] = untilMs,
        garage = GarageLocations.toPayload(location),
    }
end

---@param row table
---@param citizenid string
---@param jg boolean
---@param from? vector3
---@return GarageEntry?
local function fromRow(row, citizenid, jg, from)
    local plate = GarageUtil.plate(row.plate)
    if not plate then return nil end
    local _, _, propsColumn = tableOf()
    local props = GarageUtil.decode(row[propsColumn]) or {}
    local isQb = config.qbx or config.framework == "qb"
    local state = stateOf(row, jg)
    local vehicle = GarageNormalize.vehicle({
        plate = plate,
        props = props,
        state = state,
        spawnName = isQb and row.vehicle or nil,
        hash = isQb and tonumber(row.hash) or nil,
        fuel = row.fuel,
        engine = row.engine,
        body = row.body,
        mileage = row.drivingdistance,
        job = row.job,
    })

    local garageKey = jg and row.garage_id or (isQb and row.garage) or row.parking
    if state == "garaged" then
        vehicle.garage = GarageLocations.toPayload(GarageLocations.get("framework", garageKey))
    elseif state == "impounded" then
        vehicle.impound = impoundOf(row, jg, GarageModels.kind(vehicle.hash), from)
    end
    if jg and type(row.nickname) == "string" and row.nickname ~= "" then vehicle.nickname = row.nickname end

    local coords = config.qbx and GarageUtil.decode(row.coords) or nil
    return {
        vehicle = vehicle,
        props = props,
        ownerCid = citizenid,
        rawPlate = row.plate,
        vehicleId = config.qbx and tonumber(row.id) or nil,
        lastCoords = coords and GarageUtil.point(coords) or nil,
    }
end

---@diagnostic disable-next-line: unused-local
---@param citizenid string
---@param _job? string
---@param from? vector3
---@return GarageEntry[]
function GarageFramework.list(citizenid, _job, from)
    local tableName, ownerColumn = tableOf()
    local rows = MySQL.query.await(("SELECT * FROM `%s` WHERE `%s` = ?"):format(tableName, ownerColumn), { citizenid }) or {}
    local jg = jgActive()
    ---@type GarageEntry[]
    local list = {}
    for i = 1, #rows do
        local entry = fromRow(rows[i], citizenid, jg, from)
        if entry then list[#list + 1] = entry end
    end
    return list
end

---@return boolean
function GarageFramework.canTakeOut()
    return true
end

---Marks a valet-spawned vehicle as out in the garage data.
---@param entry GarageEntry
---@param entity number
---@return boolean
function GarageFramework.takeOut(entry, entity)
    local tableName, ownerColumn = tableOf()
    local columns = GarageUtil.columns(tableName)
    local plate = entry.rawPlate or entry.vehicle.plate
    local sql
    if jgActive() then
        sql = "UPDATE `%s` SET `in_garage` = 0, `impound` = 0 WHERE `plate` = ? AND `%s` = ?"
    elseif config.qbx or config.framework == "qb" then
        sql = columns.depotprice and "UPDATE `%s` SET `state` = 0, `depotprice` = 0 WHERE `plate` = ? AND `%s` = ?" or "UPDATE `%s` SET `state` = 0 WHERE `plate` = ? AND `%s` = ?"
    elseif columns.stored then
        sql = "UPDATE `%s` SET `stored` = 0 WHERE `plate` = ? AND `%s` = ?"
    else
        return true
    end
    local changed = MySQL.update.await(sql:format(tableName, ownerColumn), { plate, entry.ownerCid })
    if (tonumber(changed) or 0) < 1 then return false end

    if jgActive() and HasExport(JG, "registerVehicleOutside") then
        exports[JG]:registerVehicleOutside(entry.vehicle.plate, NetworkGetNetworkIdFromEntity(entity))
    end
    if entry.vehicleId then
        Entity(entity).state:set("vehicleid", entry.vehicleId, true)
    end
    return true
end
