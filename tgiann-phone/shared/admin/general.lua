-- Phone settings in the admin panel (data/phone.json, every player reads it): each section is the config table of
-- the same name (shared/admin/live.lua), so the code reads config.tDrop etc. as before.

local KEY = { type = "name", max = 24, pattern = "^[%w_]+$", err = "UI_ADMIN_ERR_KEY" }
local BOOL = { type = "bool" }
local TONES = { type = "list", min = 1, max = 30, unique = "id", of = { type = "object", fields = {
    id = { type = "name", max = 40, pattern = "^[%w_%-]+$", err = "UI_ADMIN_ERR_SOUND" },
    label = { type = "langText", max = 24 },
} } }
local ACTION_SLOT = { type = "object", fields = {
    action = { type = "enum", values = { "silent", "camera", "flashlight", "voiceMemo", "controls", "openApp", "none" } },
    camera = { type = "enum", values = { "photo", "selfie", "video", "square" }, optional = true },
    control = { type = "enum", values = { "flight", "tDrop", "darkMode", "showNearby" }, optional = true },
    app = { type = "name", max = 40, pattern = "^[%w_%-]+$", optional = true },
} }

-- battery percentages the low battery warning can fire at
PhoneAdmin.options.batteryWarnings = {}
for _, pct in ipairs({ 50, 30, 25, 20, 15, 10, 5 }) do
    PhoneAdmin.options.batteryWarnings[#PhoneAdmin.options.batteryWarnings + 1] = { value = pct, label = ("%d%%"):format(pct) }
end

PhoneAdmin.files.phone = {
    kind = "settings",
    path = "data/phone.json",
    sync = "all",
    defaults = {
        simOperator = "TgiCell",
        locationSharing = true,
        tDrop = { active = true, range = 10.0, requestTimeout = 15 },
        showPhoneNearby = { active = true, range = 2.5, maxViewers = 6 },
        openPhoneKey = "F1",
        foldPhoneKey = "F7",
        lookWhileOpen = { active = true, sensitivity = 1.0, invertY = false, holdToLook = { active = true, key = "LMENU" } },
        displayDefaults = { motionLevel = "full", glassQuality = "auto" },
        tgiKeyDefaults = { press = { action = "none" }, double = { action = "none" }, hold = { action = "silent" } },
        notifications = { peek = { active = true, seconds = 5 } },
        dead = { blockPhone = true, endCallsOnDeath = true, blockAnswer = true },
        weapons = { blockArmed = false, holster = true },
        battery = {
            active = false,
            drain = { idle = 0.05, open = 0.4, call = 0.6 },
            charge = 3.0,
            lowWarning = { 20, 10, 5 },
            powerbank = { active = true, item = "powerbank", minutes = 20, consume = true },
        },
        ringtones = {
            { id = "ringing", label = "Classic" },
            { id = "night", label = "Night" },
            { id = "blup", label = "Blup" },
            { id = "radles", label = "Radles" },
        },
        textTones = {
            { id = "blup", label = "Blup" },
            { id = "night", label = "Night" },
        },
        -- Discord image links expire after about a day (signed urls), so they always end up broken
        avatarUrlBlacklist = { "discordapp.com", "discordapp.net", "discord.com", "discord.gg" },
        phoneNumberPrefixes = { "212", "310", "404", "555", "702" },
        numberMinLength = 3,
    },
    sections = {
        simOperator = { type = "text", min = 1, max = 24 },
        locationSharing = { type = "bool" },
        tDrop = { type = "object", fields = {
            active = { type = "bool" },
            range = { type = "number", min = 1, max = 50 },
            requestTimeout = { type = "number", min = 5, max = 120, integer = true },
        } },
        showPhoneNearby = { type = "object", fields = {
            active = { type = "bool" },
            range = { type = "number", min = 0.5, max = 10 },
            maxViewers = { type = "number", min = 1, max = 16, integer = true },
        } },
        openPhoneKey = KEY,
        foldPhoneKey = KEY,
        lookWhileOpen = { type = "object", fields = {
            active = BOOL,
            sensitivity = { type = "number", min = 0.1, max = 5 },
            invertY = BOOL,
            holdToLook = { type = "object", fields = { active = BOOL, key = KEY } },
        } },
        displayDefaults = { type = "object", fields = {
            motionLevel = { type = "enum", values = { "full", "reduced", "off" } },
            glassQuality = { type = "enum", values = { "auto", "high", "low", "off" } },
        } },
        tgiKeyDefaults = { type = "object", fields = { press = ACTION_SLOT, double = ACTION_SLOT, hold = ACTION_SLOT } },
        notifications = { type = "object", fields = {
            peek = { type = "object", fields = { active = BOOL, seconds = { type = "number", min = 1, max = 30, integer = true } } },
        } },
        dead = { type = "object", fields = { blockPhone = BOOL, endCallsOnDeath = BOOL, blockAnswer = BOOL } },
        weapons = { type = "object", fields = { blockArmed = BOOL, holster = BOOL } },
        battery = { type = "object", fields = {
            active = BOOL,
            drain = { type = "object", fields = {
                idle = { type = "number", min = 0, max = 50 },
                open = { type = "number", min = 0, max = 50 },
                call = { type = "number", min = 0, max = 50 },
            } },
            charge = { type = "number", min = 0, max = 50 },
            lowWarning = { type = "list", max = 7, of = { type = "number", min = 1, max = 99, integer = true } },
            powerbank = { type = "object", fields = {
                active = BOOL,
                item = { type = "name", max = 64 },
                minutes = { type = "number", min = 1, max = 240, integer = true },
                consume = BOOL,
            } },
        } },
        ringtones = TONES,
        textTones = TONES,
        avatarUrlBlacklist = { type = "names", max = 100, pattern = "^[^%s]+$" },
        -- a generated number is a prefix + 7 digits (10 digits, shown as (212) 345-6789)
        phoneNumberPrefixes = { type = "names", min = 1, max = 50, pattern = "^%d%d%d$", err = "UI_ADMIN_PHONE_ERR_PREFIX" },
        -- the shortest number a phone accepts (dialing, messages, contacts, an admin given number); the longest is 15
        numberMinLength = { type = "number", min = 1, max = 10, integer = true },
    },
}

PhoneAdmin.live("phone")

local ring = PhoneAdmin.ring

---A key bind's key, picked from the keyboard keys FiveM knows
---@param path string
---@param label string
---@param showIf? table
---@return table
local function key(path, label, showIf)
    return { widget = "select", source = "keys", path = path, label = label, hint = "UI_ADMIN_PHONE_KEY_HINT", showIf = showIf }
end

local LOOK_ON = { path = "lookWhileOpen.active", equals = true }
local BATTERY_ON = { path = "battery.active", equals = true }
local POWERBANK_ON = { path = "battery.powerbank.active", equals = true }

---Percent of the battery per minute
---@param path string
---@param label string
---@return table
local function percent(path, label)
    return { widget = "number", path = path, min = 0, max = 50, step = 0.05, decimals = 2, unit = "UI_ADMIN_UNIT_PERCENT_MIN", label = label, showIf = BATTERY_ON }
end

---What the three TGI Key gestures do for a player who never changed them
---@return table[]
local function actionSlots()
    local actions = {
        { value = "silent", label = "UI_ACTION_SILENT" },
        { value = "camera", label = "UI_ACTION_CAMERA" },
        { value = "flashlight", label = "UI_ACTION_FLASHLIGHT" },
        { value = "voiceMemo", label = "UI_ACTION_VOICE" },
        { value = "controls", label = "UI_ACTION_CONTROLS" },
        { value = "openApp", label = "UI_ACTION_OPEN_APP" },
        { value = "none", label = "UI_ACTION_NONE" },
    }
    local cameras = {
        { value = "photo", label = "UI_CAM_PHOTO" },
        { value = "selfie", label = "UI_ACTION_CAM_SELFIE" },
        { value = "video", label = "UI_CAM_VIDEO" },
        { value = "square", label = "UI_CAM_SQUARE" },
    }
    local controls = {
        { value = "flight", label = "UI_SET_FLIGHT" },
        { value = "tDrop", label = "UI_ADMIN_PHONE_TDROP" },
        { value = "darkMode", label = "UI_SET_DARK_MODE" },
        { value = "showNearby", label = "UI_SHOW_PHONE_NEARBY" },
    }
    local fields = {}
    for _, gesture in ipairs({ "press", "double", "hold" }) do
        local at = "tgiKeyDefaults." .. gesture
        fields[#fields + 1] = { widget = "select", path = at .. ".action", label = "UI_ADMIN_PHONE_TGIKEY_" .. gesture:upper(), options = actions }
        fields[#fields + 1] = { widget = "select", path = at .. ".camera", label = "UI_ADMIN_PHONE_TGIKEY_CAMERA", none = "UI_CAM_PHOTO", options = cameras, showIf = { path = at .. ".action", equals = "camera" } }
        fields[#fields + 1] = { widget = "select", path = at .. ".control", label = "UI_ADMIN_PHONE_TGIKEY_CONTROL", none = "UI_SET_FLIGHT", options = controls, showIf = { path = at .. ".action", equals = "controls" } }
        fields[#fields + 1] = { widget = "text", path = at .. ".app", max = 40, mono = true, label = "UI_ADMIN_PHONE_TGIKEY_APP", hint = "UI_ADMIN_PHONE_TGIKEY_APP_HINT", showIf = { path = at .. ".action", equals = "openApp" } }
    end
    return fields
end

---Ringtones / message tones: a sound file of sounds/ and the name players pick it by
---@param path string
---@return table
local function toneList(path)
    return {
        widget = "list", path = path, max = 30, unique = "id", label = "UI_ADMIN_PHONE_TONES", hint = "UI_ADMIN_PHONE_TONES_HINT", addLabel = "UI_ADMIN_PHONE_TONE_ADD",
        newRow = { id = "new_tone", label = "New tone" }, rows = {}, rowTitle = "{label}", rowSub = "{id}",
        detail = { title = "{label}", cards = { { icon = "music", title = "UI_ADMIN_PHONE_TONE_ROW", fields = {
            { widget = "text", path = "id", max = 40, mono = true, label = "UI_ADMIN_PHONE_TONE_FILE", hint = "UI_ADMIN_PHONE_TONE_FILE_HINT" },
            { widget = "langText", path = "label", max = 24, label = "UI_ADMIN_PHONE_TONE_NAME" },
        } } } },
    }
end

PhoneAdmin.tab(1, {
    id = "phone",
    file = "phone",
    icon = "mobile-screen",
    label = "UI_ADMIN_MODULE_PHONE",
    desc = "UI_ADMIN_MODULE_PHONE_DESC",
    groups = {
        { id = "sharing", icon = "people-arrows", label = "UI_ADMIN_PHONE_GROUP_SHARING" },
        { id = "controls", icon = "keyboard", label = "UI_ADMIN_PHONE_GROUP_CONTROLS" },
        { id = "defaults", icon = "sliders", label = "UI_ADMIN_PHONE_GROUP_DEFAULTS" },
        { id = "battery", icon = "plug", label = "UI_ADMIN_PHONE_GROUP_BATTERY" },
        { id = "sounds", icon = "music", label = "UI_ADMIN_PHONE_GROUP_SOUNDS" },
        { id = "moderation", icon = "image", label = "UI_ADMIN_PHONE_GROUP_MODERATION" },
    },
    cards = {
        { group = "sharing", icon = "sim-card", title = "UI_ADMIN_PHONE_CARRIER", desc = "UI_ADMIN_PHONE_CARRIER_DESC", fields = {
            { widget = "text", path = "simOperator", max = 24, label = "UI_ADMIN_PHONE_CARRIER_NAME", hint = "UI_ADMIN_PHONE_CARRIER_NAME_HINT" },
            { widget = "tags", path = "phoneNumberPrefixes", max = 50, itemMax = 3, mono = true, placeholder = "555", label = "UI_ADMIN_PHONE_PREFIXES", hint = "UI_ADMIN_PHONE_PREFIXES_HINT" },
            { widget = "number", path = "numberMinLength", min = 1, max = 10, integer = true, label = "UI_ADMIN_PHONE_NUMBER_MIN", hint = "UI_ADMIN_PHONE_NUMBER_MIN_HINT" },
        } },
        { group = "sharing", icon = "location-dot", title = "UI_ADMIN_PHONE_LOCATION", desc = "UI_ADMIN_PHONE_LOCATION_DESC", fields = {
            { widget = "switch", path = "locationSharing", label = "UI_ADMIN_PHONE_LOCATION_ACTIVE", hint = "UI_ADMIN_PHONE_LOCATION_ACTIVE_HINT" },
        } },
        { group = "sharing", icon = "paper-plane", title = "UI_ADMIN_PHONE_TDROP", desc = "UI_ADMIN_PHONE_TDROP_DESC", fields = {
            { widget = "switch", path = "tDrop.active", label = "UI_ADMIN_PHONE_TDROP_ACTIVE" },
            ring("tDrop.range", "UI_ADMIN_PHONE_TDROP_RANGE", "UI_ADMIN_PHONE_TDROP_RANGE_HINT", 1, 50, { path = "tDrop.active", equals = true }),
            { widget = "number", path = "tDrop.requestTimeout", min = 5, max = 120, integer = true, unit = "UI_ADMIN_UNIT_SECONDS", label = "UI_ADMIN_PHONE_TDROP_TIMEOUT", hint = "UI_ADMIN_PHONE_TDROP_TIMEOUT_HINT", showIf = { path = "tDrop.active", equals = true } },
        } },
        { group = "sharing", icon = "eye", title = "UI_ADMIN_PHONE_NEARBY", desc = "UI_ADMIN_PHONE_NEARBY_DESC", fields = {
            { widget = "switch", path = "showPhoneNearby.active", label = "UI_ADMIN_PHONE_NEARBY_ACTIVE" },
            ring("showPhoneNearby.range", "UI_ADMIN_PHONE_NEARBY_RANGE", "UI_ADMIN_PHONE_NEARBY_RANGE_HINT", 0.5, 10, { path = "showPhoneNearby.active", equals = true }),
            { widget = "number", path = "showPhoneNearby.maxViewers", min = 1, max = 16, integer = true, label = "UI_ADMIN_PHONE_NEARBY_VIEWERS", hint = "UI_ADMIN_PHONE_NEARBY_VIEWERS_HINT", showIf = { path = "showPhoneNearby.active", equals = true } },
        } },

        { group = "controls", icon = "keyboard", title = "UI_ADMIN_PHONE_KEYS", desc = "UI_ADMIN_PHONE_KEYS_DESC", fields = {
            key("openPhoneKey", "UI_ADMIN_PHONE_KEY_OPEN"),
            key("foldPhoneKey", "UI_ADMIN_PHONE_KEY_FOLD"),
        } },
        { group = "controls", icon = "street-view", title = "UI_ADMIN_PHONE_LOOK", desc = "UI_ADMIN_PHONE_LOOK_DESC", fields = {
            { widget = "switch", path = "lookWhileOpen.active", label = "UI_ADMIN_PHONE_LOOK_ACTIVE" },
            { widget = "number", path = "lookWhileOpen.sensitivity", min = 0.1, max = 5, step = 0.1, decimals = 1, label = "UI_ADMIN_PHONE_LOOK_SENSITIVITY", hint = "UI_ADMIN_PHONE_LOOK_SENSITIVITY_HINT", showIf = LOOK_ON },
            { widget = "switch", path = "lookWhileOpen.invertY", label = "UI_ADMIN_PHONE_LOOK_INVERT", showIf = LOOK_ON },
            { widget = "switch", path = "lookWhileOpen.holdToLook.active", label = "UI_ADMIN_PHONE_LOOK_HOLD", hint = "UI_ADMIN_PHONE_LOOK_HOLD_HINT", showIf = LOOK_ON },
            key("lookWhileOpen.holdToLook.key", "UI_ADMIN_PHONE_LOOK_HOLD_KEY", { path = "lookWhileOpen.holdToLook.active", equals = true }),
        } },

        { group = "defaults", icon = "display", title = "UI_ADMIN_PHONE_DISPLAY", desc = "UI_ADMIN_PHONE_DISPLAY_DESC", fields = {
            { widget = "select", path = "displayDefaults.motionLevel", label = "UI_SETUP_MOTION", options = {
                { value = "full", label = "UI_SETUP_MOTION_FULL" },
                { value = "reduced", label = "UI_SETUP_MOTION_REDUCED" },
                { value = "off", label = "UI_SETUP_MOTION_OFF" },
            } },
            { widget = "select", path = "displayDefaults.glassQuality", label = "UI_SET_GLASS_TITLE", hint = "UI_SET_GLASS_DESC", options = {
                { value = "auto", label = "UI_SET_GLASS_AUTO" },
                { value = "high", label = "UI_SET_GLASS_HIGH" },
                { value = "low", label = "UI_SET_GLASS_LOW" },
                { value = "off", label = "UI_SET_GLASS_OFF" },
            } },
        } },
        { group = "defaults", icon = "hand-pointer", title = "UI_ADMIN_PHONE_TGIKEY", desc = "UI_ADMIN_PHONE_TGIKEY_DESC", fields = actionSlots() },
        { group = "defaults", icon = "bell", title = "UI_ADMIN_PHONE_PEEK", desc = "UI_ADMIN_PHONE_PEEK_DESC", fields = {
            { widget = "switch", path = "notifications.peek.active", label = "UI_ADMIN_PHONE_PEEK_ACTIVE" },
            { widget = "number", path = "notifications.peek.seconds", min = 1, max = 30, integer = true, unit = "UI_ADMIN_UNIT_SECONDS", label = "UI_ADMIN_PHONE_PEEK_SECONDS", hint = "UI_ADMIN_PHONE_PEEK_SECONDS_HINT", showIf = { path = "notifications.peek.active", equals = true } },
        } },
        { group = "defaults", icon = "person-falling", title = "UI_ADMIN_PHONE_DEAD", desc = "UI_ADMIN_PHONE_DEAD_DESC", fields = {
            { widget = "switch", path = "dead.blockPhone", label = "UI_ADMIN_PHONE_DEAD_BLOCK", hint = "UI_ADMIN_PHONE_DEAD_BLOCK_HINT" },
            { widget = "switch", path = "dead.endCallsOnDeath", label = "UI_ADMIN_PHONE_DEAD_END_CALLS", hint = "UI_ADMIN_PHONE_DEAD_END_CALLS_HINT" },
            { widget = "switch", path = "dead.blockAnswer", label = "UI_ADMIN_PHONE_DEAD_ANSWER", hint = "UI_ADMIN_PHONE_DEAD_ANSWER_HINT" },
        } },
        { group = "defaults", icon = "gun", title = "UI_ADMIN_PHONE_WEAPON", desc = "UI_ADMIN_PHONE_WEAPON_DESC", fields = {
            { widget = "switch", path = "weapons.blockArmed", label = "UI_ADMIN_PHONE_WEAPON_BLOCK", hint = "UI_ADMIN_PHONE_WEAPON_BLOCK_HINT" },
            { widget = "switch", path = "weapons.holster", label = "UI_ADMIN_PHONE_WEAPON_HOLSTER", hint = "UI_ADMIN_PHONE_WEAPON_HOLSTER_HINT", showIf = { path = "weapons.blockArmed", equals = false } },
        } },

        { group = "battery", icon = "plug", title = "UI_ADMIN_PHONE_BATTERY", desc = "UI_ADMIN_PHONE_BATTERY_DESC", fields = {
            { widget = "switch", path = "battery.active", label = "UI_ADMIN_PHONE_BATTERY_ACTIVE", hint = "UI_ADMIN_PHONE_BATTERY_ACTIVE_HINT" },
            percent("battery.drain.idle", "UI_ADMIN_PHONE_BATTERY_IDLE"),
            percent("battery.drain.open", "UI_ADMIN_PHONE_BATTERY_OPEN"),
            percent("battery.drain.call", "UI_ADMIN_PHONE_BATTERY_CALL"),
            percent("battery.charge", "UI_ADMIN_PHONE_BATTERY_CHARGE"),
            { widget = "checklist", path = "battery.lowWarning", source = "options:batteryWarnings", label = "UI_ADMIN_PHONE_BATTERY_WARN", hint = "UI_ADMIN_PHONE_BATTERY_WARN_HINT", showIf = BATTERY_ON },
        } },
        { group = "battery", icon = "bolt", title = "UI_ADMIN_PHONE_POWERBANK", desc = "UI_ADMIN_PHONE_POWERBANK_DESC", showIf = BATTERY_ON, fields = {
            { widget = "switch", path = "battery.powerbank.active", label = "UI_ADMIN_PHONE_POWERBANK_ACTIVE" },
            { widget = "item", path = "battery.powerbank.item", label = "UI_ADMIN_PHONE_POWERBANK_ITEM", hint = "UI_ADMIN_PHONE_POWERBANK_ITEM_HINT", showIf = POWERBANK_ON },
            { widget = "number", path = "battery.powerbank.minutes", min = 1, max = 240, integer = true, unit = "UI_ADMIN_UNIT_MINUTES", label = "UI_ADMIN_PHONE_POWERBANK_MINUTES", showIf = POWERBANK_ON },
            { widget = "switch", path = "battery.powerbank.consume", label = "UI_ADMIN_PHONE_POWERBANK_CONSUME", showIf = POWERBANK_ON },
        } },

        { group = "sounds", icon = "music", title = "UI_ADMIN_PHONE_RINGTONES", desc = "UI_ADMIN_PHONE_RINGTONES_DESC", fields = { toneList("ringtones") } },
        { group = "sounds", icon = "volume-high", title = "UI_ADMIN_PHONE_TEXT_TONES", desc = "UI_ADMIN_PHONE_TEXT_TONES_DESC", fields = { toneList("textTones") } },

        { group = "moderation", icon = "image", title = "UI_ADMIN_PHONE_AVATAR_BLOCK", desc = "UI_ADMIN_PHONE_AVATAR_BLOCK_DESC", fields = {
            { widget = "tags", path = "avatarUrlBlacklist", max = 100, itemMax = 100, mono = true, placeholder = "UI_ADMIN_PHONE_AVATAR_BLOCK_PH", label = "UI_ADMIN_PHONE_AVATAR_BLOCK_LIST" },
        } },
    },
})
