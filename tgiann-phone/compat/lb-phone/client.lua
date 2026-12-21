-- lb-phone named API, client side.
-- Scripts written for lb-phone call exports["lb-phone"]:Name(...); fxmanifest `provide "lb-phone"`
-- routes those calls to tgiann-phone and the handlers below answer them.
-- Every export here only translates lb-phone arguments and results, the work is done by
-- tgiann-phone's own client exports (the modules in client/exports).
-- This file: shared helpers, lb-phone events and state bags, phone/settings exports.
-- Other files in this folder: flashlight, UI exports (notifications, apps, popups, contacts),
-- calls and callbacks, and safe stubs for features tgiann-phone does not have.

-- LbPhoneCompat comes from shared.lua (app id map, digits); the client state lives on it too (see LbCompatClientState)
LbPhoneClient = {

    lbSettingsJson = nil --[[@as string?]],
    open = false,
    onScreen = false,
    camera = false,
}

-- Names this phone already exports with its own arguments: only exports["lb-phone"] gets the lb-phone version
local OWN_EXPORTS = {
    AddContact = true, UpdateContact = true, RemoveContact = true, IsInCall = true, IsPhoneOnScreen = true, ReloadPhone = true,
    SendCompanyMessage = true, SendCompanyCoords = true, ToggleCompanyCalls = true, GetCompanyCallsStatus = true,
}

---Registers exports["tgiann-phone"]:<Name>, and exports["lb-phone"]:<Name> (and the camelCase spelling) with the layer on.
---@param name string
---@param fn function
function LbPhoneClient.export(name, fn)
    if not OWN_EXPORTS[name] then Export(name, fn) end
    if not LbPhoneCompat.active then return end
    local camelName = ("%s%s"):format(name:sub(1, 1):lower(), name:sub(2))
    ---@type string[]
    local names = camelName == name and { name } or { name, camelName }
    for _, exportName in ipairs(names) do
        AddEventHandler(("__cfx_export_lb-phone_%s"):format(exportName),
            ---@param setCB fun(fn: function)
            function(setCB)
                setCB(fn)
            end)
    end
end

---@type table<string, boolean>
local warned = {}

---Prints once per export (config.debug only) when a script uses something tgiann-phone does not have.
---@param name string
---@param reason? string
function LbPhoneClient.warn(name, reason)
    if not config.debug or warned[name] then return end
    warned[name] = true
    print(("^3[tgiann-phone] lb-phone export \"%s\" called by %s: %s^7"):format(name, GetInvokingResource() or "unknown", reason or "not supported by tgiann-phone, safe default returned"))
end

---Registers an export that only returns a safe value and warns once.
---@param name string
---@param fn function
function LbPhoneClient.stub(name, fn)
    LbPhoneClient.export(name,
        ---@param ... any
        ---@return ...
        function(...)
            LbPhoneClient.warn(name)
            return fn(...)
        end)
end

---Fires "tgiann-phone:<name>" and, with the layer on, "lb-phone:<lbName or name>".
---@param name string
---@param lbName? string
---@param ... any
function LbPhoneClient.event(name, lbName, ...)
    TriggerEvent(("tgiann-phone:%s"):format(name), ...)
    if LbPhoneCompat.active then TriggerEvent(("lb-phone:%s"):format(lbName or name), ...) end
end

---the value the server was last asked to set per key.
---@type table<string, any>
local sentStates = {}

---Replicated player state bag value lb-phone keeps on the player's own bag, set by the server (compat/lb-phone/server.lua), only with the layer on. Never writes nil.
---@param key "phoneOpen"|"instapicIsLive"|"phoneLandscape"|"lbPhoneVariation"
---@param value any
function LbPhoneClient.setState(key, value)
    if not LbPhoneCompat.active then return end
    if value == nil then value = false end
    local current = sentStates[key]
    if current == nil then current = LocalPlayer.state[key] or false end
    if current == value then return end
    sentStates[key] = value
    TriggerServerEvent("tgiann-phone:lbCompat:setState", key, value)
end

local setState = LbPhoneClient.setState

-- AddCheck / RemoveCheck: client checks are "openPhone" and "playNativePhoneSound".
-- Handlers run in registration order; only an explicit false blocks.
---@type LbCompatCheck[]
local checks = {}
local checkSeq = 0

---Returns `allowed`.
---@param event string
---@param ... any
---@return boolean
function LbPhoneClient.runChecks(event, ...)
    for i = 1, #checks do
        local check = checks[i]
        if check.event == event and check.handler(...) == false then return false end
    end
    return true
