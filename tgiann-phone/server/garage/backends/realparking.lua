local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/garage/backends/realparking'] = __tlua_m; ---tgiann-realparking backend (config.garage.useTgiannRealparking): vehicles, valet take-out and sharing
---all go through realparking exports.
local GarageLocations = __tlua['tgiann-phone/server/garage/locations'].GarageLocations;
local GarageModels = __tlua['tgiann-phone/server/garage/models'].GarageModels;
local GarageNormalize = __tlua['tgiann-phone/server/garage/normalize'].GarageNormalize;
local GarageUtil = __tlua['tgiann-phone/server/garage/util'].GarageUtil;

local GarageRealparking = {} __tlua_m.GarageRealparking = GarageRealparking;

local RES = "tgiann-realparking"

function GarageRealparking.active()
    return config.garage.useTgiannRealparking == true and IsResourceStarted(RES)
end

local STATES = { garaged = true, out = true, impounded = true }

---@param row table GetPlayerVehicleDetails row
---@param from? vector3 player coords, picks the nearest impound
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

---@param row table GetPlayerVehicleDetails row
local function fromRow(row, citizenid, from)
    local plate = GarageUtil.plate(row.plate)
    if not plate then return nil end
    local props = GarageUtil.decode(row.properties) or {}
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

---@param from? vector3 player coords
function GarageRealparking.list(citizenid, job, from)
    local rows = exports[RES]:GetPlayerVehicleDetails(citizenid, job) or {}
    local list = {}
    for i = 1, #rows do
        local entry = fromRow(rows[i], citizenid, from)
        if entry then list[#list + 1] = entry end
    end
    return list
end

function GarageRealparking.canTakeOut()
    return true
end

---Removes the parked record of a vehicle that the valet just spawned.
function GarageRealparking.takeOut(entry)
    if entry.vehicle.state ~= "garaged" then return true end
    return exports[RES]:TakeVehicleOut(entry.vehicle.plate) == true
end

function GarageRealparking.shares(plate)
    return exports[RES]:GetVehicleShares(plate) or {}
end

---@return boolean ok, string? error realparking error key
function GarageRealparking.share(ownerCid, plate, targetCid)
    local ok, err = exports[RES]:ShareVehicle(ownerCid, plate, targetCid)
    return ok == true, err
end

---@return boolean ok, string? error realparking error key
function GarageRealparking.unshare(ownerCid, plate, targetCid)
    local ok, err = exports[RES]:UnshareVehicle(ownerCid, plate, targetCid)
    return ok == true, err
end

function GarageRealparking.isSharedWith(plate, citizenid)
    return exports[RES]:IsVehicleSharedWith(plate, citizenid) == true
end
-- built from realparking.tlua by cfx-lua-ls
