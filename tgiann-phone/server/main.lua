tgiLib.VersionCheck('tgiann-lib', '5.0.0')
tgiLib.VersionCheck('tgiann-phone-lib', '1.2.2')
tgiLib.VersionCheck('tgiann-phone-assets', '1.3.0')
tgiLib.VersionCheck('tgiann-media-lib', '1.6.0')
tgiLib.VersionCheckFromApi(cache.resource, '7698296')
tgiLib.LogChannels(config.logs)

local MIN_PASSWORD = 6
local MAX_PASSWORD = 40
local MIN_EMAIL_LOCAL = 3
local MAX_EMAIL_LOCAL = 30
local MAX_FAILED_ATTEMPTS = 5
local ATTEMPT_COOLDOWN_SECONDS = 60

local EMAIL_DOMAIN_PATTERN = config.emailDomain:lower():gsub("%p", "%%%0")

---Local part of a lowercased email on the configured domain, nil when the shape is wrong.
---Returns `email`, `localPart`.
---@param email any
---@return string?, string?
local function splitEmail(email)
    if type(email) ~= "string" or #email > 80 then return nil end
    email = email:lower()
    local localPart = email:match("^([%w%._%-]+)@" .. EMAIL_DOMAIN_PATTERN .. "$")
    if not localPart then return nil end
    return email, localPart
end

---New accounts: same rules as the setup wizard (3 to 30 of a-z 0-9 . _ -, no leading/trailing or double dot).
---Returns `email` (lowercased).
---@param email any
---@return string?
local function normalizeNewEmail(email)
    local normalized, localPart = splitEmail(email)
    if not normalized or not localPart then return nil end
    if #localPart < MIN_EMAIL_LOCAL or #localPart > MAX_EMAIL_LOCAL then return nil end
    if localPart:sub(1, 1) == "." or localPart:sub(-1) == "." or localPart:find("..", 1, true) then return nil end
    return normalized
end

---Logins only need the basic shape so accounts made under older rules still sign in.
---Returns `email` (lowercased).
---@param email any
---@return string?
local function normalizeLoginEmail(email)
    return (splitEmail(email))
end

---@param password any
---@return boolean
local function isValidPassword(password)
    return type(password) == "string" and #password >= MIN_PASSWORD and #password <= MAX_PASSWORD
end

---@type table<number, { count: number, blockedUntil: number }>
local failedAttempts = {}

---@param source number
---@return boolean
local function isThrottled(source)
    local entry = failedAttempts[source]
    return entry ~= nil and os.time() < entry.blockedUntil
end

---@param source number
local function registerFailure(source)
    local entry = failedAttempts[source] or { count = 0, blockedUntil = 0 }
    entry.count += 1
    if entry.count >= MAX_FAILED_ATTEMPTS then
        entry.count = 0
        entry.blockedUntil = os.time() + ATTEMPT_COOLDOWN_SECONDS
    end
    failedAttempts[source] = entry
end

---@param source number
local function clearFailures(source)
    failedAttempts[source] = nil
end

AddEventHandler("playerDropped", function()
    failedAttempts[source] = nil
end)

local VALID_MOTION = { full = true, reduced = true, off = true }
local VALID_GLASS = { auto = true, high = true, low = true, off = true }
local VALID_THEME = { dark = true, light = true }
local VALID_ICON_STYLE = { default = true, dark = true, clear = true, tinted = true }
local VALID_ICON_VARIANT = { light = true, dark = true }
local VALID_PHOTO_SHARING = { everyone = true, off = true }
local VALID_CONTACT_STORE = { sim = true, phone = true, account = true }
local VOLUME_KEYS = { "media", "ringtone", "notification", "alarm" }
local VALID_ACTION = { silent = true, camera = true, flashlight = true, voiceMemo = true, controls = true, openApp = true, none = true }
local VALID_ACTION_CAMERA = { photo = true, selfie = true, video = true, square = true }
local VALID_DND_CALLS = { everyone = true, favorites = true, nobody = true }
local VALID_ACTION_CONTROL = { flight = true, tDrop = true, darkMode = true, showNearby = true }

