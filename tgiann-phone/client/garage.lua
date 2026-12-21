---Garage: NUI bridge to the garage callbacks, valet spawn point and model labels.
Garage = {}

local CALLBACKS = {
    "garageList", "garageLocate", "garageValetQuote", "garageValet", "garageRemote",
    "garageSetMeta", "garageShares", "garageShare", "garageUnshare",
}

local SPAWN_SAMPLES = 24
local CURB_INSET = 1.1
local MAX_CURB_DISTANCE = 14.0
local LABEL_LIMIT = 300

local CLASS_KEYS = {
    [0] = "GARAGE_CLASS_COMPACTS", "GARAGE_CLASS_SEDANS", "GARAGE_CLASS_SUVS", "GARAGE_CLASS_COUPES",
    "GARAGE_CLASS_MUSCLE", "GARAGE_CLASS_SPORTS_CLASSICS", "GARAGE_CLASS_SPORTS", "GARAGE_CLASS_SUPER",
    "GARAGE_CLASS_MOTORCYCLES", "GARAGE_CLASS_OFF_ROAD", "GARAGE_CLASS_INDUSTRIAL", "GARAGE_CLASS_UTILITY",
    "GARAGE_CLASS_VANS", "GARAGE_CLASS_CYCLES", "GARAGE_CLASS_BOATS", "GARAGE_CLASS_HELICOPTERS",
    "GARAGE_CLASS_PLANES", "GARAGE_CLASS_SERVICE", "GARAGE_CLASS_EMERGENCY", "GARAGE_CLASS_MILITARY",
    "GARAGE_CLASS_COMMERCIAL", "GARAGE_CLASS_TRAINS", "GARAGE_CLASS_OPEN_WHEEL",
}

for _, name in ipairs(CALLBACKS) do
    RegisterNuiCallback(name, function(data, cb)
        cb(lib.callback.await("tgiann-phone:" .. name, false, data) or { ok = false })
    end)
end

---@return PhoneGarageConfig
function Garage.config()
    return config.garage or {}
end

---@param x number
---@param y number
---@param z number
---@return boolean
local function isHidden(x, y, z)
    if not IsSphereVisible(x, y, z + 1.0, 2.5) then return true end
    local cam = GetFinalRenderedCamCoord()
    local handle = StartExpensiveSynchronousShapeTestLosProbe(cam.x, cam.y, cam.z, x, y, z + 1.0, 17, cache.ped, 7)
    local _, hit = GetShapeTestResult(handle)
    return hit == 1
end

---@param pos vector3
---@param heading number
---@return { x: number, y: number, z: number, h: number }
local function toPoint(pos, heading)
    return { x = pos.x, y = pos.y, z = pos.z, h = heading }
end

---Curb spot of a road node, like GTA Online's delivered vehicles: on the traffic side of the road, pulled in from the
---curb by half a car width, facing the traffic direction. nil when the road has no usable side.
---`pos`: road node.
---`heading`: traffic direction of the node.
---@param pos vector3
---@param heading number
---@return vector3?
local function curbside(pos, heading)
    local found, side = GetRoadBoundaryUsingHeading(pos.x, pos.y, pos.z, heading)
    if not found or not side or #(side - pos) < 0.5 then
        found, side = GetPointOnRoadSide(pos.x, pos.y, pos.z, -1)
    end
    if not found or not side then return nil end
    local toRoad = pos - side
    local width = #toRoad
    if width < 0.5 or width > MAX_CURB_DISTANCE then return nil end
    local spot = side + toRoad / width * math.min(CURB_INSET, width * 0.5)
    local hasGround, groundZ = GetGroundZFor_3dCoord(spot.x, spot.y, spot.z + 2.0, false)
    return vector3(spot.x, spot.y, hasGround and groundZ or spot.z)
end

---@param minDist number
---@param maxDist number
---@return { x: number, y: number, z: number, h: number }?
function Garage.findSpawnPoint(minDist, maxDist)
    local origin = GetEntityCoords(cache.ped)
    local offset = math.random() * math.pi * 2
    ---@type { x: number, y: number, z: number, h: number }?, { x: number, y: number, z: number, h: number }?
    local fallback, roadFallback
    for i = 0, SPAWN_SAMPLES - 1 do
        local angle = offset + i * (math.pi * 2 / SPAWN_SAMPLES)
        local dist = minDist + (maxDist - minDist) * ((i % 3) + 1) / 4
        local found, pos, heading = GetClosestVehicleNodeWithHeading(origin.x + math.cos(angle) * dist, origin.y + math.sin(angle) * dist, origin.z, 0, 3.0, 0)
        if found then
            local spot = curbside(pos, heading)
            local point = spot or pos
            local distance = #(point - origin)
            if distance >= minDist and distance <= maxDist and not IsAnyVehicleNearPoint(point.x, point.y, point.z, 3.0) then
                if spot then
                    if isHidden(spot.x, spot.y, spot.z) then return toPoint(spot, heading) end
                    fallback = fallback or toPoint(spot, heading)
                else
                    roadFallback = roadFallback or toPoint(pos, heading)
                end
            end
        end
    end
    if fallback then return fallback end
    if roadFallback then return roadFallback end
    local found, pos, heading = GetClosestVehicleNodeWithHeading(origin.x, origin.y, origin.z, 1, 3.0, 0)
    if found then return toPoint(curbside(pos, heading) or pos, heading) end
    return nil
end

---GTA vehicle class of a model (the server has no model data on every framework).
lib.callback.register("tgiann-phone:garageModelClass",
    ---@param hash any
    ---@return integer|false
    function(hash)
        hash = tonumber(hash)
        if not hash or not IsModelInCdimage(hash) or not IsModelAVehicle(hash) then return false end
        return GetVehicleClassFromName(hash)
    end)

lib.callback.register("tgiann-phone:garageSpawnPoint", function()
    local valet = Garage.config().valet or {}
    return Garage.findSpawnPoint(valet.spawnDistanceMin or 30.0, valet.spawnDistanceMax or 80.0) or false
end)

---@param text string?
---@return string?
local function labelOrKey(text)
    if not text or text == "" or text == "CARNOTFOUND" then return nil end
    local label = GetFilenameForAudioConversation(text)
    if label == "NULL" then return text end
    return label
end

---@param hash number
---@return { label: string?, brand: string?, class: string?, classId: number }?
function Garage.modelLabels(hash)
    if not IsModelInCdimage(hash) then return nil end
    local classId = GetVehicleClassFromName(hash)
    local classKey = CLASS_KEYS[classId]
    return {
        label = labelOrKey(GetDisplayNameFromVehicleModel(hash)),
        brand = labelOrKey(GetMakeNameFromVehicleModel(hash)),
        class = classKey and t(classKey) or nil,
        classId = classId,
    }
end

RegisterNuiCallback("garageLabels", function(data, cb)
    local hashes = type(data) == "table" and data.hashes
    ---@type table<string, { label: string?, brand: string?, class: string?, classId: number }?>
    local result = {}
    if type(hashes) == "table" then
        ---@type any[]
        local list = hashes
        for i = 1, math.min(#list, LABEL_LIMIT) do
            local raw = list[i]
            local hash = tonumber(raw) and math.tointeger(tonumber(raw))
            if hash then
                result[type(raw) == "string" and raw or tostring(hash)] = Garage.modelLabels(hash)
            end
        end
    end
    cb(result)
end)
