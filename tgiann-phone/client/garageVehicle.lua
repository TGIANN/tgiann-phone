---Garage: valet vehicle setup (props, fuel, keys) and remote effects on the entity owner.

local ENTITY_TIMEOUT = 10000
local CONTROL_TIMEOUT = 5000
local FLASH_STEP = 250

local KEY_ORDER = { "tgiann-hotwire", "qbx_vehiclekeys", "qb-vehiclekeys", "wasabi_carlock" }

local KEY_SYSTEMS = {
    ["tgiann-hotwire"] =
        ---@param vehicle integer
        function(vehicle)
            exports["tgiann-hotwire"]:CheckKeyInIgnitionWhenSpawn(vehicle)
        end,
    ["qbx_vehiclekeys"] =
        ---@param _ integer
        ---@param netId integer
        function(_, _, netId)
            TriggerServerEvent("tgiann-phone:garageGiveKeys", netId)
        end,
    ["qb-vehiclekeys"] =
        ---@param _ integer
        ---@param plate string
        function(_, plate)
            TriggerEvent("vehiclekeys:client:SetOwner", plate)
        end,
    ["wasabi_carlock"] =
        ---@param _ integer
        ---@param plate string
        function(_, plate)
            exports["wasabi_carlock"]:GiveKey(plate)
        end,
}

GarageKeySystem = {}

---@param setting? string
---@return string?
function GarageKeySystem.resolveKeySystem(setting)
    setting = setting or "auto"
    if setting == "none" then return nil end
    if setting ~= "auto" then
        if KEY_SYSTEMS[setting] and IsResourceStarted(setting) then return setting end
        return nil
    end
    for i = 1, #KEY_ORDER do
        if IsResourceStarted(KEY_ORDER[i]) then return KEY_ORDER[i] end
    end
    return nil
end

---@param vehicle number
---@param netId number
local function giveKeys(vehicle, netId)
    local system = GarageKeySystem.resolveKeySystem(Garage.config().keys)
    if not system then return end
    local plate = tgiLib.trim(GetVehicleNumberPlateText(vehicle))
    KEY_SYSTEMS[system](vehicle, plate, netId)
end

---@param netId number
---@param timeout number
---@return number?
local function waitForNetEntity(netId, timeout)
    local deadline = GetGameTimer() + timeout
    while GetGameTimer() < deadline do
        if NetworkDoesEntityExistWithNetworkId(netId) then
            local entity = NetworkGetEntityFromNetworkId(netId)
            if entity ~= 0 and DoesEntityExist(entity) then return entity end
        end
        Wait(50)
    end
    return nil
end

---@param entity number
---@param timeout number
---@return boolean
local function requestControl(entity, timeout)
    local deadline = GetGameTimer() + timeout
    while not NetworkHasControlOfEntity(entity) do
        if GetGameTimer() >= deadline or not DoesEntityExist(entity) then return false end
        NetworkRequestControlOfEntity(entity)
        Wait(50)
    end
    return true
end

---@param netId number
---@param props? table
---@param fuel? number
local function applyVehicle(netId, props, fuel)
    local vehicle = waitForNetEntity(netId, ENTITY_TIMEOUT)
    if not vehicle or not requestControl(vehicle, CONTROL_TIMEOUT) then
        Notify("GARAGE_VEHICLE_SETUP_FAILED", "error")
        return
    end
    if type(props) == "table" then tgiLib.SetVehicleProperties(vehicle, props) end
    local level = tonumber(fuel) or (type(props) == "table" and tonumber(props.fuelLevel))
    if level then tgiLib.SetVehicleFuel(vehicle, level) end
    SetVehicleOnGroundProperly(vehicle)
    SetVehicleHasBeenOwnedByPlayer(vehicle, true)
    SetVehicleNeedsToBeHotwired(vehicle, false)
    giveKeys(vehicle, netId)
end