---@param value any
---@param min number
---@param max number
---@return number?
local function clampNumber(value, min, max)
    if type(value) ~= "number" then return nil end
    return math.min(max, math.max(min, value))
end

---`and x or nil` would turn false into nil, so false could never be saved.
---@param value any
---@return boolean?
local function boolOrNil(value)
    if type(value) ~= "boolean" then return nil end
    return value
end

local STREAMER_KEYS = { "on", "photos", "numbers", "notifications", "messages", "emails", "bank", "location" }

---Streamer mode: on / off and what it hides, booleans only.
---@param value any
---@return PhoneStreamerMode?
local function sanitizeStreamer(value)
    if type(value) ~= "table" then return nil end
    local out = {} --@as PhoneStreamerMode
    for _, key in ipairs(STREAMER_KEYS) do
        out[key] = value[key] == true
    end
    return out
end

local VALID_PETS = { ginger = true, snow = true, smoke = true, buddy = true, goldie = true, husky = true }

---Pulse pet: one of the pets (or none) and its name.
---@param value any
---@return PhonePulsePet?
local function sanitizePet(value)
    if type(value) ~= "table" then return nil end
    ---@type table<string, any>
    local pet = value
    local id = VALID_PETS[pet.id] and pet.id or ""
    local name = type(pet.name) == "string" and pet.name:gsub("[%c]", ""):sub(1, 16) or ""
    return { id = id, name = name }
end

---TGI Avatar avatar code ("avatar:1:" and dot separated parts) that the phones draw themselves.
---@param value string
---@return boolean
local function isTgiAvatarCode(value)
    return #value <= 120 and value:match("^avatar:1:[%w%.%-]+$") ~= nil
end

---Image URL check shared by avatars and billing pictures: http(s) only (or a TGI Avatar code), and pasted links are
---held against config.avatarUrlBlacklist. Links produced by the phone's own upload skip the blacklist.
---Returns `url` ("" clears, nil means refused).
---@param url any
---@return string?
function IsImageUrlAllowed(url)
    if type(url) ~= "string" then return nil end
    if url == "" then return "" end
    url = url:sub(1, 255)
    if isTgiAvatarCode(url) then return url end
    if not url:match("^https?://") then return nil end
    if IsPhoneUpload(url) then return url end
    local lower = url:lower()
    for _, blocked in ipairs(config.avatarUrlBlacklist) do
        if blocked ~= "" and lower:find(blocked:lower(), 1, true) then return nil end
    end
    return url
end

---@param volumes any
---@return table<string, number>?
local function sanitizeVolumes(volumes)
    if type(volumes) ~= "table" then return nil end
    ---@type table<string, number>
    local sanitized = {}
    for _, key in ipairs(VOLUME_KEYS) do
        sanitized[key] = clampNumber(volumes[key], 0.0, 1.0) or 1.0
    end
    return sanitized
end

---@param prefs any
---@return table<string, boolean>?
local function sanitizeNotifPrefs(prefs)
    if type(prefs) ~= "table" then return nil end
    ---@type table<any, any>
    local raw = prefs
    ---@type table<string, boolean>
    local sanitized = {}
    local count = 0
    for appId, enabled in pairs(raw) do
        if type(appId) == "string" and #appId <= 40 then
            sanitized[appId] = enabled == true
            count += 1
            if count >= 64 then break end
        end
    end
    return sanitized
end

