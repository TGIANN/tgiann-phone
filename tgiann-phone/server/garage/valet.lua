local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/garage/valet'] = __tlua_m; ---Garage valet: rules, price quote, cooldown and refunds. The delivery itself lives in valetSpawn.lua.
local GarageServer = __tlua['tgiann-phone/server/garage/callbacks'].GarageServer;
local GarageData = __tlua['tgiann-phone/server/garage/data'].GarageData;
local GarageLocations = __tlua['tgiann-phone/server/garage/locations'].GarageLocations;
local GarageUtil = __tlua['tgiann-phone/server/garage/util'].GarageUtil;

local GarageValet = {} __tlua_m.GarageValet = GarageValet;

local BANK = "tgiann-bank"

---@type table<string, number> citizenid -> os.time() the cooldown ends
local cooldowns = {}

---@return number seconds
function GarageValet.cooldownLeft(citizenid)
    local ends = cooldowns[citizenid]
    if not ends then return 0 end
    local left = ends - os.time()
    if left <= 0 then
        cooldowns[citizenid] = nil
        return 0
    end
    return left
end

function GarageValet.startCooldown(citizenid)
    local seconds = tonumber(config.garage.valet.cooldownSeconds) or 0
    if seconds > 0 then cooldowns[citizenid] = os.time() + seconds end
end

local function originOf(entry)
    local vehicle = entry.vehicle
    if vehicle.state == "impounded" then return vehicle.impound and vehicle.impound.garage or nil end
    return entry.parked or vehicle.garage or entry.lastCoords
end

local function jobAllowed(session, entry)
    local job = tgiLib.getJob(session.xPlayer)
    local jobName = job and job.name
    if entry.vehicle.job and entry.vehicle.job ~= jobName then return false end
    local garage = entry.vehicle.garage
    local location = garage and GarageLocations.get(GarageData.backendName(), garage.key)
    if location and location.jobs then
        for i = 1, #location.jobs do
            if location.jobs[i] == jobName then return true end
        end
        return false
    end
    return true
end

---Checks every valet rule and prices the delivery.
---Boats, helicopters, planes and trains can not be brought by the valet.
local NON_LAND_CLASSES = { [14] = true, [15] = true, [16] = true, [21] = true }

---@param plate string normalised plate
---@return GarageEntry? entry
---@return number price
---@return number distance meters
---@return string? error
function GarageValet.validate(session, plate)
    local valet = config.garage.valet
    if valet.enabled ~= true or not GarageData.backend().canTakeOut() then return nil, 0, 0, "valet_disabled" end

    local entry = GarageData.find(session, plate)
    if not entry then return nil, 0, 0, "not_found" end
    local vehicle = entry.vehicle
    if vehicle.shared and valet.allowShared ~= true then return nil, 0, 0, "not_allowed" end
    if not jobAllowed(session, entry) then return nil, 0, 0, "not_allowed" end
    local class = lib.callback.await("tgiann-phone:garageModelClass", session.source, vehicle.hash)
    if type(class) == "number" and NON_LAND_CLASSES[class] then return nil, 0, 0, "land_only" end
    entry.modelClass = type(class) == "number" and class or nil

    if vehicle.state == "out" or entry.entity or GarageUtil.findLive(plate) then return nil, 0, 0, "already_out" end
    if vehicle.state == "impounded" then
        if valet.allowImpounded ~= true or vehicle.shared then return nil, 0, 0, "impounded" end
        if vehicle.impound and vehicle.impound["until"] then return nil, 0, 0, "impounded" end
    end
    if GarageValet.cooldownLeft(session.citizenid) > 0 then return nil, 0, 0, "cooldown" end

    local distance = 0
    local origin = originOf(entry)
    local coords = GarageUtil.playerCoords(session.source)
    if origin and coords then
        distance = #(vector2(coords.x, coords.y) - vector2(origin.x, origin.y))
    end
    local maxDistance = tonumber(valet.maxDistance) or 0
    if maxDistance > 0 and distance > maxDistance then return nil, 0, distance, "too_far" end

    local price = (tonumber(valet.basePrice) or 0) + (tonumber(valet.perKm) or 0) * distance / 1000
    if vehicle.state == "impounded" and vehicle.impound then price = price + (tonumber(vehicle.impound.fee) or 0) end
    return entry, math.floor(price + 0.5), math.floor(distance + 0.5), nil
end

---Gives a valet charge back (tgiann-bank main account when it runs, else the framework bank).
function GarageValet.refund(citizenid, amount)
    if amount <= 0 then return end
    if IsResourceStarted(BANK) then
        local iban = exports[BANK]:GetMainIban(citizenid)
        if iban and exports[BANK]:AddMoney(iban, amount, t("GARAGE_BANK_REFUND")) ~= false then return end
    end
    local xPlayer = tgiLib.getPlayerById(citizenid)
    if xPlayer then tgiLib.addMoney(xPlayer, "bank", amount) end
end

lib.callback.register("tgiann-phone:garageValetQuote", function(source, data)
    local session, plate = GarageServer.request(source, data)
    if not session or not plate then return { ok = false, error = "failed", price = 0, distance = 0 } end
    local entry, price, distance, err = GarageValet.validate(session, plate)
    if not entry then return { ok = false, error = err, price = price, distance = distance } end
    return { ok = true, price = price, distance = distance }
end)
-- built from valet.tlua by cfx-lua-ls
