---Garage valet delivery: charge, spawn point from the client, server-side spawn, garage state, refund on failure.

local SPAWN_POINT_TIMEOUT = 10000
local SPAWN_WAIT = 5000
local SPAWN_TOLERANCE = 40.0
local BUSY_STALE_MS = 60000

---citizenid -> game timer the lock expires.
---@type table<string, number>
local busyCitizens = {}
---plate -> game timer the lock expires.
---@type table<string, number>
local busyPlates = {}

---@param map table<string, number>
---@param key string
---@return boolean
local function isBusy(map, key)
    local expires = map[key]
    return expires ~= nil and expires > GetGameTimer()
end

---Road point the player's client picked, checked against the player's server position.
---@param source number
---@return { x: number, y: number, z: number, h: number }?
local function requestSpawnPoint(source)
    local p = promise.new()
    lib.callback("tgiann-phone:garageSpawnPoint", source,
        ---@param point any
        function(point) p:resolve(point or false) end)
    SetTimeout(SPAWN_POINT_TIMEOUT, function() p:resolve(false) end)
    ---@type any
    local point = Citizen.Await(p)
    if type(point) ~= "table" then return nil end
    local x, y, z, h = tonumber(point.x), tonumber(point.y), tonumber(point.z), tonumber(point.h) or 0.0
    if not x or not y or not z then return nil end

    local coords = GarageUtil.playerCoords(source)
    if not coords then return nil end
    local valet = config.garage.valet
    local distance = #(vector3(x, y, z) - coords)
    local min = (tonumber(valet.spawnDistanceMin) or 0) * 0.5
    local max = (tonumber(valet.spawnDistanceMax) or 80) + SPAWN_TOLERANCE
    if distance < min or distance > max then return nil end
    return { x = x, y = y, z = z, h = h }
end

---Returns `entity`.
---@param source number
---@param entry GarageEntry
---@param point { x: number, y: number, z: number, h: number }
---@return number?
local function spawnVehicle(source, entry, point)
    local hash = entry.vehicle.hash
    local class = entry.modelClass
    local spawnType = (class == 8 or class == 13) and "bike" or GarageModels.spawnType(hash)
    local entity = CreateVehicleServerSetter(hash, spawnType, point.x, point.y, point.z, point.h)
    local waited = 0
    while (not entity or entity == 0 or not DoesEntityExist(entity)) and waited < SPAWN_WAIT do
        Wait(50)
        waited = waited + 50
    end
    if not entity or entity == 0 or not DoesEntityExist(entity) then return nil end
    SetEntityRoutingBucket(entity, GetPlayerRoutingBucket(source))
    SetVehicleNumberPlateText(entity, entry.vehicle.plate)
    if SetEntityOrphanMode then SetEntityOrphanMode(entity, 2) end
    return entity
end

---@param source number
---@param session PhoneSession
---@param plate string
---@return { ok: boolean, error?: string, charged?: number }
local function deliver(source, session, plate)
    local entry, price, _, err = GarageValet.validate(session, plate)
    if not entry then return { ok = false, error = err } end
    local citizenid = session.citizenid
    local name = GarageUtil.displayName(entry.vehicle)

    if not MoneyUtility.chargeBank(citizenid, price, t("GARAGE_BANK_VALET")) then
        return { ok = false, error = "no_money" }
    end

    ---@param code string
    ---@return { ok: boolean, error: string }
    local function fail(code)
        GarageValet.refund(citizenid, price)
        if price > 0 then GarageNotify.player(source, "valet", t("GARAGE_NOTIF_VALET_REFUND", name, FormatMoney(price))) end
        return { ok = false, error = code }
    end

    GarageNotify.player(source, "valet", t("GARAGE_NOTIF_VALET_ONWAY", name))

    local point = requestSpawnPoint(source)
    if not point then return fail("no_spawn") end
    if GarageUtil.findLive(plate) then return fail("already_out") end

    local backend = GarageData.backend()
    if backend.spawn then
        -- the backend's own spawn puts the look, fuel and keys on and marks it out
        if not backend.spawn(source, entry, point) then return fail("spawn_failed") end
    else
        local entity = spawnVehicle(source, entry, point)
        if not entity then return fail("spawn_failed") end

        if not backend.takeOut(entry, entity) then
            DeleteEntity(entity)
            return fail("spawn_failed")
        end

        local netId = NetworkGetNetworkIdFromEntity(entity)
        if GarageKeys.system() == "qbx_vehiclekeys" then GarageKeys.allowQbxGrant(source, netId) end
        local props = GarageNormalize.spawnProps(entry)
        TriggerClientEvent("tgiann-phone:garageApplyVehicle", source, netId, props, entry.vehicle.fuel)
    end

    GarageValet.startCooldown(citizenid)
    GarageNotify.player(source, "valet", t("GARAGE_NOTIF_VALET_ARRIVED", name), { app = "garage", plate = plate, x = point.x, y = point.y })
    return { ok = true, charged = price }
end

lib.callback.register("tgiann-phone:garageValet",
    ---@param data any
    function(source, data)
        local session, plate = GarageServer.request(source, data)
        if not session or not plate then return { ok = false, error = "failed" } end
        local citizenid = session.citizenid
        if isBusy(busyCitizens, citizenid) or isBusy(busyPlates, plate) then return { ok = false, error = "busy" } end
        local expires = GetGameTimer() + BUSY_STALE_MS
        busyCitizens[citizenid], busyPlates[plate] = expires, expires
        local result = deliver(source, session, plate)
        busyCitizens[citizenid], busyPlates[plate] = nil, nil
        return result
    end)