RegisterNetEvent("tgiann-phone:garageApplyVehicle")
AddEventHandler("tgiann-phone:garageApplyVehicle", function(netId, props, fuel)
    CreateThread(function()
        applyVehicle(netId, props, fuel)
    end)
end)

---@type table<number, boolean?>
local flashing = {}

---@param vehicle number
---@param blinks number
---@param hornMs number
local function flashVehicle(vehicle, blinks, hornMs)
    if flashing[vehicle] then return end
    flashing[vehicle] = true
    if hornMs > 0 then StartVehicleHorn(vehicle, hornMs, joaat("HELDDOWN"), false) end
    for _ = 1, blinks do
        SetVehicleLights(vehicle, 2)
        SetVehicleIndicatorLights(vehicle, 0, true)
        SetVehicleIndicatorLights(vehicle, 1, true)
        Wait(FLASH_STEP)
        SetVehicleLights(vehicle, 1)
        SetVehicleIndicatorLights(vehicle, 0, false)
        SetVehicleIndicatorLights(vehicle, 1, false)
        Wait(FLASH_STEP)
    end
    SetVehicleLights(vehicle, 0)
    flashing[vehicle] = nil
end

---Lock/unlock beep at the vehicle, like tgiann-hotwire's key fob.
---@param vehicle number
local function playLockSound(vehicle)
    local sound = ((Garage.config().remote or {}).lockSound) or {}
    if not sound.name or sound.name == "" then return end
    if IsResourceStarted("tgiann-sounds") then
        TriggerEvent("tgiann-sounds:play-sound", {
            entity = vehicle,
            soundFile = sound.name,
            checkDistance = true,
            maxDistance = sound.maxDistance or 10.0,
            soundMaxVolume = sound.volume or 0.1,
            sync = true,
        })
    else
        TriggerEvent("InteractSound_CL:PlayOnOne", sound.name, sound.volume or 0.1)
    end
end

---Key fob flash of tgiann-hotwire: headlights and the cabin light blink twice.
---@param vehicle number
local function fobFlash(vehicle)
    SetVehicleInteriorlight(vehicle, true)
    SetVehicleLights(vehicle, 2)
    Wait(200)
    SetVehicleInteriorlight(vehicle, false)
    SetVehicleLights(vehicle, 1)
    Wait(200)
    SetVehicleInteriorlight(vehicle, true)
    SetVehicleLights(vehicle, 2)
    Wait(200)
    SetVehicleInteriorlight(vehicle, false)
    SetVehicleLights(vehicle, 0)
end

---@param vehicle number
local function shutDoors(vehicle)
    for i = 0, GetNumberOfVehicleDoors(vehicle) - 1 do
        if GetIsDoorValid(vehicle, i) and GetVehicleDoorAngleRatio(vehicle, i) > 0.0 then
            SetVehicleDoorShut(vehicle, i, false)
        end
    end
end

---@param netId number
---@param action "lock"|"unlock"|"lights"|"engine"
---@param state? boolean
local function remoteFx(netId, action, state)
    local vehicle = waitForNetEntity(netId, CONTROL_TIMEOUT)
    if not vehicle or not requestControl(vehicle, CONTROL_TIMEOUT) then return end
    if action == "engine" then
        local on = state
        if type(on) ~= "boolean" then on = not GetIsVehicleEngineRunning(vehicle) end
        SetVehicleKeepEngineOnWhenAbandoned(vehicle, on)
        SetVehicleEngineOn(vehicle, on, true, true)
        flashVehicle(vehicle, 1, 0)
    elseif action == "lights" then
        flashVehicle(vehicle, 4, 600)
    elseif action == "lock" then
        shutDoors(vehicle)
        playLockSound(vehicle)
        fobFlash(vehicle)
    elseif action == "unlock" then
        playLockSound(vehicle)
        fobFlash(vehicle)
    end
end

RegisterNetEvent("tgiann-phone:garageRemoteFx")
AddEventHandler("tgiann-phone:garageRemoteFx", function(netId, action, state)
    CreateThread(function()
        remoteFx(netId, action, state)
    end)
end)
