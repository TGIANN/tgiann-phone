---tgiann-realparking backend (config.garage.useTgiannRealparking): vehicles, valet take-out and sharing
---all go through realparking exports.

GarageRealparking = {}

local RES = "tgiann-realparking"

---@return boolean
function GarageRealparking.active()
    return config.garage.useTgiannRealparking == true and IsResourceStarted(RES)
end

---@type table<string, true>
local STATES = { garaged = true, out = true, impounded = true }

---`row`: GetPlayerVehicleDetails row.
---`from`: player coords, picks the nearest impound.
---@param row table
---@param kind "car"|"air"|"boat"
---@param from? vector3
---@return PhoneVehicleImpound?
local function impoundOf(row, kind, from)
    local impound = type(row.impound) == "table" and row.impound or nil
    if not impound then return nil end
    local fine = tonumber(impound.fine) or 0
    local byType = type(impound.feeByType) == "table" and tonumber(impound.feeByType[kind]) or nil
    local finish = tonumber(impound.finishUnixTime)
    return {
        reason = type(impound.reason) == "string" and impound.reason ~= "" and impound.reason or nil,
        fee = byType and fine + byType or tonumber(impound.fee) or fine,
        ["until"] = finish and finish > os.time() and finish * 1000 or nil,
        garage = GarageLocations.toPayload(GarageLocations.nearestImpound("realparking", from, kind)),
    }
end

---`row`: GetPlayerVehicleDetails row.
---@param row table
---@param citizenid string
---@param from? vector3
---@return GarageEntry?
local function fromRow(row, citizenid, from)
    local plate = GarageUtil.plate(row.plate)
    if not plate then return nil end
    local props = GarageUtil.decode(row.properties) or {}
    ---@type PhoneVehicleState
    local state = STATES[row.state] and row.state or (row.garageKey and "garaged" or "impounded")
    local vehicle = GarageNormalize.vehicle({ plate = plate, props = props, state = state, job = row.job })
    local parked = state == "garaged" and GarageUtil.point(row.coords) or nil

    if state == "garaged" and row.garageKey then
        local location = GarageLocations.get("realparking", row.garageKey)
        local point = location or parked
        if point then
            vehicle.garage = {
                key = tostring(row.garageKey),
                label = location and location.label or row.garageLabel or tostring(row.garageKey),
                x = point.x,
                y = point.y,
            }
        end
    end

    local insurance = type(row.insurance) == "table" and row.insurance or nil
    if insurance then
        vehicle.insurance = { daysLeft = tonumber(insurance.daysLeft) or 0, towing = tonumber(insurance.towing) or 0 }
    end
    vehicle.impound = impoundOf(row, GarageModels.kind(vehicle.hash), from)

    local ownerCid = citizenid
    if type(row.sharedFrom) == "table" and row.sharedFrom.ownerCid then
        ownerCid = row.sharedFrom.ownerCid
        vehicle.shared = { owner = row.sharedFrom.ownerName or "" }
    end
    if type(row.sharedTo) == "table" and #row.sharedTo > 0 then
        local list = {}
        for i = 1, #row.sharedTo do
            list[i] = { cid = row.sharedTo[i].cid, name = row.sharedTo[i].name or "" }
        end
        vehicle.sharedWith = list
    end

    return { vehicle = vehicle, props = props, ownerCid = ownerCid, parked = parked }
end

---`from`: player coords.
---@param citizenid string
---@param job? string
---@param from? vector3
---@return GarageEntry[]
function GarageRealparking.list(citizenid, job, from)
    local rows = exports[RES]:GetPlayerVehicleDetails(citizenid, job) or {}
    ---@type GarageEntry[]
    local list = {}
    for i = 1, #rows do
        local entry = fromRow(rows[i], citizenid, from)
        if entry then list[#list + 1] = entry end
    end
    return list
end

---@return boolean
function GarageRealparking.canTakeOut()
    return true
end

---Removes the parked record of a vehicle that the valet just spawned.
---@param entry GarageEntry
---@return boolean
function GarageRealparking.takeOut(entry)
    if entry.vehicle.state ~= "garaged" then return true end
    return exports[RES]:TakeVehicleOut(entry.vehicle.plate) == true
end

---@param plate string
---@return { cid: string, name: string }[]
function GarageRealparking.shares(plate)
    return exports[RES]:GetVehicleShares(plate) or {}
end

---Returns `ok`, `error` (realparking error key).
---@param ownerCid string
---@param plate string
---@param targetCid string
---@return boolean, string?
function GarageRealparking.share(ownerCid, plate, targetCid)
    local ok, err = exports[RES]:ShareVehicle(ownerCid, plate, targetCid)
    return ok == true, err
end

---Returns `ok`, `error` (realparking error key).
---@param ownerCid string
---@param plate string
---@param targetCid string
---@return boolean, string?
function GarageRealparking.unshare(ownerCid, plate, targetCid)
    local ok, err = exports[RES]:UnshareVehicle(ownerCid, plate, targetCid)
    return ok == true, err
end

---@param plate string
---@param citizenid string
---@return boolean
function GarageRealparking.isSharedWith(plate, citizenid)
    return exports[RES]:IsVehicleSharedWith(plate, citizenid) == true
end
