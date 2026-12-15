-- lb-phone exports that drive the phone itself: partial visibility, home indicator, service bars, the camera,
-- components (gallery, camera, emoji, color, contact pickers) and the hand animations.
local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local LbPhoneCompat = __tlua['tgiann-phone/compat/lb-phone/shared'].LbPhoneCompat;

local PhoneAnimations = __tlua['tgiann-phone/client/animations'].PhoneAnimations;
local PhoneCamera = __tlua['tgiann-phone/client/camera'].PhoneCamera;

local PhoneLib, UiUtility = __tlua['tgiann-phone/client/utilty/ui'].PhoneLib, __tlua['tgiann-phone/client/utilty/ui'].UiUtility;
local LbPhoneClient = __tlua['tgiann-phone/compat/lb-phone/client'].LbPhoneClient;
local CameraExports = __tlua['tgiann-phone/client/exports/camera'].CameraExports;
local PhoneExports = __tlua['tgiann-phone/client/exports/phone'].PhoneExports;

local export = LbPhoneClient.export

export("SetPhonePartiallyVisible", function(amount)
    amount = tonumber(amount) or 25
    CreateThread(function()
        if amount <= 0 then
            Phone:endPeek()
            return
        end
        Phone:peek(nil, "call")
    end)
end)

export("ToggleHomeIndicator", function(show)
    UiUtility.sendNuiMessageAsync("lbHomeIndicator", show ~= false)
end)

export("SetServiceBars", function(bars)
    bars = tonumber(bars)
    UiUtility.sendNuiMessageAsync("lbServiceBars", bars and math.floor(bars) or false)
end)

-- Camera

local function setSelfie(selfie)
    if PhoneCamera.active and PhoneCamera.front ~= selfie then PhoneLib:CameraFlip() end
end

export("ToggleSelfieCam", function(selfieMode)
    setSelfie(selfieMode == true)
end)

export("EnableWalkableCam", function(selfieMode)
    CameraExports.openPhoneCamera()
    if selfieMode == nil then return end
    CreateThread(function()
        local started = pcall(lib.waitFor, function() return PhoneCamera.active or nil end, nil, 5000)
        if started then setSelfie(selfieMode == true) end
    end)
end)

-- The camera tripod: the view stays where it is while the player moves away
export("ToggleCameraFrozen", function()
    if PhoneCamera.active then PhoneLib:CameraTripod() end
end)

-- Components: the phone UI answers through the same endpoints custom app pages use (fetchPhone)

local fetchSeq = 0
local fetchPending = {}

---@return any result nil when the player closed the picker or the phone
local function fetchPhone(event, data)
    fetchSeq += 1
    local id = fetchSeq
    local p = promise.new()
    fetchPending[id] = p
    UiUtility.sendNuiMessage("lbFetchPhone", { id = id, event = event, data = data })
    return Citizen.Await(p)
end

RegisterNuiCallback("lbFetchPhoneResult", function(data, cb)
    cb("ok")
    if type(data) ~= "table" then return end
    local id = tonumber(data.id)
    if not id then return end
    local p = fetchPending[id]
    if not p then return end
    fetchPending[id] = nil
    p:resolve(data.result)
end)

-- A picker left on screen can not answer once the phone is away
AddEventHandler("tgiann-phone:hook:visibility", function(isOpen)
    if isOpen then return end
    for id, p in pairs(fetchPending) do
        fetchPending[id] = nil
        p:resolve(nil)
    end
end)

---@return boolean opened the phone was closed and this opened it
local function ensureOpen()
    if Phone.isOpen then return false end
    Phone:open()
    return Phone.isOpen
end

export("ShowComponent", function(options, cb)
    if type(options) ~= "table" or type(options.component) ~= "string" then return end
    CreateThread(function()
        ensureOpen()
        if not Phone.isOpen then return end
        local result = fetchPhone("ShowComponent", options)
        if result ~= nil and cb then cb(result) end
    end)
end)

---@return string? url
local function takeWithCamera(data)
    local opened = ensureOpen()
    if not Phone.isOpen then return nil end
    local request = { component = "camera" }
    local given = type(data) == "table" and data or {}
    for key, value in pairs(given) do
        if key ~= "component" then request[key] = value end
    end
    local url = fetchPhone("ShowComponent", request)
    if opened and Phone.isOpen then PhoneExports.closePhone() end
    return type(url) == "string" and url or nil
end

export("SetCameraComponent", function(data, cb)
    if not cb then return takeWithCamera(data) end
    CreateThread(function()
        local url = takeWithCamera(data)
        if url then cb(url) end
    end)
end)

export("SetContactModal", function(phoneNumber)
    local number = LbPhoneCompat.digits(phoneNumber)
    if not number then return end
    CreateThread(function()
        ensureOpen()
        if Phone.isOpen then fetchPhone("SetContactModal", number) end
    end)
end)

-- Animations: lb-phone presets ({ default, call, camera } x { onFoot, inVehicle } x { open, base, close })
-- become this phone's poses; the vehicle set is used for every seat

---@param group any lb-phone PhoneAnimations
---@param keep PhoneAnimPoseConfig current pose, its text transitions stay
local function toPose(group, keep)
    if type(group) ~= "table" or type(group.onFoot) ~= "table" or type(group.onFoot.base) ~= "table" then return nil end
    local onFoot = group.onFoot
    local vehicle = type(group.inVehicle) == "table" and type(group.inVehicle.base) == "table" and group.inVehicle or onFoot
    local footDict, vehicleDict = onFoot.base.dict, vehicle.base.dict
    if type(footDict) ~= "string" or type(onFoot.base.anim) ~= "string" then return nil end
    return {
        dict = {
            onFoot = footDict,
            driver = vehicleDict,
            driverFirstPerson = vehicleDict,
            passenger = vehicleDict,
        },
        enter = type(onFoot.open) == "table" and onFoot.open.anim or false,
        base = onFoot.base.anim,
        exit = type(onFoot.close) == "table" and onFoot.close.anim or false,
        fromText = keep and keep.fromText or false,
        toText = keep and keep.toText or false,
    }
end

export("SetAnimations", function(animations)
    if type(animations) ~= "table" or not PhoneAnimations or not PhoneAnimations.setPoses then return end
    local poses = {}
    poses.text = toPose(animations.default, config.animations.text)
    poses.call = toPose(animations.call, config.animations.call)
    poses.photo = toPose(animations.camera, config.animations.photo)
    poses.selfie = toPose(animations.camera, config.animations.selfie)
    PhoneAnimations.setPoses(poses)
end)

export("ResetAnimations", function()
    if PhoneAnimations and PhoneAnimations.resetPoses then PhoneAnimations.resetPoses() end
end)
-- built from client_phone.tlua by cfx-lua-ls
