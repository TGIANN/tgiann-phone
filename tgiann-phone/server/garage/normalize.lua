local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/garage/normalize'] = __tlua_m; ---Builds the PhoneVehicle shape every backend returns.
local GarageModels = __tlua['tgiann-phone/server/garage/models'].GarageModels;
local GarageUtil = __tlua['tgiann-phone/server/garage/util'].GarageUtil;

local GarageNormalize = {} __tlua_m.GarageNormalize = GarageNormalize;

local function rgb(value)
    if type(value) ~= "table" then return nil end
    local r = tonumber(value.r or value[1])
    local g = tonumber(value.g or value[2])
    local b = tonumber(value.b or value[3])
    if not r or not g or not b then return nil end
    return { math.floor(GarageUtil.clamp(r, 0, 255)), math.floor(GarageUtil.clamp(g, 0, 255)), math.floor(GarageUtil.clamp(b, 0, 255)) }
end

local function colorsOf(props)
    local primary = rgb(props.customPrimaryColor) or rgb(props.color1)
    return primary and { primary = primary } or nil
end

---@class GarageVehicleInput
---@field plate string normalised plate
---@field props table decoded vehicle properties
---@field state PhoneVehicleState
---@field spawnName? string spawn name column (qb/qbx)
---@field hash? number hash column
---@field fuel? number fuel column 0-100
---@field engine? number engine column 0-1000
---@field body? number body column 0-1000
---@field mileage? number
---@field job? string

function GarageNormalize.vehicle(input)
    local props = input.props or {}
    local hash, model, label, brand = GarageModels.resolve(input.hash or props.model, input.spawnName)
    local fuel = tonumber(input.fuel) or tonumber(props.fuelLevel)
    local job = type(input.job) == "string" and input.job ~= "" and input.job or nil
    local mileage = tonumber(input.mileage)
    return {
        plate = input.plate,
        model = model,
        hash = hash or 0,
        label = label,
        brand = brand,
        state = input.state,
        fuel = math.floor(GarageUtil.clamp(fuel or 100, 0, 100) + 0.5),
        engine = GarageUtil.health(input.engine or props.engineHealth, 100),
        body = GarageUtil.health(input.body or props.bodyHealth, 100),
        tank = props.tankHealth and GarageUtil.health(props.tankHealth, 100) or nil,
        mileage = mileage and math.floor(mileage * 10 + 0.5) / 10 or nil,
        job = job,
        favorite = false,
        colors = colorsOf(props),
    }
end

---Live stats of a vehicle that is out in the world.
function GarageNormalize.applyLive(vehicle, entity)
    vehicle.state = "out"
    vehicle.engine = GarageUtil.health(GetVehicleEngineHealth(entity), vehicle.engine)
    vehicle.body = GarageUtil.health(GetVehicleBodyHealth(entity), vehicle.body)
    vehicle.tank = GarageUtil.health(GetVehiclePetrolTankHealth(entity), vehicle.tank or 100)
    local fuel = tonumber(Entity(entity).state.fuel)
    if fuel then vehicle.fuel = math.floor(GarageUtil.clamp(fuel, 0, 100) + 0.5) end
end

---Props for spawning: DB columns win over stale prop values.
function GarageNormalize.spawnProps(entry)
    local props = {}
    local stored = entry.props or {}
    for key, value in pairs(stored) do props[key] = value end
    props.plate = entry.vehicle.plate
    props.model = props.model or entry.vehicle.hash
    props.fuelLevel = entry.vehicle.fuel
    props.engineHealth = entry.vehicle.engine * 10
    props.bodyHealth = entry.vehicle.body * 10
    return props
end
-- built from normalize.tlua by cfx-lua-ls
