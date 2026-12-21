OnLanguageChange(function(lang)
    UiUtility.changeUiLang({
        lang = GetLang(),
        currentLang = lang,
    })
end)

ClientState = {
    uiLoaded = false,
    -- an invoice paper / POS screen is open (client/billingItems.lua)
    paperOpen = false,
    posOpen = false,
}

---Every job line (its label names the number in calls and messages); pinned ones lead the contacts list.
---@return { number: string, label: string, pinned: boolean }[]
local function pinnedFixedLines()
    local list = {}
    for _, line in ipairs(config.calls.fixedLines) do
        list[#list + 1] = { number = line.number, label = line.label, pinned = line.showInContacts == true }
    end
    return list
end

---Job line whose messages this player answers in the Messages app's line tab, false when none (the server
---checks again on every request).
---@return { number: string, label: string }|false
local function lineInbox()
    local job = tgiLib.GetJobData()
    for _, line in ipairs(config.calls.fixedLines) do
        if line.messages and (not line.onDuty or job.onDuty) then
            for _, name in ipairs(line.jobs) do
                if name == job.name then return { number = line.number, label = line.label } end
            end
        end
    end
    return false
end

local function resendLines()
    if not ClientState.uiLoaded then return end
    UiUtility.sendNuiMessage("loadUiData", { fixedLines = pinnedFixedLines(), lineInbox = lineInbox() })
end

