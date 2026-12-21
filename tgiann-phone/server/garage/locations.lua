---Garage and impound locations of the running garage script, normalised to { key, label, x, y, impound }.

GarageLocations = {}

local REALPARKING = "tgiann-realparking"
local CACHE_MS = 60000

---@type table<string, GarageLocation>?
local cache
local cachedAt = 0

local KINDS = { car = "car", air = "air", boat = "boat", sea = "boat", any = "any" }

---@param list table<string, GarageLocation>
---@param key any
---@param label any
---@param coords any
---@param extra? { impound?: boolean, fee?: number, vehicleType?: string, jobs?: string[] }
local function put(list, key, label, coords, extra)
    if type(key) ~= "string" and type(key) ~= "number" then return end
    key = tostring(key)
    local point = GarageUtil.point(coords)
    if not point or list[key] then return end
    extra = extra or {}
    local jobs = type(extra.jobs) == "table" and next(extra.jobs) and extra.jobs or nil
    list[key] = {
        key = key,
        label = type(label) == "string" and label ~= "" and label or key,
        x = point.x,
        y = point.y,
        impound = extra.impound == true,
        fee = tonumber(extra.fee),
        kind = KINDS[extra.vehicleType] or "any",
        jobs = jobs,
    }
end

---First usable coordinate of a garage entry from any of the common garage scripts.
---@param data table
---@return any
local function coordsOf(data)
    if data.coords then return data.coords end
    if data.takeVehicle then return data.takeVehicle end
    if data.EntryPoint then return data.EntryPoint end
    if data.GetOutPoint then return data.GetOutPoint end
    ---@type any
    local access = data.accessPoints and data.accessPoints[1]
    if access then return access.coords or access end
    ---@type any
    local slot = data.slots and data.slots[1]
    if slot then return slot.coord or slot end
    if data.x and data.y then return data end
    return nil
end

---@param list table<string, GarageLocation>
local function loadRealparking(list)
    for key, data in pairs(exports[REALPARKING]:GetGarageList() or {}) do
        put(list, key, data.label, data, { impound = data.type == "impound", vehicleType = data.vehicleType, jobs = data.jobs })
    end
end

---@param list table<string, GarageLocation>
---@param source table<string, any>?
local function loadGeneric(list, source)
    for key, data in pairs(source or {}) do
        if type(data) == "table" then
            local impound = data.type == "depot" or data.type == "impound" or data.garageType == "impound"
            put(list, data.id or data.name or key, data.label or data.name, coordsOf(data), { impound = impound, vehicleType = data.vehicleType })
        end
    end
end

---@param list table<string, GarageLocation>
local function loadFramework(list)
    if HasExport("jg-advancedgarages", "getAllGarages") then
        loadGeneric(list, exports["jg-advancedgarages"]:getAllGarages())
    end
    if config.qbx and HasExport("qbx_garages", "GetGarages") then
        loadGeneric(list, exports.qbx_garages:GetGarages())
    elseif HasExport("qb-garages", "getAllGarages") then
        loadGeneric(list, exports["qb-garages"]:getAllGarages())
    end
end

---ai-garages' garages and impounds (its admin panel file, the same one its own clients read)
---@param list table<string, GarageLocation>
local function loadAiGarages(list)
    local file = LoadResourceFile("ai-garages", "data/garages.json")
    local garages = file and json.decode(file)
    ---@type table<string, any>
    local all = type(garages) == "table" and garages or {}
    for key, data in pairs(all) do
        if type(data) == "table" and data.coords then
            put(list, key, data.label, data.coords, { impound = data.impound == true, vehicleType = data.type, jobs = data.jobs })
        end
    end
end

---@param backend string
---@return table<string, GarageLocation>
function GarageLocations.all(backend)
    local now = GetGameTimer()
    if cache and now - cachedAt < CACHE_MS then return cache end
    local list = {}
    if backend == "realparking" then
        loadRealparking(list)
    elseif backend == "aicore" then
        loadAiGarages(list)
    else
        loadFramework(list)
    end
    cache, cachedAt = list, now
    return list
end

---@param backend string
---@param key any
---@return GarageLocation?
function GarageLocations.get(backend, key)
    if key == nil then return nil end
    return GarageLocations.all(backend)[tostring(key)]
end

---Closest impound to a point (or any impound when the point is unknown) that takes this kind of vehicle.
---@param backend string
---@param from? vector3
---@param kind? "car"|"air"|"boat"
---@return GarageLocation?
function GarageLocations.nearestImpound(backend, from, kind)
    local best, bestDist
    for _, location in pairs(GarageLocations.all(backend)) do
        if location.impound and (not kind or location.kind == "any" or location.kind == kind) then
            local dist = from and #(vector2(from.x, from.y) - vector2(location.x, location.y)) or 0
            if not best or dist < bestDist then best, bestDist = location, dist end
        end
    end
    if not best and kind then return GarageLocations.nearestImpound(backend, from) end
    return best
end

---@param location? GarageLocation
---@return { key: string, label: string, x: number, y: number }?
function GarageLocations.toPayload(location)
    if not location then return nil end
    return { key = location.key, label = location.label, x = location.x, y = location.y }
end

AddEventHandler("onResourceStart", function()
    cache = nil
end)
