---Shared helpers of the Garage (garage) server files.
GarageUtil = {}

local APP = "garage"

---@param source number
---@return PhoneSession?
function GarageUtil.session(source)
    if not PhoneApps.isEnabled(APP) then return nil end
    return Sessions.getReady(source)
end

---@param plate any
---@return string? plate trimmed upper case, nil when empty
function GarageUtil.plate(plate)
    if type(plate) ~= "string" and type(plate) ~= "number" then return nil end
    local value = tgiCore.trim(tostring(plate)):upper()
    if value == "" or #value > 15 then return nil end
    return value
end

---@param value any
---@param min number
---@param max number
---@return number
function GarageUtil.clamp(value, min, max)
    value = tonumber(value) or min
    if value ~= value then return min end
    if value < min then return min end
    if value > max then return max end
    return value
end

---0-1000 game health to a 0-100 percent.
---@param value any
---@param fallback number
---@return number
function GarageUtil.health(value, fallback)
    local number = tonumber(value)
    if not number then return fallback end
    return math.floor(GarageUtil.clamp(number / 10, 0, 100) + 0.5)
end

---@param hash any
---@return number? signed 32 bit model hash
function GarageUtil.hash(hash)
    local number = tonumber(hash)
    if not number then return nil end
    number = math.floor(number) & 0xFFFFFFFF
    if number >= 0x80000000 then number = number - 0x100000000 end
    return number
end

---Whether a started resource registered the export, checked through the export event itself
---(reading exports[res].name throws when it is missing).
---@param resource string
---@param name string
---@return boolean
function GarageUtil.hasExport(resource, name)
    if GetResourceState(resource) ~= "started" then return false end
    local found = false
    TriggerEvent(("__cfx_export_%s_%s"):format(resource, name), function() found = true end)
    return found
end

---@param resource string
---@return boolean
function GarageUtil.started(resource)
    return GetResourceState(resource) == "started"
end

---Every vehicle entity in the world by normalised plate (OneSync).
---@return table<string, number>
function GarageUtil.liveVehicles()
    local map = {}
    local list = GetAllVehicles()
    for i = 1, #list do
        local entity = list[i]
        if DoesEntityExist(entity) then
            local plate = GarageUtil.plate(GetVehicleNumberPlateText(entity))
            if plate and not map[plate] then map[plate] = entity end
        end
    end
    return map
end

---@param plate string normalised plate
---@return number? entity
function GarageUtil.findLive(plate)
    local list = GetAllVehicles()
    for i = 1, #list do
        local entity = list[i]
        if DoesEntityExist(entity) and GarageUtil.plate(GetVehicleNumberPlateText(entity)) == plate then
            return entity
        end
    end
    return nil
end

local columnCache = {}

---Columns of a database table (cached for the resource lifetime).
---@param tableName string
---@return table<string, boolean>
function GarageUtil.columns(tableName)
    if columnCache[tableName] then return columnCache[tableName] end
    local rows = MySQL.query.await(
        "SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
        { tableName }
    ) or {}
    local set = {}
    for i = 1, #rows do set[rows[i].name] = true end
    columnCache[tableName] = set
    return set
end

---@param tableName string
---@return boolean
function GarageUtil.tableExists(tableName)
    return next(GarageUtil.columns(tableName)) ~= nil
end

---@param value any
---@return table?
function GarageUtil.decode(value)
    if type(value) == "table" then return value end
    if type(value) ~= "string" or value == "" then return nil end
    local decoded = json.decode(value)
    return type(decoded) == "table" and decoded or nil
end

---@param coords any vector or table with x/y
---@return { x: number, y: number, z?: number }?
function GarageUtil.point(coords)
    if coords == nil then return nil end
    local x, y = tonumber(coords.x), tonumber(coords.y)
    if not x or not y then return nil end
    return { x = x, y = y, z = tonumber(coords.z) }
end

---Player coords on the server.
---@param source number
---@return vector3?
function GarageUtil.playerCoords(source)
    local ped = GetPlayerPed(source)
    if not ped or ped == 0 then return nil end
    return GetEntityCoords(ped)
end

---Name a notification uses for a vehicle.
---@param vehicle PhoneVehicle
---@return string
function GarageUtil.displayName(vehicle)
    if vehicle.nickname and vehicle.nickname ~= "" then return vehicle.nickname end
    if vehicle.label and vehicle.label ~= "" then return ("%s (%s)"):format(vehicle.label, vehicle.plate) end
    return vehicle.plate
end

---Phone notification to a character: the live phone when online, else the phone number they hold.
---@param citizenid string
---@param data PhoneNotificationData
function GarageUtil.notifyCitizen(citizenid, data)
    local source = PhoneExports.sourceOfIdentifier(citizenid)
    if source then
        AddPhoneNotification(source, data)
        return
    end
    local number = MySQL.scalar.await("SELECT number FROM tgiann_phone_numbers WHERE holder_citizenid = ? LIMIT 1", { citizenid })
    if number then AddPhoneNotificationToNumber(number, data) end
end
