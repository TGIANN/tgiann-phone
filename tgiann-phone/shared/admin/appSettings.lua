-- Settings of the built-in apps in the admin panel (data/appSettings.json, every player reads it): Camera, Voice
-- Recorder, Calendar, Mail, Maps, Clock, Health, money transfers, App Market, Garage and the e-mail codes of social
-- app accounts. The sections are config.<app> (shared/admin/live.lua), read where they are used.

local BOOL = { type = "bool" }
local VOLUME = { type = "number", min = 0, max = 1 }
local BITRATE = { type = "number", min = 6000, max = 128000, integer = true }

---@param min number
---@param max number
---@return table
local function int(min, max) return { type = "number", min = min, max = max, integer = true } end

---@param min number
---@param max number
---@return table
local function num(min, max) return { type = "number", min = min, max = max } end

-- reminder choices of Calendar events, minutes before the start
local REMINDERS = { 0, 5, 10, 15, 30, 60, 120, 1440, 2880, 10080 }
PhoneAdmin.options.calendarReminders = {}
for _, minutes in ipairs(REMINDERS) do
    PhoneAdmin.options.calendarReminders[#PhoneAdmin.options.calendarReminders + 1] = { value = minutes, label = "UI_ADMIN_APPSET_REMIND_" .. minutes }
end

local SHARE_DURATIONS = { "1h", "eod", "forever" }
PhoneAdmin.options.mapsShareDurations = {
    { value = "1h", label = "UI_ADMIN_APPSET_SHARE_1H" },
    { value = "eod", label = "UI_ADMIN_APPSET_SHARE_EOD" },
    { value = "forever", label = "UI_ADMIN_APPSET_SHARE_FOREVER" },
}

local KEY_SYSTEMS = { "auto", "tgiann-hotwire", "qbx_vehiclekeys", "qb-vehiclekeys", "wasabi_carlock", "none" }

local CITY_IDS = {}
for i, city in ipairs(PhoneAdmin.options.worldCities) do CITY_IDS[i] = city.value end

PhoneAdmin.files.appSettings = {
    kind = "settings",
    path = "data/appSettings.json",
    sync = "all",
    defaults = {
        camera = {
            maxVideoSeconds = 30,
            voice = { active = true, radius = 15.0, bitrate = 12000, transferBps = 500000 },
        },
        voiceRecorder = { active = true, radius = 8.0, bitrate = 24000, maxSeconds = 600, maxRecordings = 200 },
        calendar = {
            useTgiannEvent = true,
            maxPersonalEvents = 500,
            reminderOptions = { 0, 5, 10, 15, 30, 60, 1440 },
            categories = {
                { id = "work", icon = "briefcase", color = "#0A84FF", label = "Work" },
                { id = "personal", icon = "user", color = "#34C759", label = "Personal" },
                { id = "family", icon = "house", color = "#FF9500", label = "Family" },
                { id = "social", icon = "users", color = "#AF52DE", label = "Social" },
                { id = "health", icon = "heart-pulse", color = "#FF3B30", label = "Health" },
                { id = "birthday", icon = "cake-candles", color = "#FF2D55", label = "Birthday" },
                { id = "other", icon = "calendar", color = "#8E8E93", label = "Other" },
            },
        },
        mail = { maxMessageLength = 2000, maxAttachments = 4, allowExtraAccounts = true, maxExtraAccounts = 3, deleteToTrash = true },
        maps = {
            tileUrl = "",
            maxNativeZoom = 5,
            maxSavedPlaces = 50,
            peopleUpdateInterval = 3000,
            shareDurations = { "1h", "eod", "forever" },
            lostModeMessageMax = 120,
            deviceSound = { name = "Remote_Ring", set = "Phone_SoundSet_Default", duration = 10 },
        },
        clock = {
            snoozeMinutes = 9,
            ringSeconds = 300,
            maxAlarms = 10,
            maxCities = 10,
            maxPresets = 12,
            sounds = {
                { id = "clock_radar", label = "CLOCK_SOUND_RADAR" },
                { id = "clock_beacon", label = "CLOCK_SOUND_BEACON" },
                { id = "clock_chimes", label = "CLOCK_SOUND_CHIMES" },
                { id = "clock_digital", label = "CLOCK_SOUND_DIGITAL" },
                { id = "clock_pulse", label = "CLOCK_SOUND_PULSE" },
            },
            defaultCities = { { city = "london" }, { city = "new_york" }, { city = "tokyo" } },
            defaultPresets = {
                { label = "CLOCK_PRESET_BRUSH_TEETH", seconds = 120 },
                { label = "CLOCK_PRESET_BOIL_EGGS", seconds = 600 },
                { label = "CLOCK_PRESET_FACE_MASK", seconds = 900 },
                { label = "CLOCK_PRESET_NAP", seconds = 1800 },
            },
        },
        health = {
            flushSeconds = 60,
            strideWalk = 0.75,
            strideRun = 1.1,
            bodyWeight = 75,
            heartRate = { rest = 68, vehicle = 74, walk = 96, run = 132, sprint = 158, swim = 126, cycleBase = 92, cyclePerMs = 4.5, fatigue = 30, injured = 12, max = 195 },
            goals = { move = 400, exercise = 30, stand = 12, steps = 10000 },
            keepDays = 400,
            leaderboardSize = 50,
        },
        money = { maxTransfer = 1000000 },
        appMarket = { reviewsEnabled = true, reviewMaxLength = 200 },
        garage = {
            useTgiannRealparking = true,
            keys = "auto",
            valet = {
                enabled = true, basePrice = 250, perKm = 100, maxDistance = 0, cooldownSeconds = 300,
                spawnDistanceMin = 30.0, spawnDistanceMax = 80.0, allowImpounded = false, allowShared = true,
            },
            remote = {
                enabled = true,
                range = 60.0,
                actions = { lock = true, lights = true, engine = true },
                lockSound = { name = "lock", volume = 0.1, maxDistance = 10.0 },
            },
        },
        socialAuth = { codeTtlMinutes = 10, maxTries = 5, resendSeconds = 60, maxPerHour = 5 },
    },
    sections = {
        camera = { type = "object", fields = {
            maxVideoSeconds = int(5, 120),
            voice = { type = "object", fields = { active = BOOL, radius = num(1, 50), bitrate = BITRATE, transferBps = int(50000, 5000000) } },
        } },
        voiceRecorder = { type = "object", fields = {
            active = BOOL, radius = num(1, 30), bitrate = BITRATE, maxSeconds = int(10, 3600), maxRecordings = int(1, 1000),
        } },
        calendar = { type = "object", fields = {
            useTgiannEvent = BOOL,
            maxPersonalEvents = int(1, 5000),
            reminderOptions = { type = "list", min = 1, max = #REMINDERS, of = { type = "enum", values = REMINDERS } },
            categories = { type = "list", min = 1, max = 20, unique = "id", of = { type = "object", fields = {
                id = { type = "name", max = 24, pattern = "^[%l%d_]+$" },
                label = { type = "text", min = 0, max = 40 },
                icon = { type = "name", max = 40, pattern = "^[%l%d%-]+$" },
                color = { type = "text", max = 32 },
            } } },
        } },
        mail = { type = "object", fields = {
            maxMessageLength = int(100, 10000), maxAttachments = int(0, 10), allowExtraAccounts = BOOL, maxExtraAccounts = int(1, 10), deleteToTrash = BOOL,
        } },
        maps = { type = "object", fields = {
            tileUrl = { type = "text", min = 0, max = 300 },
            maxNativeZoom = int(1, 10),
            maxSavedPlaces = int(1, 500),
            peopleUpdateInterval = int(1000, 30000),
            shareDurations = { type = "list", min = 1, max = #SHARE_DURATIONS, of = { type = "enum", values = SHARE_DURATIONS } },
            lostModeMessageMax = int(10, 160),
            deviceSound = { type = "object", fields = { name = { type = "name", max = 64 }, set = { type = "name", max = 64 }, duration = int(1, 60) } },
        } },
        clock = { type = "object", fields = {
            snoozeMinutes = int(1, 60),
            ringSeconds = int(10, 1800),
            maxAlarms = int(1, 50),
            maxCities = int(1, 50),
            maxPresets = int(1, 50),
            sounds = { type = "list", min = 1, max = 20, unique = "id", of = { type = "object", fields = {
                id = { type = "name", max = 40, pattern = "^[%w_%-]+$" },
                label = { type = "text", min = 0, max = 40 },
            } } },
            defaultCities = { type = "list", max = 50, unique = "city", of = { type = "object", fields = { city = { type = "enum", values = CITY_IDS } } } },
            defaultPresets = { type = "list", max = 20, of = { type = "object", fields = {
                label = { type = "text", max = 40 },
                seconds = int(1, 86400),
            } } },
        } },
        health = { type = "object", fields = {
            flushSeconds = int(10, 600),
            strideWalk = num(0.3, 2),
            strideRun = num(0.3, 3),
            bodyWeight = int(30, 200),
            heartRate = { type = "object", fields = {
                rest = int(30, 230), vehicle = int(30, 230), walk = int(30, 230), run = int(30, 230), sprint = int(30, 230), swim = int(30, 230),
                cycleBase = int(30, 230), cyclePerMs = num(0, 20), fatigue = int(0, 80), injured = int(0, 80), max = int(100, 230),
            } },
            goals = { type = "object", fields = { move = int(10, 5000), exercise = int(1, 600), stand = int(1, 24), steps = int(100, 100000) } },
            keepDays = int(7, 3650),
            leaderboardSize = int(5, 200),
        } },
        money = { type = "object", fields = { maxTransfer = int(1, 1000000000) } },
        appMarket = { type = "object", fields = { reviewsEnabled = BOOL, reviewMaxLength = int(10, 255) } },
        garage = { type = "object", fields = {
            useTgiannRealparking = BOOL,
            keys = { type = "enum", values = KEY_SYSTEMS },
            valet = { type = "object", fields = {
                enabled = BOOL, basePrice = int(0, 10000000), perKm = int(0, 1000000), maxDistance = int(0, 20000), cooldownSeconds = int(0, 3600),
                spawnDistanceMin = num(10, 200), spawnDistanceMax = num(10, 200), allowImpounded = BOOL, allowShared = BOOL,
            }, lte = { { "spawnDistanceMin", "spawnDistanceMax", "UI_ADMIN_APPSET_ERR_SPAWN" } } },
            remote = { type = "object", fields = {
                enabled = BOOL,
                range = num(5, 150),
                actions = { type = "object", fields = { lock = BOOL, lights = BOOL, engine = BOOL } },
                lockSound = { type = "object", fields = { name = { type = "name", max = 64 }, volume = VOLUME, maxDistance = num(1, 50) } },
            } },
        } },
        socialAuth = { type = "object", fields = { codeTtlMinutes = int(1, 120), maxTries = int(1, 20), resendSeconds = int(0, 3600), maxPerHour = int(1, 50) } },
    },
}

AdminLive.live("appSettings")

-- your own map pictures need the {z} {x} {y} spots, else the map stays empty
AdminPanel.Rule("appSettings",
    ---@param record? table
    function(record)
        ---@type any
        local url = record and record.maps and record.maps.tileUrl
        if type(url) ~= "string" or url == "" then return true end
        if not url:match("^https?://") or not url:find("{z}", 1, true) or not url:find("{x}", 1, true) or not url:find("{y}", 1, true) then
            return false, "UI_ADMIN_APPSET_ERR_TILE_URL"
        end
        return true
    end)

---@param path string
---@param label string
---@param hint? string
---@param showIf? table
---@return table
local function switch(path, label, hint, showIf)
    return { widget = "switch", path = path, label = label, hint = hint, showIf = showIf }
end

---`extra`: unit, step, decimals, showIf.
---@param path string
---@param min number
---@param max number
---@param label string
---@param hint? string
---@param extra? table<string, any>
---@return table
local function number(path, min, max, label, hint, extra)
    ---@type table<string, any>
    local field = { widget = "number", path = path, min = min, max = max, integer = true, label = label, hint = hint }
    for k, v in pairs(extra or {}) do field[k] = v end
    if field.decimals then field.integer = nil end
    return field
end

local SECONDS = { unit = "UI_ADMIN_UNIT_SECONDS" }
local MINUTES = { unit = "UI_ADMIN_UNIT_MINUTES" }

---@param path string
---@param showIf? table
---@return table
local function bitrate(path, showIf)
    return { widget = "number", path = path, min = 6000, max = 128000, step = 1000, integer = true, unit = "bps", label = "UI_ADMIN_CALLS_BITRATE", hint = "UI_ADMIN_CALLS_BITRATE_HINT", showIf = showIf }
end

---@param path string
---@param label string
---@param hint? string
---@return table
local function bpm(path, label, hint)
    return number(path, 30, 230, label, hint, { unit = "bpm" })
end

local CAMERA_VOICE = { path = "camera.voice.active", equals = true }
local RECORDER_ON = { path = "voiceRecorder.active", equals = true }
local EXTRA_MAIL = { path = "mail.allowExtraAccounts", equals = true }
local REVIEWS_ON = { path = "appMarket.reviewsEnabled", equals = true }
local VALET_ON = { path = "garage.valet.enabled", equals = true }
local REMOTE_ON = { path = "garage.remote.enabled", equals = true }
local LOCK_ON = { path = "garage.remote.actions.lock", equals = true }

PhoneAdmin.tab(8, {
    id = "appSettings",
    file = "appSettings",
    icon = "sliders",
    label = "UI_ADMIN_MODULE_APPSET",
    desc = "UI_ADMIN_MODULE_APPSET_DESC",
    groups = {
        { id = "camera", icon = "camera", label = "UI_APP_CAMERA" },
        { id = "voiceRecorder", icon = "record-vinyl", label = "UI_ADMIN_APPSET_GROUP_RECORDER" },
        { id = "calendar", icon = "calendar", label = "UI_ADMIN_APPSET_GROUP_CALENDAR" },
        { id = "mail", icon = "envelope", label = "UI_ADMIN_APPSET_GROUP_MAIL" },
        { id = "maps", icon = "map-location", label = "UI_ADMIN_APPSET_GROUP_MAPS" },
        { id = "clock", icon = "clock", label = "UI_ADMIN_APPSET_GROUP_CLOCK" },
        { id = "health", icon = "heart", label = "UI_ADMIN_APPSET_GROUP_HEALTH" },
        { id = "money", icon = "wallet", label = "UI_ADMIN_APPSET_GROUP_MONEY" },
        { id = "appMarket", icon = "store", label = "UI_ADMIN_APPSET_GROUP_MARKET" },
        { id = "garage", icon = "car", label = "UI_ADMIN_APPSET_GROUP_GARAGE" },
        { id = "socialAuth", icon = "key", label = "UI_ADMIN_APPSET_GROUP_CODES" },
    },
    cards = {
        { group = "camera", icon = "camera", title = "UI_ADMIN_APPSET_CAMERA", desc = "UI_ADMIN_APPSET_CAMERA_DESC", fields = {
            number("camera.maxVideoSeconds", 5, 120, "UI_ADMIN_APPSET_VIDEO_MAX", "UI_ADMIN_APPSET_VIDEO_MAX_HINT", SECONDS),
            switch("camera.voice.active", "UI_ADMIN_APPSET_VIDEO_VOICE", "UI_ADMIN_CALLS_VOICE_LIB_HINT"),
            PhoneAdmin.ring("camera.voice.radius", "UI_ADMIN_APPSET_VOICE_RADIUS", "UI_ADMIN_APPSET_VOICE_RADIUS_HINT", 1, 50, CAMERA_VOICE),
            bitrate("camera.voice.bitrate", CAMERA_VOICE),
            number("camera.voice.transferBps", 50000, 5000000, "UI_ADMIN_APPSET_VOICE_TRANSFER", "UI_ADMIN_APPSET_VOICE_TRANSFER_HINT", { unit = "bps", step = 50000, showIf = CAMERA_VOICE }),
        } },

        { group = "voiceRecorder", icon = "record-vinyl", title = "UI_ADMIN_APPSET_RECORDER", desc = "UI_ADMIN_APPSET_RECORDER_DESC", fields = {
            switch("voiceRecorder.active", "UI_ADMIN_APPSET_RECORDER_ACTIVE", "UI_ADMIN_CALLS_VOICE_LIB_HINT"),
            PhoneAdmin.ring("voiceRecorder.radius", "UI_ADMIN_APPSET_VOICE_RADIUS", "UI_ADMIN_APPSET_VOICE_RADIUS_HINT", 1, 30, RECORDER_ON),
            bitrate("voiceRecorder.bitrate", RECORDER_ON),
            number("voiceRecorder.maxSeconds", 10, 3600, "UI_ADMIN_APPSET_RECORDER_MAX", nil, { unit = "UI_ADMIN_UNIT_SECONDS", showIf = RECORDER_ON }),
            number("voiceRecorder.maxRecordings", 1, 1000, "UI_ADMIN_APPSET_RECORDER_KEEP", "UI_ADMIN_APPSET_RECORDER_KEEP_HINT", { showIf = RECORDER_ON }),
        } },

        { group = "calendar", icon = "calendar", title = "UI_ADMIN_APPSET_CALENDAR", desc = "UI_ADMIN_APPSET_CALENDAR_DESC", fields = {
            switch("calendar.useTgiannEvent", "UI_ADMIN_APPSET_CAL_EVENTS", "UI_ADMIN_APPSET_CAL_EVENTS_HINT"),
            number("calendar.maxPersonalEvents", 1, 5000, "UI_ADMIN_APPSET_CAL_MAX", "UI_ADMIN_APPSET_CAL_MAX_HINT"),
            { widget = "checklist", path = "calendar.reminderOptions", source = "options:calendarReminders", label = "UI_ADMIN_APPSET_CAL_REMINDERS", hint = "UI_ADMIN_APPSET_CAL_REMINDERS_HINT" },
        } },
        { group = "calendar", icon = "tags", title = "UI_ADMIN_APPSET_CAL_CATEGORIES", desc = "UI_ADMIN_APPSET_CAL_CATEGORIES_DESC", fields = {
            { widget = "list", path = "calendar.categories", addLabel = "UI_ADMIN_APPSET_CAL_CATEGORY_ADD", max = 20, firstText = "id",
              newRow = { id = "", label = "", icon = "calendar", color = "#8E8E93" },
              rows = { { widget = "text", path = "id", max = 24, mono = true, label = "UI_ADMIN_APPSET_CAL_CATEGORY_ID" } }, rowTitle = "{id}", rowSub = "{label}",
              detail = { title = "{id}", cards = {
                  { icon = "tag", title = "UI_ADMIN_APPSET_CAL_CATEGORY", fields = {
                      { widget = "text", path = "id", max = 24, mono = true, label = "UI_ADMIN_APPSET_CAL_CATEGORY_ID", hint = "UI_ADMIN_APPSET_CAL_CATEGORY_ID_HINT" },
                      { widget = "text", path = "label", max = 40, label = "UI_ADMIN_APPSET_CAL_CATEGORY_NAME", hint = "UI_ADMIN_APPSET_CAL_CATEGORY_NAME_HINT" },
                      { widget = "text", path = "icon", max = 40, mono = true, label = "UI_ADMIN_APPSET_CAL_CATEGORY_ICON", hint = "UI_ADMIN_APPSET_CAL_CATEGORY_ICON_HINT" },
                      { widget = "color", path = "color", css = true, label = "UI_ADMIN_APPSET_CAL_CATEGORY_COLOR" },
                  } },
              } } },
        } },

        { group = "mail", icon = "envelope", title = "UI_ADMIN_APPSET_MAIL", desc = "UI_ADMIN_APPSET_MAIL_DESC", fields = {
            number("mail.maxMessageLength", 100, 10000, "UI_ADMIN_APPSET_MAIL_LENGTH", "UI_ADMIN_APPSET_MAIL_LENGTH_HINT"),
            number("mail.maxAttachments", 0, 10, "UI_ADMIN_APPSET_MAIL_PICTURES"),
            switch("mail.deleteToTrash", "UI_ADMIN_APPSET_MAIL_TRASH", "UI_ADMIN_APPSET_MAIL_TRASH_HINT"),
            switch("mail.allowExtraAccounts", "UI_ADMIN_APPSET_MAIL_EXTRA", "UI_ADMIN_APPSET_MAIL_EXTRA_HINT"),
            number("mail.maxExtraAccounts", 1, 10, "UI_ADMIN_APPSET_MAIL_EXTRA_MAX", "UI_ADMIN_APPSET_MAIL_EXTRA_MAX_HINT", { showIf = EXTRA_MAIL }),
        } },

        { group = "maps", icon = "map-location", title = "UI_ADMIN_APPSET_MAPS", desc = "UI_ADMIN_APPSET_MAPS_DESC", fields = {
            number("maps.maxSavedPlaces", 1, 500, "UI_ADMIN_APPSET_MAPS_SAVED"),
            { widget = "checklist", path = "maps.shareDurations", source = "options:mapsShareDurations", label = "UI_ADMIN_APPSET_MAPS_SHARE", hint = "UI_ADMIN_APPSET_MAPS_SHARE_HINT" },
            number("maps.peopleUpdateInterval", 1000, 30000, "UI_ADMIN_APPSET_MAPS_INTERVAL", "UI_ADMIN_APPSET_MAPS_INTERVAL_HINT", { unit = "ms", step = 500 }),
            number("maps.lostModeMessageMax", 10, 160, "UI_ADMIN_APPSET_MAPS_LOST", "UI_ADMIN_APPSET_MAPS_LOST_HINT"),
        } },
        { group = "maps", icon = "image", title = "UI_ADMIN_APPSET_MAPS_TILES", desc = "UI_ADMIN_APPSET_MAPS_TILES_DESC", fields = {
            { widget = "text", path = "maps.tileUrl", max = 300, mono = true, label = "UI_ADMIN_APPSET_MAPS_TILE_URL", hint = "UI_ADMIN_APPSET_MAPS_TILE_URL_HINT", placeholder = "https://cdn.example.com/maptiles/{style}/{z}/{x}/{y}.webp" },
            number("maps.maxNativeZoom", 1, 10, "UI_ADMIN_APPSET_MAPS_ZOOM", "UI_ADMIN_APPSET_MAPS_ZOOM_HINT"),
        } },
        { group = "maps", icon = "volume-high", title = "UI_ADMIN_APPSET_MAPS_SOUND", desc = "UI_ADMIN_APPSET_MAPS_SOUND_DESC", fields = {
            { widget = "text", path = "maps.deviceSound.name", max = 64, mono = true, label = "UI_ADMIN_APPSET_GTA_SOUND", hint = "UI_ADMIN_APPSET_GTA_SOUND_HINT" },
            { widget = "text", path = "maps.deviceSound.set", max = 64, mono = true, label = "UI_ADMIN_APPSET_GTA_SOUNDSET" },
            number("maps.deviceSound.duration", 1, 60, "UI_ADMIN_APPSET_MAPS_SOUND_TIME", nil, SECONDS),
        } },

        { group = "clock", icon = "clock", title = "UI_ADMIN_APPSET_CLOCK", desc = "UI_ADMIN_APPSET_CLOCK_DESC", fields = {
            number("clock.snoozeMinutes", 1, 60, "UI_ADMIN_APPSET_CLOCK_SNOOZE", nil, MINUTES),
            number("clock.ringSeconds", 10, 1800, "UI_ADMIN_APPSET_CLOCK_RING", "UI_ADMIN_APPSET_CLOCK_RING_HINT", SECONDS),
            number("clock.maxAlarms", 1, 50, "UI_ADMIN_APPSET_CLOCK_ALARMS"),
            number("clock.maxCities", 1, 50, "UI_ADMIN_APPSET_CLOCK_CITIES"),
            number("clock.maxPresets", 1, 50, "UI_ADMIN_APPSET_CLOCK_PRESETS"),
        } },
        { group = "clock", icon = "music", title = "UI_ADMIN_APPSET_CLOCK_SOUNDS", desc = "UI_ADMIN_APPSET_CLOCK_SOUNDS_DESC", fields = {
            { widget = "list", path = "clock.sounds", addLabel = "UI_ADMIN_APPSET_CLOCK_SOUND_ADD", max = 20, firstText = "id", newRow = { id = "", label = "" },
              rows = {
                  { widget = "text", path = "id", max = 40, mono = true, label = "UI_ADMIN_APPSET_CLOCK_SOUND_FILE", hint = "UI_ADMIN_APPSET_CLOCK_SOUND_FILE_HINT" },
                  { widget = "text", path = "label", max = 40, label = "UI_ADMIN_APPSET_CLOCK_SOUND_NAME", hint = "UI_ADMIN_APPSET_LABEL_KEY_HINT" },
              } },
        } },
        { group = "clock", icon = "hourglass", title = "UI_ADMIN_APPSET_CLOCK_START", desc = "UI_ADMIN_APPSET_CLOCK_START_DESC", fields = {
            { widget = "list", path = "clock.defaultCities", addLabel = "UI_ADMIN_APPSET_CLOCK_CITY_ADD", max = 50, unique = "city", newRow = {},
              rows = { { widget = "select", path = "city", source = "options:worldCities" } } },
            { widget = "list", path = "clock.defaultPresets", addLabel = "UI_ADMIN_APPSET_CLOCK_PRESET_ADD", max = 20, firstText = "label", newRow = { label = "", seconds = 300 },
              rows = {
                  { widget = "text", path = "label", max = 40, label = "UI_ADMIN_APPSET_CLOCK_PRESET_NAME", hint = "UI_ADMIN_APPSET_LABEL_KEY_HINT" },
                  { widget = "number", path = "seconds", min = 1, max = 86400, integer = true, unit = "UI_ADMIN_UNIT_SECONDS", label = "UI_ADMIN_APPSET_CLOCK_PRESET_TIME" },
              } },
        } },

        { group = "health", icon = "heart", title = "UI_ADMIN_APPSET_HEALTH", desc = "UI_ADMIN_APPSET_HEALTH_DESC", fields = {
            number("health.flushSeconds", 10, 600, "UI_ADMIN_APPSET_HEALTH_FLUSH", "UI_ADMIN_APPSET_HEALTH_FLUSH_HINT", SECONDS),
            number("health.strideWalk", 0.3, 2, "UI_ADMIN_APPSET_HEALTH_STRIDE_WALK", "UI_ADMIN_APPSET_HEALTH_STRIDE_HINT", { unit = "m", step = 0.05, decimals = 2 }),
            number("health.strideRun", 0.3, 3, "UI_ADMIN_APPSET_HEALTH_STRIDE_RUN", "UI_ADMIN_APPSET_HEALTH_STRIDE_HINT", { unit = "m", step = 0.05, decimals = 2 }),
            number("health.bodyWeight", 30, 200, "UI_ADMIN_APPSET_HEALTH_WEIGHT", "UI_ADMIN_APPSET_HEALTH_WEIGHT_HINT", { unit = "kg" }),
            number("health.keepDays", 7, 3650, "UI_ADMIN_APPSET_HEALTH_KEEP", "UI_ADMIN_APPSET_HEALTH_KEEP_HINT", { unit = "UI_ADMIN_UNIT_DAYS" }),
            number("health.leaderboardSize", 5, 200, "UI_ADMIN_APPSET_HEALTH_BOARD"),
        } },
        { group = "health", icon = "gauge", title = "UI_ADMIN_APPSET_HEALTH_GOALS", desc = "UI_ADMIN_APPSET_HEALTH_GOALS_DESC", fields = {
            number("health.goals.move", 10, 5000, "UI_ADMIN_APPSET_HEALTH_GOAL_MOVE", nil, { unit = "kcal" }),
            number("health.goals.exercise", 1, 600, "UI_ADMIN_APPSET_HEALTH_GOAL_EXERCISE", nil, MINUTES),
            number("health.goals.stand", 1, 24, "UI_ADMIN_APPSET_HEALTH_GOAL_STAND", "UI_ADMIN_APPSET_HEALTH_GOAL_STAND_HINT"),
            number("health.goals.steps", 100, 100000, "UI_ADMIN_APPSET_HEALTH_GOAL_STEPS", nil, { step = 500 }),
        } },
        { group = "health", icon = "heart", title = "UI_ADMIN_APPSET_HEALTH_HEART", desc = "UI_ADMIN_APPSET_HEALTH_HEART_DESC", fields = {
            bpm("health.heartRate.rest", "UI_ADMIN_APPSET_HR_REST"),
            bpm("health.heartRate.vehicle", "UI_ADMIN_APPSET_HR_VEHICLE"),
            bpm("health.heartRate.walk", "UI_ADMIN_APPSET_HR_WALK"),
            bpm("health.heartRate.run", "UI_ADMIN_APPSET_HR_RUN"),
            bpm("health.heartRate.sprint", "UI_ADMIN_APPSET_HR_SPRINT"),
            bpm("health.heartRate.swim", "UI_ADMIN_APPSET_HR_SWIM"),
            bpm("health.heartRate.cycleBase", "UI_ADMIN_APPSET_HR_CYCLE", "UI_ADMIN_APPSET_HR_CYCLE_HINT"),
            number("health.heartRate.cyclePerMs", 0, 20, "UI_ADMIN_APPSET_HR_CYCLE_SPEED", "UI_ADMIN_APPSET_HR_CYCLE_SPEED_HINT", { step = 0.5, decimals = 1 }),
            number("health.heartRate.fatigue", 0, 80, "UI_ADMIN_APPSET_HR_FATIGUE", "UI_ADMIN_APPSET_HR_FATIGUE_HINT", { unit = "bpm" }),
            number("health.heartRate.injured", 0, 80, "UI_ADMIN_APPSET_HR_INJURED", "UI_ADMIN_APPSET_HR_INJURED_HINT", { unit = "bpm" }),
            number("health.heartRate.max", 100, 230, "UI_ADMIN_APPSET_HR_MAX", nil, { unit = "bpm" }),
        } },

        { group = "money", icon = "wallet", title = "UI_ADMIN_APPSET_MONEY", desc = "UI_ADMIN_APPSET_MONEY_DESC", fields = {
            number("money.maxTransfer", 1, 1000000000, "UI_ADMIN_APPSET_MONEY_MAX", "UI_ADMIN_APPSET_MONEY_MAX_HINT", { step = 1000 }),
        } },

        { group = "appMarket", icon = "store", title = "UI_ADMIN_APPSET_MARKET", desc = "UI_ADMIN_APPSET_MARKET_DESC", fields = {
            switch("appMarket.reviewsEnabled", "UI_ADMIN_APPSET_MARKET_REVIEWS", "UI_ADMIN_APPSET_MARKET_REVIEWS_HINT"),
            number("appMarket.reviewMaxLength", 10, 255, "UI_ADMIN_APPSET_MARKET_LENGTH", nil, { showIf = REVIEWS_ON }),
        } },

        { group = "garage", icon = "car", title = "UI_ADMIN_APPSET_GARAGE", desc = "UI_ADMIN_APPSET_GARAGE_DESC", fields = {
            switch("garage.useTgiannRealparking", "UI_ADMIN_APPSET_GARAGE_REALPARKING", "UI_ADMIN_APPSET_GARAGE_REALPARKING_HINT"),
            { widget = "select", path = "garage.keys", label = "UI_ADMIN_APPSET_GARAGE_KEYS", hint = "UI_ADMIN_APPSET_GARAGE_KEYS_HINT", options = {
                { value = "auto", label = "UI_ADMIN_APPSET_GARAGE_KEYS_AUTO" },
                { value = "tgiann-hotwire", label = "tgiann-hotwire" },
                { value = "qbx_vehiclekeys", label = "qbx_vehiclekeys" },
                { value = "qb-vehiclekeys", label = "qb-vehiclekeys" },
                { value = "wasabi_carlock", label = "wasabi_carlock" },
                { value = "none", label = "UI_ADMIN_APPSET_GARAGE_KEYS_NONE" },
            } },
        } },
        { group = "garage", icon = "truck", title = "UI_ADMIN_APPSET_VALET", desc = "UI_ADMIN_APPSET_VALET_DESC", fields = {
            switch("garage.valet.enabled", "UI_ADMIN_APPSET_VALET_ACTIVE"),
            number("garage.valet.basePrice", 0, 10000000, "UI_ADMIN_APPSET_VALET_PRICE", "UI_ADMIN_APPSET_VALET_PRICE_HINT", { showIf = VALET_ON }),
            number("garage.valet.perKm", 0, 1000000, "UI_ADMIN_APPSET_VALET_KM", "UI_ADMIN_APPSET_VALET_KM_HINT", { showIf = VALET_ON }),
            number("garage.valet.maxDistance", 0, 20000, "UI_ADMIN_APPSET_VALET_DISTANCE", "UI_ADMIN_APPSET_VALET_DISTANCE_HINT", { unit = "m", step = 100, showIf = VALET_ON }),
            number("garage.valet.cooldownSeconds", 0, 3600, "UI_ADMIN_APPSET_VALET_COOLDOWN", nil, { unit = "UI_ADMIN_UNIT_SECONDS", showIf = VALET_ON }),
            PhoneAdmin.ring("garage.valet.spawnDistanceMin", "UI_ADMIN_APPSET_VALET_SPAWN_MIN", "UI_ADMIN_APPSET_VALET_SPAWN_HINT", 10, 200, VALET_ON),
            PhoneAdmin.ring("garage.valet.spawnDistanceMax", "UI_ADMIN_APPSET_VALET_SPAWN_MAX", nil, 10, 200, VALET_ON),
            switch("garage.valet.allowImpounded", "UI_ADMIN_APPSET_VALET_IMPOUND", "UI_ADMIN_APPSET_VALET_IMPOUND_HINT", VALET_ON),
            switch("garage.valet.allowShared", "UI_ADMIN_APPSET_VALET_SHARED", "UI_ADMIN_APPSET_VALET_SHARED_HINT", VALET_ON),
        } },
        { group = "garage", icon = "key", title = "UI_ADMIN_APPSET_REMOTE", desc = "UI_ADMIN_APPSET_REMOTE_DESC", fields = {
            switch("garage.remote.enabled", "UI_ADMIN_APPSET_REMOTE_ACTIVE"),
            PhoneAdmin.ring("garage.remote.range", "UI_ADMIN_APPSET_REMOTE_RANGE", "UI_ADMIN_APPSET_REMOTE_RANGE_HINT", 5, 150, REMOTE_ON),
            switch("garage.remote.actions.lock", "UI_ADMIN_APPSET_REMOTE_LOCK", nil, REMOTE_ON),
            switch("garage.remote.actions.lights", "UI_ADMIN_APPSET_REMOTE_LIGHTS", nil, REMOTE_ON),
            switch("garage.remote.actions.engine", "UI_ADMIN_APPSET_REMOTE_ENGINE", nil, REMOTE_ON),
            { widget = "text", path = "garage.remote.lockSound.name", max = 64, mono = true, label = "UI_ADMIN_APPSET_REMOTE_SOUND", hint = "UI_ADMIN_APPSET_REMOTE_SOUND_HINT", showIf = LOCK_ON },
            { widget = "number", path = "garage.remote.lockSound.volume", min = 0, max = 1, step = 0.05, decimals = 2, label = "UI_ADMIN_CALLS_SOUND_VOLUME", showIf = LOCK_ON },
            number("garage.remote.lockSound.maxDistance", 1, 50, "UI_ADMIN_APPSET_REMOTE_SOUND_RANGE", nil, { unit = "m", step = 0.5, decimals = 1, showIf = LOCK_ON }),
        } },

        { group = "socialAuth", icon = "key", title = "UI_ADMIN_APPSET_CODES", desc = "UI_ADMIN_APPSET_CODES_DESC", fields = {
            number("socialAuth.codeTtlMinutes", 1, 120, "UI_ADMIN_APPSET_CODES_TTL", nil, MINUTES),
            number("socialAuth.maxTries", 1, 20, "UI_ADMIN_APPSET_CODES_TRIES", "UI_ADMIN_APPSET_CODES_TRIES_HINT"),
            number("socialAuth.resendSeconds", 0, 3600, "UI_ADMIN_APPSET_CODES_RESEND", "UI_ADMIN_APPSET_CODES_RESEND_HINT", SECONDS),
            number("socialAuth.maxPerHour", 1, 50, "UI_ADMIN_APPSET_CODES_HOUR", "UI_ADMIN_APPSET_CODES_HOUR_HINT"),
        } },
    },
})
