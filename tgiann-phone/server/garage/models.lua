---Vehicle model hash -> spawn name, label and brand from the framework's vehicle list.

GarageModels = {}

---@class (exact) GarageModelInfo
---@field model string spawn name
---@field label? string
---@field brand? string
---@field type? string CreateVehicleServerSetter type when the framework knows it

---@class (exact) GarageModelIndex
---@field byHash table<number, GarageModelInfo>
---@field byName table<string, GarageModelInfo>

---Built on first use, dropped when the framework restarts (its vehicle list may change).
---@type GarageModelIndex?
local index = nil

---@param idx GarageModelIndex
---@param name any
---@param label any
---@param brand any
---@param hash any
---@param vehicleType any
local function add(idx, name, label, brand, hash, vehicleType)
    if type(name) ~= "string" or name == "" then return end
    local info = {
        model = name,
        label = type(label) == "string" and label ~= "" and label or nil,
        brand = type(brand) == "string" and brand ~= "" and brand or nil,
        type = type(vehicleType) == "string" and vehicleType ~= "" and vehicleType or nil,
    }
    idx.byName[name:lower()] = info
    local key = GarageUtil.hash(hash) or GarageUtil.hash(joaat(name))
    if key then idx.byHash[key] = info end
end

---@param idx GarageModelIndex
local function loadQbx(idx)
    if not HasExport("qbx_core", "GetVehiclesByName") then return end
    ---@type table<string, any>
    local vehicles = exports.qbx_core:GetVehiclesByName() or {}
    for name, data in pairs(vehicles) do
        add(idx, data.model or name, data.name, data.brand, data.hash, data.type)
    end
end

---@param idx GarageModelIndex
local function loadQb(idx)
    local qbName = config.frameworkConfig and config.frameworkConfig.qbScriptName or "qb-core"
    if not HasExport(qbName, "GetCoreObject") then return end
    ---@type any
    local core = exports[qbName]:GetCoreObject()
    ---@type table<string, any>
    local vehicles = core and core.Shared and core.Shared.Vehicles or {}
    for name, data in pairs(vehicles) do
        add(idx, data.model or name, data.name, data.brand, data.hash, data.type)
    end
end

---@param idx GarageModelIndex
local function loadEsx(idx)
    if not GarageUtil.tableExists("vehicles") then return end
    local rows = MySQL.query.await("SELECT `model`, `name` FROM `vehicles`") or {}
    for i = 1, #rows do
        add(idx, rows[i].model, rows[i].name, nil, nil)
    end
end

---@return GarageModelIndex
local function ensure()
    if index then return index end
    ---@type GarageModelIndex
    local built = { byHash = {}, byName = {} }
    index = built
    -- ai-core answers qbx_core's vehicle exports from its bridge
    if config.qbx or config.framework == "aicore" then
        loadQbx(built)
    elseif config.framework == "qb" then
        loadQb(built)
    else
        loadEsx(built)
    end
    return built
end

---`hash`: model hash from props or a hash column.
---`nameHint`: spawn name column when the framework stores it.
---Returns `hash`, `model`, `label`, `brand`.
---@param hash any
---@param nameHint? string
---@return number?, string, string?, string?
function GarageModels.resolve(hash, nameHint)
    local idx = ensure()
    local info
    if type(nameHint) == "string" and nameHint ~= "" then
        info = idx.byName[nameHint:lower()]
        hash = hash or joaat(nameHint)
    end
    local signed = GarageUtil.hash(hash)
    if not info and signed then info = idx.byHash[signed] end
    if info then return signed, info.model, info.label, info.brand end
    local model = type(nameHint) == "string" and nameHint or ""
    return signed, model, nil, nil
end

---Returns `vehicleType`.
---@param hash any
---@return string
function GarageModels.spawnType(hash)
    local info = ensure().byHash[GarageUtil.hash(hash) or 0]
    return info and info.type or "automobile"
end

local AIR = { heli = true, plane = true, blimp = true }
local WATER = { boat = true, submarine = true }

---Impound price group of a model: car, air or boat.
---@param hash any
---@return "car"|"air"|"boat"
function GarageModels.kind(hash)
    local spawnType = GarageModels.spawnType(hash)
    if AIR[spawnType] then return "air" end
    if WATER[spawnType] then return "boat" end
    return "car"
end

AddEventHandler("onResourceStart", function(resource)
    if resource == "qb-core" or resource == "qbx_core" or resource == "ai-core" or resource == (config.frameworkConfig and config.frameworkConfig.qbScriptName) then
        index = nil
    end
end)