end

LbPhoneClient.export("AddCheck",
    ---@param event any
    ---@param handler any
    ---@return integer?
    function(event, handler)
        if type(event) ~= "string" or not handler then return nil end
        checkSeq += 1
        checks[#checks + 1] = { id = checkSeq, event = event, handler = handler, resource = GetInvokingResource() or cache.resource }
        return checkSeq
    end)

LbPhoneClient.export("RemoveCheck",
    ---@param id any
    ---@return boolean
    function(id)
        for i = 1, #checks do
            if checks[i].id == id then
                table.remove(checks, i)
                return true
            end
        end
        return false
    end)

local baseCanOpenPhone = Editable.canOpenPhone

-- "openPhone" checks block opening on top of Editable.canOpenPhone
---@return boolean
function Editable.canOpenPhone()
    if not LbPhoneClient.runChecks("openPhone") then return false end
    return baseCanOpenPhone()
end

---Wallpaper id (or photo url) of the active lock screen's home screen.
---`s`: settings.
---@param s table
---@return string
local function activeLockWallpaper(s)
    ---@type table<string, any>[]
    local list = type(s.lockScreens) == "table" and s.lockScreens or {}
    local lock = list[1]
    for _, item in ipairs(list) do
        if item.id == s.lockScreenId then lock = item end
    end
    if not lock then return "" end
    local wall = lock.home and lock.home.mode == "own" and lock.home.id and lock.home or lock.wallpaper or {}
    return wall.id == "custom" and wall.custom or wall.id or ""
end

---`s`: settings.
---@param s table
---@return boolean
function LbPhoneClient.streamerMode(s)
    return type(s.streamerMode) == "table" and s.streamerMode.on == true
end

---tgiann-phone settings in the shape lb-phone scripts read (GetSettings, lb-phone:settingsUpdated).
---@return table
function LbPhoneClient.buildSettings()
    local s = PhoneExports.getPhoneSettings()
    local volumes = type(s.volumes) == "table" and s.volumes or {}
    return {
        airplaneMode = s.flightMode == true,
        streamerMode = LbPhoneClient.streamerMode(s),
        doNotDisturb = s.doNotDisturb == true,
        locale = s.language or config.lang,
        name = s.profileName or "",
        avatar = s.avatarUrl,
        email = Phone.email,
        display = {
            brightness = s.brightness or 1.0,
            size = s.phoneScale or 0,
            theme = s.theme or "dark",
            automatic = false,
        },
        security = {
            pinCode = type(s.pin) == "string",
            faceId = type(s.tgiFaces) == "table" and #s.tgiFaces > 0,
        },
        wallpaper = { background = activeLockWallpaper(s) },
        time = { twelveHourClock = false },
        sound = {
            volume = volumes.ringtone or 1.0,
            ringtone = s.ringtoneId or "",
            texttone = "",
            silent = s.doNotDisturb == true,
        },
        weather = { celcius = true },
        storage = { used = 0, total = 0 },
        phone = { showCallerId = true },
        notifications = {},
        lockscreen = { color = "#ffffff", fontStyle = 1, layout = 1 },
        apps = {},
    }
end

local function publishSettings()
    local lbSettings = LbPhoneClient.buildSettings()
    local encoded = json.encode(lbSettings)
    if encoded == LbPhoneClient.lbSettingsJson then return end
    LbPhoneClient.lbSettingsJson = encoded
    LbPhoneClient.event("settingsUpdated", nil, lbSettings)
end

AddEventHandler("tgiann-phone:hook:phoneState", function(payload)
    if type(payload) ~= "table" or payload.status ~= "ready" or type(payload.settings) ~= "table" then return end
    publishSettings()
end)

AddEventHandler("tgiann-phone:hook:settingsUpdated", function(patch)
    if type(patch) ~= "table" then return end
    publishSettings()
end)

AddEventHandler("tgiann-phone:hook:visibility", function(isOpen, onScreen)
    if isOpen ~= LbPhoneClient.open then
        LbPhoneClient.open = isOpen
        setState("phoneOpen", isOpen)
        LbPhoneClient.event("phoneToggled", nil, isOpen)
    end
    if onScreen ~= LbPhoneClient.onScreen then
        LbPhoneClient.onScreen = onScreen
        LbPhoneClient.event("setOnScreen", nil, onScreen)
    end
end)

-- lb-phone hides the game HUD while the camera is up so it does not end up in photos
AddEventHandler("tgiann-phone:hook:cameraToggled", function(active)
    if active == LbPhoneClient.camera then return end
    LbPhoneClient.camera = active
    LbPhoneClient.event("toggleHud", nil, active)
end)

local STATE_KEYS = { "phoneOpen", "instapicIsLive", "phoneLandscape" }

local function resetStates()
    for _, key in ipairs(STATE_KEYS) do
        setState(key, false)
    end
end

resetStates()

OnPlayerLogout(resetStates)

AddEventHandler("onResourceStop", function(resource)
    if resource == cache.resource then
        resetStates()
        return
    end
    for i = #checks, 1, -1 do
        if checks[i].resource == resource then table.remove(checks, i) end
    end
end)

-- lb-phone apps add themselves again when they see "onResourceStart" for "lb-phone".
-- After tgiann-phone (re)starts, that event is raised once so already running apps come back on the phone.
if LbPhoneCompat.active then
    CreateThread(function()
        while not ClientState.uiLoaded do Wait(250) end
        Wait(1000)
        TriggerEvent("onResourceStart", "lb-phone")
    end)

    -- lb-phone's own item use sends this to toggle the phone
    RegisterNetEvent("phone:toggleOpen", function()
        PhoneExports.togglePhone()
    end)
end

---What lb-phone's client `GetConfig` gives.
---@class (exact) LbClientConfig
---@field Framework string
---@field EmailDomain string
---@field Item { Require: boolean, Unique: boolean, Names: string[] }
---@field KeyBinds { Open: { Bind: string } }
---@field TDrop { Enabled: boolean }

LbPhoneClient.export("GetConfig",
    ---@return LbClientConfig
    function()
        return {
            Framework = config.framework,
            EmailDomain = config.emailDomain,
            Item = {
                Require = config.usePhoneItem == true,
                Unique = config.usePhoneItem == true and config.usePhoneAsMetadata == true,
                Names = config.phoneItemNames,
            },
            KeyBinds = { Open = { Bind = config.openPhoneKey } },
            TDrop = { Enabled = config.tDrop.active == true },
        }
    end)

LbPhoneClient.export("FormatNumber", FormatPhoneNumber)
LbPhoneClient.export("HasPhoneItem", PhoneExports.hasPhone)

LbPhoneClient.export("GetEquippedPhoneNumber",
    ---@return string?
    function()
        return LocalPlayer.state.phoneNumber or PhoneExports.getPhoneNumber()
    end)

LbPhoneClient.export("ToggleOpen",
    ---@param open any
    function(open)
        PhoneExports.togglePhone(open)
    end)

LbPhoneClient.export("IsOpen", PhoneExports.isPhoneOpen)
LbPhoneClient.export("IsPhoneOnScreen", PhoneExports.isPhoneOnScreen)
LbPhoneClient.export("IsDisabled", PhoneExports.isPhoneDisabled)
LbPhoneClient.export("ToggleDisabled", PhoneExports.setPhoneDisabled)
LbPhoneClient.export("ReloadPhone", PhoneExports.reloadPhone)

-- tgiann-phone has one phone model: the variation is only stored on the state bag like lb-phone does
LbPhoneClient.export("SetPhoneVariation",
    ---@param variation any
    function(variation)
        LbPhoneClient.warn("SetPhoneVariation", "phone prop variations are not used by tgiann-phone, only the lbPhoneVariation state bag is set")
        setState("lbPhoneVariation", tonumber(variation))
    end)

LbPhoneClient.export("ToggleLandscape",
    ---@param landscape any
    function(landscape)
        LbPhoneClient.warn("ToggleLandscape", "the phone only turns sideways in the Camera app, only the phoneLandscape state bag is set")
        setState("phoneLandscape", landscape == true)
    end)

AddEventHandler("tgiann-phone:hook:landscape", function(landscape)
    setState("phoneLandscape", landscape == true)
end)

LbPhoneClient.export("IsCameraOpen", CameraExports.isPhoneCameraOpen)
LbPhoneClient.export("IsWalkingCamEnabled", CameraExports.isPhoneCameraOpen)
LbPhoneClient.export("IsSelfieCam", CameraExports.isPhoneSelfieCam)

LbPhoneClient.export("GetSettings", LbPhoneClient.buildSettings)
LbPhoneClient.export("GetAirplaneMode", PhoneExports.isFlightModeOn)

LbPhoneClient.export("GetStreamerMode",
    ---@return boolean
    function()
        return LbPhoneClient.streamerMode(PhoneExports.getPhoneSettings())
    end)

LbPhoneClient.export("IsInCall", CallExports.isInCall)