---Per-app notification options: sound, badge and the muted notification types.
---@param options any
---@return table<string, { sound: boolean, badge: boolean, muted: string[] }>?
local function sanitizeNotifOptions(options)
    if type(options) ~= "table" then return nil end
    ---@type table<any, any>
    local raw = options
    ---@type table<string, { sound: boolean, badge: boolean, muted: string[] }>
    local sanitized = {}
    local count = 0
    for appId, value in pairs(raw) do
        if type(appId) == "string" and #appId <= 40 and type(value) == "table" then
            ---@type table<string, any>
            local option = value
            ---@type string[]
            local muted = {}
            if type(option.muted) == "table" then
                ---@type any[]
                local categories = option.muted
                for _, category in ipairs(categories) do
                    if type(category) == "string" and #category <= 24 then muted[#muted + 1] = category end
                    if #muted >= 16 then break end
                end
            end
            sanitized[appId] = { sound = option.sound ~= false, badge = option.badge ~= false, muted = muted }
            count += 1
            if count >= 64 then break end
        end
    end
    return sanitized
end

---@param list any
---@return string[]
local function sanitizeAppIdList(list)
    local sanitized = {}
    if type(list) ~= "table" then return sanitized end
    for i = 1, math.min(#list, 64) do
        if type(list[i]) == "string" and #list[i] <= 40 then
            sanitized[#sanitized + 1] = list[i]
        end
    end
    return sanitized
end

---@param list any
---@return string[]?
local function sanitizeCategoryList(list)
    if type(list) ~= "table" then return nil end
    ---@type any[]
    local raw = list
    ---@type string[]
    local sanitized = {}
    for i = 1, math.min(#raw, 20) do
        local category = raw[i]
        if type(category) == "string" and #category <= 24 and category:match("^[%w_]+$") then
            sanitized[#sanitized + 1] = category
        end
    end
    return sanitized
end

---`fallback`: action when the slot is missing or broken.
---@param value any
---@param fallback PhoneTgiKeySlot['action']
---@return PhoneTgiKeySlot
local function sanitizeActionSlot(value, fallback)
    if type(value) ~= "table" then value = {} end
    return {
        action = VALID_ACTION[value.action] and value.action or fallback,
        camera = VALID_ACTION_CAMERA[value.camera] and value.camera or "photo",
        control = VALID_ACTION_CONTROL[value.control] and value.control or "flight",
        app = (type(value.app) == "string" and #value.app <= 40) and value.app or nil,
    }
end

---Gesture defaults from config.tgiKeyDefaults (admin panel > Phone), each slot checked like a player's. Filled in
---place, so accounts that point at it see the panel's values.
TgiKeyDefaults = {} --@as PhoneTgiKey
local function buildTgiKeyDefaults()
    for _, gesture in ipairs({ "press", "double", "hold" }) do
        local slot = config.tgiKeyDefaults and config.tgiKeyDefaults[gesture]
        TgiKeyDefaults[gesture] = sanitizeActionSlot(slot, gesture == "hold" and "silent" or "none")
    end
end
buildTgiKeyDefaults()
AdminPanel.OnReady(buildTgiKeyDefaults)
AdminPanel.OnApplied("phone",
    ---@param patch AdminPanelPatch
    function(patch)
        if patch.section == "tgiKeyDefaults" then buildTgiKeyDefaults() end
    end)

---One action per gesture: single press, double press, hold.
---@param value any
---@return PhoneTgiKey?
local function sanitizeTgiKey(value)
    if type(value) ~= "table" then return nil end
    return {
        press = sanitizeActionSlot(value.press, TgiKeyDefaults.press.action),
        double = sanitizeActionSlot(value.double, TgiKeyDefaults.double.action),
        hold = sanitizeActionSlot(value.hold, TgiKeyDefaults.hold.action),
    }
end

local LOCK_FONTS = { inter = true, rounded = true, serif = true, condensed = true, mono = true, slab = true }
local LOCK_HOME_MODES = { same = true, color = true, gradient = true, own = true }
local MAX_LOCK_SCREENS = 8
local LOCK_WIDGET_SLOTS = 4

---@param value any
---@param max number
---@return string?
local function shortText(value, max)
    return type(value) == "string" and value ~= "" and #value <= max and value or nil
end

---A wallpaper photo: https link or a TGI Avatar code.
---@param value any
---@return string?
local function wallpaperPhoto(value)
    if type(value) ~= "string" or #value > 500 then return nil end
    if value:match("^https://[^%s]+$") or isTgiAvatarCode(value) then return value end
    return nil
end

---@param value any
---@param min number
---@param max number
---@param fallback number
---@return number
local function clampOr(value, min, max, fallback)
    local n = tonumber(value)
    if not n or n ~= n then return fallback end
    return math.min(max, math.max(min, n))
end

---@param value any
---@return string?
local function hexColor(value)
    return type(value) == "string" and value:match("^#%x%x%x%x%x%x$") and value or nil
end

---Lock screens from the NUI: wallpaper, paired home screen, clock style and widget ids, nothing else.
---@param value any
---@return table[]?
local function sanitizeLockScreens(value)
    if type(value) ~= "table" then return nil end
    ---@type any[]
    local raw = value
    local list = {}
    for i = 1, math.min(#raw, MAX_LOCK_SCREENS) do
        local item = raw[i]
        if type(item) == "table" then
            local wallpaper = type(item.wallpaper) == "table" and item.wallpaper or {}
            local home = type(item.home) == "table" and item.home or {}
            local clock = type(item.clock) == "table" and item.clock or {}
            local widgets = type(item.widgets) == "table" and item.widgets or {}
            ---@type string[]
            local slots = {}
            if type(widgets.slots) == "table" then
                for s = 1, math.min(#widgets.slots, LOCK_WIDGET_SLOTS) do
                    local slot = shortText(widgets.slots[s], 24)
                    if slot then slots[#slots + 1] = slot end
                end
            end
            list[#list + 1] = {
                id = shortText(item.id, 16) and item.id:match("^[%w]+$") and item.id or tostring(i),
                wallpaper = { id = shortText(wallpaper.id, 40) or "dunes", custom = wallpaperPhoto(wallpaper.custom) },
                home = {
                    mode = LOCK_HOME_MODES[home.mode] and home.mode or "same",
                    blur = home.blur == true,
                    color = hexColor(home.color) or "#5e5ce6",
                    id = shortText(home.id, 40),
                    custom = wallpaperPhoto(home.custom),
                },
                clock = {
                    font = LOCK_FONTS[clock.font] and clock.font or "inter",
                    weight = math.floor(clampOr(clock.weight, 100, 1000, 500)),
                    color = hexColor(clock.color) or "#ffffff",
                    color2 = hexColor(clock.color2),
                    glass = clock.glass == true,
                    glassOpacity = clampOr(clock.glassOpacity, 0.15, 0.85, 0.5),
                    size = clampOr(clock.size, 0.8, 1.6, 1),
                    layout = clock.layout == "center" and "center" or "stack",
                },
                widgets = { inline = shortText(widgets.inline, 24), slots = slots },
            }
        end
    end
    return #list > 0 and list or nil
end

---@param a any
---@param b any
---@return boolean
local function sameValue(a, b)
    if type(a) ~= "table" or type(b) ~= "table" then return a == b end
    ---@type table<any, any>, table<any, any>
    local ta, tb = a, b
    for k, v in pairs(ta) do if not sameValue(v, tb[k]) then return false end end
    for k in pairs(tb) do if ta[k] == nil then return false end end
    return true
end

---A display / TGI Key value the player did not change from the panel's default is stored as nil: they keep
---following the default when an admin changes it.
---@param value any
---@param default any
---@return any
local function unlessDefault(value, default)
    if value == nil or sameValue(value, default) then return nil end
    return value
end

-- settings stored only while they differ from the panel's default (unlessDefault)
local FOLLOWS_DEFAULT = { "motionLevel", "glassQuality", "tgiKey" }

---Whitelists the settings table coming from the NUI.
---@param data table<string, any>
---@return PhoneSettings
local function sanitizeSettings(data)
    return {
        pin = (type(data.pin) == "string" and data.pin:match("^%d%d%d%d$")) and data.pin or nil,
        language = config.langs[data.language] and data.language or nil,
        theme = VALID_THEME[data.theme] and data.theme or "dark",
        lockScreens = sanitizeLockScreens(data.lockScreens),
        lockScreenId = shortText(data.lockScreenId, 16),
        hideNotifContentOnLock = data.hideNotifContentOnLock == true,
        motionLevel = unlessDefault(VALID_MOTION[data.motionLevel] and data.motionLevel or nil, config.displayDefaults.motionLevel),
        glassQuality = unlessDefault(VALID_GLASS[data.glassQuality] and data.glassQuality or nil, config.displayDefaults.glassQuality),
        blurEffects = boolOrNil(data.blurEffects),
        showKeyHints = boolOrNil(data.showKeyHints),
        appOrder = type(data.appOrder) == "table" and sanitizeAppIdList(data.appOrder) or nil,
        brightness = clampNumber(data.brightness, 0.25, 1.0),
        phoneScale = clampNumber(data.phoneScale, 50, 95),
        phonePos = type(data.phonePos) == "table" and {
            right = clampNumber(data.phonePos.right, 0.0, 150.0) or 7.2,
            bottom = clampNumber(data.phonePos.bottom, 0.0, 90.0) or 6.2,
        } or nil,
        volumes = sanitizeVolumes(data.volumes),
        vibration = boolOrNil(data.vibration),
        appNotifPrefs = sanitizeNotifPrefs(data.appNotifPrefs),
        appNotifOptions = sanitizeNotifOptions(data.appNotifOptions),
        flightMode = boolOrNil(data.flightMode),
        doNotDisturb = boolOrNil(data.doNotDisturb),
        dndAllowCalls = VALID_DND_CALLS[data.dndAllowCalls] and data.dndAllowCalls or nil,
        dndRepeatedCalls = boolOrNil(data.dndRepeatedCalls),
        tDropEnabled = boolOrNil(data.tDropEnabled),
        ringtoneId = type(data.ringtoneId) == "string" and data.ringtoneId:sub(1, 40) or nil,
        iconStyle = VALID_ICON_STYLE[data.iconStyle] and data.iconStyle or nil,
        iconVariant = VALID_ICON_VARIANT[data.iconVariant] and data.iconVariant or nil,
        iconTint = (type(data.iconTint) == "string" and data.iconTint:match("^#%x%x%x%x%x%x$")) and data.iconTint:upper() or nil,
        showAppLabels = boolOrNil(data.showAppLabels),
        profileName = type(data.profileName) == "string" and data.profileName:sub(1, 40) or nil,
        avatarUrl = IsImageUrlAllowed(data.avatarUrl),
        tgiAvatar = type(data.tgiAvatar) == "string" and (data.tgiAvatar == "" or isTgiAvatarCode(data.tgiAvatar)) and data.tgiAvatar or nil,
        photoSharing = VALID_PHOTO_SHARING[data.photoSharing] and data.photoSharing or nil,
        contactStore = VALID_CONTACT_STORE[data.contactStore] and data.contactStore or nil,
        mapsShowPlaces = boolOrNil(data.mapsShowPlaces),
        mapsHiddenCategories = sanitizeCategoryList(data.mapsHiddenCategories),
        tgiKey = unlessDefault(sanitizeTgiKey(data.tgiKey), TgiKeyDefaults),
        volumeButtonsRinger = boolOrNil(data.volumeButtonsRinger),
        streamerMode = sanitizeStreamer(data.streamerMode),
        pulsePet = sanitizePet(data.pulsePet),
        frameColor = (type(data.frameColor) == "string" and data.frameColor:match("^#%x%x%x%x%x%x$")) and data.frameColor:upper() or nil,
    }
end

---`silent`: true = pocket peek, no "no phone" notification.
lib.callback.register("tgiann-phone:requestOpen",
    ---@param source number
    ---@param silent any
    ---@return PhoneStatePayload?
    function(source, silent)
        local session = Sessions.getOrCreate(source)
        if not session then return nil end

        local ok, err = session:ensureItem()
        if not ok then
            if silent ~= true and err then Notify(source, err, "error") end
            return nil
        end

        session:resolve()
        if session.status == "ready" then
            ContactPhotos.sync(session)
            PhoneMoney.claim(session)
        end
        if BillingPosResend then SetTimeout(600, function() BillingPosResend(source) end) end
        return session:buildUiPayload()
    end)

---@param session PhoneSession
---@param source number
---@param login boolean
---@param email string
---@param password string
---@return PhoneActionResult
local function setupAccount(session, source, login, email, password)
    if not session:checkItem() then return { ok = false, error = "UI_SETUP_ACCOUNT_FAILED" } end

    local account, err
    if login then
        account = Accounts.authenticate(email, password)
        if not account then
            registerFailure(source)
            return { ok = false, error = "UI_SETUP_WRONG_CREDENTIALS" }
        end
        clearFailures(source)
        account:bumpDevice()
    else
        account, err = Accounts.register(email, password)
        if not account then return { ok = false, error = err or "UI_SETUP_ACCOUNT_FAILED" } end
    end

    if not session:attachAccount(account) then return { ok = false, error = "UI_SETUP_ACCOUNT_FAILED" } end
    if login then Sessions.lockOutdatedDevices(account, source) end
    return { ok = true, state = session:buildUiPayload() }
end

lib.callback.register("tgiann-phone:setupAccount",
    ---@param source number
    ---@param data PhoneSetupAccountRequest
    function(source, data)
        local session = Sessions.get(source)
        if not session or session.status ~= "setup" or type(data) ~= "table" then
            return { ok = false, error = "UI_SETUP_ACCOUNT_FAILED" }
        end
        local login = data.mode == "login"
        local email = login and normalizeLoginEmail(data.email) or normalizeNewEmail(data.email)
        if not email then return { ok = false, error = "UI_SETUP_INVALID_EMAIL" } end
        if not isValidPassword(data.password) then return { ok = false, error = "UI_SETUP_INVALID_PASSWORD" } end
        if login and isThrottled(source) then return { ok = false, error = "UI_SETUP_TOO_MANY_ATTEMPTS" } end
        if not session:beginAction() then return { ok = false, error = "UI_SETUP_BUSY" } end

        local result = setupAccount(session, source, login, email, data.password)
        session:endAction()
        return result
    end)

---Password check of the locked phone's own account (Sign In Again / Erase Phone).
---Returns `session`, `failure`.
---@param source number
---@param data any
---@return PhoneSession?, PhoneActionResult?
local function verifyLockedDevice(source, data)
    local session = Sessions.get(source)
    if not session or session.status ~= "locked" or not session.account or type(data) ~= "table" then
        return nil, { ok = false, error = "UI_DEVICE_ACTION_FAILED" }
    end
    if isThrottled(source) then return nil, { ok = false, error = "UI_SETUP_TOO_MANY_ATTEMPTS" } end
    if type(data.password) ~= "string" or not session.account:verifyPassword(data.password) then
        registerFailure(source)
        return nil, { ok = false, error = "UI_DEVICE_WRONG_PASSWORD" }
    end
    clearFailures(source)
    if not session:beginAction() then return nil, { ok = false, error = "UI_SETUP_BUSY" } end
    return session
end

lib.callback.register("tgiann-phone:deviceSignIn",
    ---@param source number
    ---@param data PhoneDevicePasswordRequest
    function(source, data)
        local session, failure = verifyLockedDevice(source, data)
        if not session then return failure end

        local account = session.account --@as PhoneAccount
        local result = { ok = false, error = "UI_DEVICE_ACTION_FAILED" }
        if session:checkItem() then
            account:bumpDevice()
            if session:attachAccount(account) then
                Sessions.lockOutdatedDevices(account, source)
                Editable.onDeviceSignedIn(session, account)
                result = { ok = true, state = session:buildUiPayload() }
            end
        end
        session:endAction()
        return result
    end)

lib.callback.register("tgiann-phone:deviceErase",
    ---@param source number
    ---@param data PhoneDevicePasswordRequest
    function(source, data)
        local session, failure = verifyLockedDevice(source, data)
        if not session then return failure end

        local account = session.account --@as PhoneAccount
        local result = { ok = false, error = "UI_DEVICE_ACTION_FAILED" }
        local number = account:getNumber()
        if session:eraseAccount() then
            TriggerEvent("tgiann-phone:hook:factoryReset", source, number)
            Editable.onDeviceErased(session, account)
            result = { ok = true, state = { status = "setup" } }
        end
        session:endAction()
        return result
    end)

---Whitelists the home layout items (apps and folders) coming from the NUI.
---@param layout any
---@return table[]
local function sanitizeHomeLayout(layout)
    local sanitized = {}
    if type(layout) ~= "table" then return sanitized end
    ---@type any[]
    local raw = layout
    for i = 1, math.min(#raw, 120) do
        local item = raw[i]
        if type(item) == "table" then
            local cell = type(item.cell) == "number" and math.floor(item.cell) or 0
            if cell < 0 or cell > 119 then cell = 0 end
            if item.type == "app" and type(item.id) == "string" and #item.id <= 40 then
                sanitized[#sanitized + 1] = { type = "app", id = item.id, cell = cell }
            elseif item.type == "widget" and type(item.id) == "string" and #item.id <= 40 then
                local size = (item.size == "medium" or item.size == "large") and item.size or "small"
                sanitized[#sanitized + 1] = { type = "widget", id = item.id, cell = cell, size = size }
            elseif item.type == "folder" and type(item.id) == "string" and #item.id <= 40 then
                sanitized[#sanitized + 1] = {
                    type = "folder",
                    id = item.id,
                    name = type(item.name) == "string" and item.name:sub(1, 20) or "Folder",
                    apps = sanitizeAppIdList(item.apps),
                    cell = cell,
                }
            end
        end
    end
    return sanitized
end

lib.callback.register("tgiann-phone:updateHomeLayout",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" then return false end

        local dock = sanitizeAppIdList(data.dock)
        while #dock > 4 do
            table.remove(dock)
        end
        session.account:saveHomeLayout(sanitizeHomeLayout(data.layout), sanitizeAppIdList(data.hidden), sanitizeAppIdList(data.hiddenWidgets), dock)
        return true
    end)

lib.callback.register("tgiann-phone:dismissNotifications",
    ---@param ids any
    function(source, ids)
        local session = Sessions.getReady(source)
        if not session or type(ids) ~= "table" then return false end

        local sanitized = {}
        for i = 1, math.min(#ids, 64) do
            if type(ids[i]) == "number" and ids[i] > 0 then
                sanitized[#sanitized + 1] = ids[i]
            end
        end
        Notifications.removeByIds(session.account.id, sanitized)
        return true
    end)

lib.callback.register("tgiann-phone:updateSettings",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" then return false end
        ---@type table<string, any>
        local fields = data

        -- Partial update: only whitelisted fields overwrite the stored settings
        local settings = session.account.settings
        local sharedBefore = ContactPhotos.sharedUrlOf(settings)
        local sanitized = sanitizeSettings(fields)
        for key, _ in pairs(fields) do
            if sanitized[key] ~= nil then
                settings[key] = sanitized[key]
            end
        end
        -- sent back as the panel's default: dropped, so the player follows the default again
        for _, key in ipairs(FOLLOWS_DEFAULT) do
            if data[key] ~= nil and sanitized[key] == nil then settings[key] = nil end
        end
        if data.removePin == true then
            settings.pin = nil
        end
        session.account:saveSettings(settings)
        if ContactPhotos.sharedUrlOf(settings) ~= sharedBefore then ContactPhotos.changed(session.account) end
        return true
    end)

local MAX_TGI_FACES = 5

---Registers the calling character's face on the session's account.
lib.callback.register("tgiann-phone:tgiFaceEnroll", function(source)
    local session = Sessions.getReady(source)
    if not session then return { ok = false } end

    local settings = session.account.settings
    local tgiFaces = settings.tgiFaces or {}
    if #tgiFaces >= MAX_TGI_FACES then
        return { ok = false, tgiFaces = tgiFaces }
    end

    for _, face in ipairs(tgiFaces) do
        if face.id == session.citizenid then
            return { ok = true, tgiFaces = tgiFaces }
        end
    end

    tgiFaces[#tgiFaces + 1] = {
        id = session.citizenid,
        name = tgiLib.getCharacterName(session.xPlayer),
        addedAt = os.time() * 1000,
    }
    settings.tgiFaces = tgiFaces
    session.account:saveSettings(settings)
    return { ok = true, tgiFaces = tgiFaces }
end)

---Removes a registered face — requires the phone pin when one is set.
lib.callback.register("tgiann-phone:tgiFaceRemove",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" then return { ok = false } end

        local settings = session.account.settings
        if settings.pin and data.pin ~= settings.pin then
            return { ok = false, error = "UI_SET_PIN_MISMATCH" }
        end

        local tgiFaces = settings.tgiFaces or {}
        for i, face in ipairs(tgiFaces) do
            if face.id == data.id then
                table.remove(tgiFaces, i)
                break
            end
        end
        settings.tgiFaces = tgiFaces
        session.account:saveSettings(settings)
        return { ok = true, tgiFaces = tgiFaces }
    end)

---Only for an account still in its first setup (a login to a set up account never runs it).
lib.callback.register("tgiann-phone:setupComplete",
    ---@param source number
    ---@param data PhoneSetupCompleteRequest
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" or session.account:isSetupDone() then return { ok = false } end

        local account = session.account --@as PhoneAccount
        local settings = account.settings
        settings.pin = type(data.pin) == "string" and data.pin:match("^%d%d%d%d$") or nil
        settings.theme = VALID_THEME[data.theme] and data.theme or "dark"
        settings.lockScreens = sanitizeLockScreens(data.lockScreens)
        settings.lockScreenId = shortText(data.lockScreenId, 16)
        settings.hideNotifContentOnLock = data.hideNotifContentOnLock == true
        settings.motionLevel = unlessDefault(VALID_MOTION[data.motionLevel] and data.motionLevel or nil, config.displayDefaults.motionLevel)
        settings.setupDone = true
        account:saveSettings(settings)
        Editable.onSetupCompleted(session, settings)
        return { ok = true, state = session:buildUiPayload() }
    end)

lib.addCommand("phoneresetstorage", {
    help = "Clears the phone UI localStorage of a player (tutorial hints etc.)",
    restricted = "group.admin",
    params = {
        { name = "id", type = "playerId", help = "Target player (empty = yourself)", optional = true },
    },
}, function(source, args)
    TriggerClientEvent("tgiann-phone:clearUiStorage", args.id or source)
end)

CreateThread(function()
    if not config.usePhoneItem then return end
    local itemMetadataMode = config.usePhoneAsMetadata
    for _, itemName in ipairs(config.phoneItemNames) do
        tgiLib.CreateUseableItem(itemName,
            ---@param source integer
            ---@param itemData { slot?: integer, info?: table, metadata?: table }
            function(source, itemData)
                local session = Sessions.getOrCreate(source)
                if not session or type(itemData) ~= "table" then return end
                if itemMetadataMode and not itemData.slot then
                    Notify(source, "PHONE_ITEM_UNSUPPORTED", "error")
                    return
                end
                local info = itemData.info or itemData.metadata or {}
                local changed = not session:isSameItem(itemName, itemData.slot, info)
                session:setItem(itemName, itemData.slot, info)
                TriggerClientEvent("tgiann-phone:openFromItem", source, changed)
            end)
    end
end)