---Built-in apps turned off in the admin panel.
---@return string[]
local function unavailableApps()
    ---@type string[]
    local list = {}
    for _, id in ipairs(PhoneApps.BUILTIN) do
        if not PhoneApps.isEnabled(id) then
            list[#list + 1] = id
        end
    end
    return list
end

---@return table<string, PhoneAppUiConfig>
local function appConfig()
    ---@type table<string, PhoneAppUiConfig>
    local list = {}
    for _, id in ipairs(PhoneApps.BUILTIN) do
        local meta = PhoneApps.META[id] or {}
        list[id] = {
            enabled = PhoneApps.isEnabled(id),
            defaultInstalled = PhoneApps.isDefaultInstalled(id),
            core = PhoneApps.CORE[id] == true,
            system = PhoneApps.SYSTEM[id] == true,
            category = meta.category,
            ageRating = meta.ageRating,
            size = meta.size,
            developer = meta.developer,
            addedAt = meta.addedAt,
        }
    end
    return list
end

local CALL_SOUND_DEFAULTS = {
    ringback = { file = "ringback.ogg", volume = 0.6 },
    connect = { file = "call_connect.ogg", volume = 0.5 },
    ended = { file = "call_end.ogg", volume = 0.5 },
    busy = { file = "busy.ogg", volume = 0.6 },
    operatorBusy = { file = "operator_busy.ogg", volume = 0.7 },
    operatorUnavailable = { file = "operator_unavailable.ogg", volume = 0.7 },
    voicemailGreeting = { file = "operator_voicemail.ogg", volume = 0.7 },
    voicemailBeep = { file = "voicemail_beep.ogg", volume = 0.6 },
}

---config.calls.sounds with bad file names or volumes replaced by the defaults.
---@return PhoneCallSoundsUi
local function callSounds()
    local sounds = config.calls.sounds or {}
    local ring = sounds.ringtone or {}
    ---@type PhoneCallSoundsUi
    local list = {
        ringtone = { active = ring.active ~= false, volume = tonumber(ring.volume) or 1.0 },
    }
    for key, default in pairs(CALL_SOUND_DEFAULTS) do
        ---@type { file?: any, volume?: any, active?: boolean }
        local entry = (sounds --[[@as table<string, any>]])[key] or {}
        local file = type(entry.file) == "string" and entry.file:match("^[%w_%-]+%.ogg$") and entry.file or default.file
        list[key] = {
            active = entry.active ~= false,
            file = file:sub(1, -5),
            volume = tonumber(entry.volume) or default.volume,
        }
    end
    return list
end

---Ringtones / message tones with their names in the server language (the panel keeps one name per language)
---@param list { id: string, label: table|string }[]
---@return { id: string, label: string }[]
local function toneList(list)
    local out = {}
    for i, tone in ipairs(list) do out[i] = { id = tone.id, label = AdminPanel.Text(tone.label) } end
    return out
end

local function loadUiData()
    if ClientState.uiLoaded then return end
    ClientState.uiLoaded = true
    ---@type string[]
    local languages = {}
    for key, _ in pairs(config.langs) do
        languages[#languages + 1] = key
    end
    ---@type UiLoadData
    local uiData = {
        moneyLocale = config.locale and config.locale.moneyLocale or "en-US",
        moneyCurrency = config.locale and config.locale.moneyCurrency or "USD",
        moneyDecimals = config.locale and config.locale.moneyDecimals or 2,
        lang = GetLang(),
        currentLang = config.lang,
        languages = languages,
        emailDomain = config.emailDomain,
        ringtones = toneList(config.ringtones),
        version = GetResourceMetadata(cache.resource, "version", 0),
        simOperator = config.simOperator,
        simEnabled = config.simCard.active,
        textTones = toneList(config.textTones),
        avatarUrlBlacklist = config.avatarUrlBlacklist,
        fixedLines = pinnedFixedLines(),
        lineInbox = lineInbox(),
        voiceMaxSeconds = config.voiceRecorder.maxSeconds,
        itemImageUrl = ("https://cfx-nui-%s/"):format((tgiLib.GetItemImageLocation())), -- tgiann-lib config.itemImages
        devPanel = config.devPanel == true,
        unavailableApps = unavailableApps(),
        appConfig = appConfig(),
        callSounds = callSounds(),
        videoCalls = {
            active = config.videoCalls.active,
            maxParticipants = config.videoCalls.maxParticipants,
            effects = config.videoCalls.effects,
            quality = config.videoCalls.quality,
        },
        showPhoneNearby = { active = config.showPhoneNearby.active, debug = config.debug == true },
        locationSharing = config.locationSharing ~= false,
        numberMinLength = config.numberMinLength,
    }
    UiUtility.sendNuiMessage("loadUiData", uiData)
    CustomApps.sync()
    -- A character already in the game (resource restart): its phone loads now, otherwise on OnPlayerLoaded (the server
    -- answers nothing before a character is loaded). Every player starts at once on a restart: spread over 20 seconds
    SetTimeout(math.random(0, 20000), function() Phone:preload() end)
end

-- Panel settings the UI got in loadUiData: an edit sends only the changed ones again (the UI keeps the rest)
local UI_SECTIONS = {
    ---@param out UiLoadData
    simOperator = function(out) out.simOperator = config.simOperator end,
    ---@param out UiLoadData
    ringtones = function(out) out.ringtones = toneList(config.ringtones) end,
    ---@param out UiLoadData
    textTones = function(out) out.textTones = toneList(config.textTones) end,
    ---@param out UiLoadData
    avatarUrlBlacklist = function(out) out.avatarUrlBlacklist = config.avatarUrlBlacklist end,
    ---@param out UiLoadData
    locationSharing = function(out) out.locationSharing = config.locationSharing ~= false end,
    ---@param out UiLoadData
    numberMinLength = function(out) out.numberMinLength = config.numberMinLength end,
    ---@param out UiLoadData
    showPhoneNearby = function(out) out.showPhoneNearby = { active = config.showPhoneNearby.active, debug = config.debug == true } end,
}

---`section`: nil = every one.
---@param section? string
local function resendUiSettings(section)
    if not ClientState.uiLoaded then return end
    local out = {}
    for name, put in pairs(UI_SECTIONS) do
        if not section or section == name then put(out) end
    end
    if next(out) then UiUtility.sendNuiMessage("loadUiData", out) end
end

---Apps tab: the app lists the UI hides and the App Market shows.
local function resendApps()
    if not ClientState.uiLoaded then return end
    UiUtility.sendNuiMessage("loadUiData", { unavailableApps = unavailableApps(), appConfig = appConfig() })
end

-- the UI may have loaded before the panel data was read
AdminPanel.OnReady(function()
    resendUiSettings()
    resendApps()
    resendLines()
end)
AdminPanel.OnChange("phone", nil,
    ---@param _ any
    ---@param patch? AdminPanelPatch
    function(_, patch) resendUiSettings(patch and patch.section) end)
AdminPanel.OnChange("apps", nil, resendApps)
AdminPanel.OnChange("fixedLines", nil, resendLines)
AdminPanel.OnChange("calls", nil, function()
    if not ClientState.uiLoaded then return end
    UiUtility.sendNuiMessage("loadUiData", {
        callSounds = callSounds(),
        videoCalls = {
            active = config.videoCalls.active,
            maxParticipants = config.videoCalls.maxParticipants,
            effects = config.videoCalls.effects,
            quality = config.videoCalls.quality,
        },
    })
end)
OnJobUpdate(resendLines)
AdminPanel.OnChange("appSettings", nil, function()
    if not ClientState.uiLoaded then return end
    UiUtility.sendNuiMessage("loadUiData", { voiceMaxSeconds = config.voiceRecorder.maxSeconds })
end)

OnPhoneKeybinds(function()
    SetPhoneKeybind("tgiann_phone_toggle", config.openPhoneKey, ShippedPhoneKey("openPhoneKey"), {
        description = t("KEYBIND_OPEN_PHONE"),
        onPressed = function()
            if Phone.isOpen then
                Phone:close()
            else
                Phone:open()
            end
        end,
    })
    SetPhoneKeybind("tgiann_phone_fold", config.foldPhoneKey, ShippedPhoneKey("foldPhoneKey"), {
        description = t("KEYBIND_FOLD_PHONE"),
        onPressed = function()
            if Phone.isOpen then UiUtility.sendNuiMessage("toggleFold") end
        end,
    })
end)

RegisterNetEvent("tgiann-phone:openFromItem")
---`changed`: another phone item than the one on screen was used.
AddEventHandler("tgiann-phone:openFromItem",
    ---@param changed boolean
    function(changed)
        if Phone.isOpen then
            if changed then Phone:reload() end
            return
        end
        Phone:open()
    end)

RegisterNetEvent("tgiann-phone:deviceLocked")
AddEventHandler("tgiann-phone:deviceLocked", function(email, hasSim, lostMode)
    Phone:onDeviceLocked(email, hasSim == true, lostMode)
end)

RegisterNetEvent("tgiann-phone:forceClose")
AddEventHandler("tgiann-phone:forceClose", function()
    Phone:forceClose()
end)

OnPlayerLoaded(function()
    if not ClientState.uiLoaded then return end -- loadUiData preloads once the UI is up
    resendLines() -- the UI loaded before the character: its job line was "none" then
    CreateThread(function()
        -- a restart-path preload still in flight may have asked before the character existed
        while Phone.preloading do Wait(200) end
        Phone:preload(3)
    end)
end)

OnPlayerLogout(function()
    Phone:forceClose()
    Phone.phoneNumber = nil
    Phone.callOngoing = false
    if ClientState.uiLoaded then UiUtility.sendNuiMessage("loadUiData", { lineInbox = false }) end
    TriggerServerEvent("tgiann-phone:characterUnloaded")
end)

-- The inserted SIM lost service (replaced at the store) — the phone shows it as disabled
RegisterNetEvent("tgiann-phone:simState")
AddEventHandler("tgiann-phone:simState", function(sim)
    if type(sim) == "table" and sim.disabled then Phone.phoneNumber = nil end
    UiUtility.sendNuiMessage("simState", sim)
end)

-- an admin gave the account a new number (SIM cards off)
RegisterNetEvent("tgiann-phone:phoneNumber")
AddEventHandler("tgiann-phone:phoneNumber", function(number)
    if type(number) ~= "string" then return end
    Phone.phoneNumber = number
    UiUtility.sendNuiMessage("phoneNumber", number)
end)

-- someone this phone knows got a new number (admin, SIM cards off)
RegisterNetEvent("tgiann-phone:numberRenamed")
AddEventHandler("tgiann-phone:numberRenamed", function(old, new)
    if type(old) ~= "string" or type(new) ~= "string" then return end
    UiUtility.sendNuiMessage("numberRenamed", { old = old, new = new })
end)

RegisterNetEvent("tgiann-phone:clearUiStorage")
AddEventHandler("tgiann-phone:clearUiStorage", function()
    UiUtility.sendNuiMessage("clearUiStorage")
end)

RegisterNuiCallback("uiClosed", function(_, cb)
    Phone:onUiClosed()
    cb("ok")
end)

RegisterNuiCallback("uiLoaded", function(_, cb)
    loadUiData()
    cb("ok")
end)

RegisterNuiCallback("setupChangeLanguage", function(data, cb)
    if type(data) == "table" and type(data.lang) == "string" and config.langs[data.lang] then
        Editable.onSetupLanguageChanged(data.lang)
    end
    cb("ok")
end)

---@param result any
---@param fallbackError string
---@return PhoneActionResult
local function stateResult(result, fallbackError)
    if type(result) ~= "table" then return { ok = false, error = fallbackError } end
    if result.ok and type(result.state) == "table" then Phone:readSettings(result.state) end
    return result
end

RegisterNuiCallback("setupAccount", function(data, cb)
    cb(stateResult(lib.callback.await("tgiann-phone:setupAccount", false, data), "UI_SETUP_ACCOUNT_FAILED"))
end)

RegisterNuiCallback("setupComplete", function(data, cb)
    local result = stateResult(lib.callback.await("tgiann-phone:setupComplete", false, data), "UI_SETUP_ACCOUNT_FAILED")
    if result.ok then Editable.onSetupComplete(data) end
    cb(result)
end)

RegisterNuiCallback("deviceSignIn", function(data, cb)
    cb(stateResult(lib.callback.await("tgiann-phone:deviceSignIn", false, data), "UI_DEVICE_ACTION_FAILED"))
end)

RegisterNuiCallback("deviceErase", function(data, cb)
    cb(stateResult(lib.callback.await("tgiann-phone:deviceErase", false, data), "UI_DEVICE_ACTION_FAILED"))
end)

RegisterNuiCallback("deviceEjectSim", function(_, cb)
    cb(lib.callback.await("tgiann-phone:deviceEjectSim", false) or { ok = false, error = "UI_SIM_REMOVE_FAILED" })
end)

RegisterNuiCallback("updateHomeLayout", function(data, cb)
    lib.callback.await("tgiann-phone:updateHomeLayout", false, data)
    cb("ok")
end)

RegisterNuiCallback("tgiFaceEnroll", function(_, cb)
    cb(lib.callback.await("tgiann-phone:tgiFaceEnroll", false))
end)

RegisterNuiCallback("tgiFaceRemove", function(data, cb)
    cb(lib.callback.await("tgiann-phone:tgiFaceRemove", false, data))
end)

RegisterNuiCallback("resetPhone", function(data, cb)
    cb(lib.callback.await("tgiann-phone:resetPhone", false, data) or { ok = false })
end)

RegisterNuiCallback("updateSettings", function(data, cb)
    lib.callback.await("tgiann-phone:updateSettings", false, data)
    if type(data) == "table" then Phone:applySettings(data) end
    TriggerEvent("tgiann-phone:hook:settingsUpdated", data)
    if data.flightMode ~= nil then
        Editable.onFlightModeChanged(data.flightMode == true)
    end
    if data.doNotDisturb ~= nil then
        Phone.doNotDisturb = data.doNotDisturb == true
        Editable.onDoNotDisturbChanged(data.doNotDisturb == true)
    end
    cb("ok")
end)

---The phone turned sideways or back (landscape app, camera held sideways): the hand pose follows.
RegisterNuiCallback("phoneLandscape", function(data, cb)
    TriggerEvent("tgiann-phone:hook:landscape", type(data) == "table" and data.landscape == true)
    cb("ok")
end)

---The phone was unfolded or folded back: the prop in the hand follows.
RegisterNuiCallback("phoneFolded", function(data, cb)
    TriggerEvent("tgiann-phone:hook:fold", type(data) == "table" and data.unfolded == true)
    cb("ok")
end)

RegisterNuiCallback("appOpened", function(data, cb)
    Editable.onAppOpened(data.app)
    cb("ok")
end)

RegisterNuiCallback("simList", function(_, cb)
    cb(lib.callback.await("tgiann-phone:simList", false))
end)

RegisterNuiCallback("simInsert", function(data, cb)
    cb(lib.callback.await("tgiann-phone:simInsert", false, data))
end)

RegisterNuiCallback("simRemove", function(_, cb)
    cb(lib.callback.await("tgiann-phone:simRemove", false))
end)

RegisterNuiCallback("contactsList", function(_, cb)
    cb(lib.callback.await("tgiann-phone:contactsList", false))
end)

RegisterNuiCallback("contactSave", function(data, cb)
    DebugLog("[contactSave] NUI request:", json.encode(data))
    local result = lib.callback.await("tgiann-phone:contactSave", false, data)
    DebugLog("[contactSave] server result:", json.encode(result))
    cb(result)
end)

RegisterNuiCallback("contactDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:contactDelete", false, data))
end)
