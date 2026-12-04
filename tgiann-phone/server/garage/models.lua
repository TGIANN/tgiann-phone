---Vehicle model hash -> spawn name, label and brand from the framework's vehicle list.
GarageModels = {}

---@class GarageModelInfo
---@field model string spawn name
---@field label? string
---@field brand? string
---@field type? string CreateVehicleServerSetter type when the framework knows it

---@type table<number, GarageModelInfo>
local byHash
---@type table<string, GarageModelInfo>
local byName

---@param name any
---@param label any
---@param brand any
---@param hash any
---@param vehicleType any
local function add(name, label, brand, hash, vehicleType)
    if type(name) ~= "string" or name == "" then return end
    local info = {
        model = name,
        label = type(label) == "string" and label ~= "" and label or nil,
        brand = type(brand) == "string" and brand ~= "" and brand or nil,
        type = type(vehicleType) == "string" and vehicleType ~= "" and vehicleType or nil,
    }
    byName[name:lower()] = info
    local key = GarageUtil.hash(hash) or GarageUtil.hash(joaat(name))
    if key then byHash[key] = info end
end

local function loadQbx()
    if not GarageUtil.hasExport("qbx_core", "GetVehiclesByName") then return end
    for name, data in pairs(exports.qbx_core:GetVehiclesByName() or {}) do
        add(data.model or name, data.name, data.brand, data.hash, data.type)
    end
end

local function loadQb()
    local qbName = config.frameworkConfig and config.frameworkConfig.qbScriptName or "qb-core"
    if not GarageUtil.hasExport(qbName, "GetCoreObject") then return end
    local core = exports[qbName]:GetCoreObject()
    for name, data in pairs(core and core.Shared and core.Shared.Vehicles or {}) do
        add(data.model or name, data.name, data.brand, data.hash, data.type)
    end
end

local function loadEsx()
    if not GarageUtil.tableExists("vehicles") then return end
    local rows = MySQL.query.await("SELECT `model`, `name` FROM `vehicles`") or {}
    for i = 1, #rows do
        add(rows[i].model, rows[i].name, nil, nil)
    end
end

local function ensure()
    if byHash then return end
    byHash, byName = {}, {}
    -- ai-core answers qbx_core's vehicle exports from its bridge
    if config.qbx or config.framework == "aicore" then
        loadQbx()
    elseif config.framework == "qb" then
        loadQb()
    else
        loadEsx()
    end
end

---@param hash any model hash from props or a hash column
---@param nameHint? string spawn name column when the framework stores it
---@return number? hash, string model, string? label, string? brand
function GarageModels.resolve(hash, nameHint)
    ensure()
    local info
    if type(nameHint) == "string" and nameHint ~= "" then
        info = byName[nameHint:lower()]
        hash = hash or joaat(nameHint)
    end
    local signed = GarageUtil.hash(hash)
    if not info and signed then info = byHash[signed] end
    if info then return signed, info.model, info.label, info.brand end
    local model = type(nameHint) == "string" and nameHint or ""
    return signed, model, nil, nil
end

---@param hash any
---@return string vehicleType
function GarageModels.spawnType(hash)
    ensure()
    local info = byHash[GarageUtil.hash(hash) or 0]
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
        ---@diagnostic disable-next-line: cast-local-type
        byHash, byName = nil, nil
    end
end)
