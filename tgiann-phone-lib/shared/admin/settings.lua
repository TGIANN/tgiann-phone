-- Settings of this lib in the phone admin panel (/phoneadmin; this lib runs the panel, tgiann-phone and
-- tgiann-phone-apps add their tabs to it). Every section is config.<section> (adminPanel/live.lua): code reads
-- config.camera, config.weather, config.socialAuth, config.reportModeration and config.admin as before.

---@class (exact) PhoneLibAdminSchemaParts
---@field files table<string, PhoneAdminFileSchema>
---@field tabs table[]
---@field options table<string, { value: any, label?: string, text?: string }[]>
---@type PhoneLibAdminSchemaParts
PhoneLibPanel = { files = {}, tabs = {}, options = {} }

local BOOL = { type = "bool" }
local OFFSET = { type = "vec3", limit = 1 }

---@param min number
---@param max number
---@return table
local function int(min, max) return { type = "number", min = min, max = max, integer = true } end

---@param min number
---@param max number
---@return table
local function num(min, max) return { type = "number", min = min, max = max } end

-- ------------------------------------------------------------------------------------------------ camera and weather
PhoneLibPanel.files.settings = {
    kind = "settings",
    path = "data/settings.json",
    sync = "all",
    defaults = {
        -- Phone camera of video calls and camera apps (tgiann-phone Camera app, tgiann-phone-apps calls on any phone)
        camera = {
            dragSensitivity = 1.0, -- How fast dragging on the picture turns the camera
            invertX = false,
            invertY = false,
            -- Lens spots, in meters. The view always turns with the player
            lens = {
                -- Front lens (selfie): sits at the phone in the hand and looks back at the face
                front = {
                    lift = 0.15,      -- Up from the phone
                    pull = 0.08,      -- From the phone toward the face
                    side = 0.0,       -- Sideways from the phone (+ = the player's right)
                    aimHeight = 0.05, -- The lens aims this far above the head
                    -- Used while there is no phone prop in the hand: the lens sits on a ped bone instead
                    fallback = {
                        bone = 57005, -- right hand
                        offset = { x = 0.0, y = 0.15, z = 0.4 },
                    },
                },
                -- Back lens: in front of the player, looking ahead
                back = {
                    forward = 0.4,
                    height = 0.6,
                    side = 0.0,
                    aimDistance = 4.5,
                    turnSpeed = 4.0,
                    hideSelf = true,
                },
            },
            -- Tripod button of the camera pages
            tripod = {
                active = true,
                maxDistance = 15.0,
                prop = "tgiann_phone_tripod", -- false = nothing stands there
                propBack = 0.0,
                propHeading = 180.0,
            },
            -- Selfie stick button of the front lens (drawn by tgiann-phone with its phone prop)
            selfieStick = {
                active = true,
            },
        },
        -- Weather shown by the phone (home widget, story stickers)
        weather = {
            temperatureUnit = "C",
        },
    },
    sections = {
        camera = { type = "object", fields = {
            dragSensitivity = num(0.1, 5),
            invertX = BOOL,
            invertY = BOOL,
            lens = { type = "object", fields = {
                front = { type = "object", fields = {
                    lift = num(-0.5, 1),
                    pull = num(0, 1),
                    side = num(-0.5, 0.5),
                    aimHeight = num(-0.5, 0.5),
                    fallback = { type = "object", fields = {
                        bone = int(0, 65535),
                        offset = OFFSET,
                    } },
                } },
                back = { type = "object", fields = {
                    forward = num(0, 3),
                    height = num(-1, 2),
                    side = num(-1.5, 1.5),
                    aimDistance = num(0.5, 20),
                    turnSpeed = num(0.5, 20),
                    hideSelf = BOOL,
                } },
            } },
            tripod = { type = "object", fields = {
                active = BOOL,
                maxDistance = num(2, 100),
                prop = { type = "name", max = 64, allowFalse = true },
                propBack = num(0, 3),
                propHeading = num(-360, 360),
            } },
            selfieStick = { type = "object", fields = {
                active = BOOL,
            } },
        } },
        weather = { type = "object", fields = {
            temperatureUnit = { type = "enum", values = { "C", "F" } },
        } },
    },
}

-- ------------------------------------------------------------------------------------------------ server only
local APPS = {
    { "kiwitter", "Kiwitter" }, { "instaframe", "InstaFrame" }, { "tiktak", "Tiktak" }, { "snapmessage", "SnapMessage" },
    { "flare", "Flare" }, { "shade", "Shade" }, { "askme", "Ask.me" }, { "onlyfancy", "OnlyFancy" }, { "bazaar", "Bazaar" },
    { "dostream", "DoStream" },
}
PhoneLibPanel.options.moderationApps = {}
local appIds = {}
for i, entry in ipairs(APPS) do
    appIds[i] = entry[1]
    PhoneLibPanel.options.moderationApps[i] = { value = entry[1], label = "UI_ADMIN_LIB_APP_" .. entry[1]:upper() }
end

local DELETE_POST = { type = "object", fields = { enabled = BOOL, reports = int(1, 1000) } }
local BAN_ACCOUNT = { type = "object", fields = {
    enabled = BOOL,
    reports = int(1, 1000),
    permanent = BOOL,
    days = int(1, 365),
    purgePosts = BOOL,
    reason = { type = "text", max = 120 },
} }

PhoneLibPanel.files.server = {
    kind = "settings",
    path = "data/server.json",
    sync = "admin",
    defaults = {
        -- E-mail / SMS verification codes of social app accounts (an app can override them)
        socialAuth = {
            codeTtlMinutes = 10,
            maxTries = 5,
            resendSeconds = 60,
            maxPerHour = 5,
        },
        -- Automatic actions when different people keep reporting the same thing. Off by default
        reportModeration = {
            by = "Auto moderation",
            deletePost = { enabled = false, reports = 10 },
            banAccount = { enabled = false, reports = 25, permanent = false, days = 7, purgePosts = false, reason = "Too many reports from other players" },
            -- rows { app, deletePost, banAccount }: the app uses these rules instead of the ones above
            apps = {},
        },
        -- The "waiting work" notice an admin gets after loading in (config.admin.command stays in configs/config.lua)
        admin = {
            noticeDelay = 5000,
        },
    },
    sections = {
        socialAuth = { type = "object", fields = {
            codeTtlMinutes = int(1, 1440),
            maxTries = int(1, 50),
            resendSeconds = int(0, 3600),
            maxPerHour = int(1, 100),
        } },
        reportModeration = { type = "object", fields = {
            by = { type = "text", max = 40 },
            deletePost = DELETE_POST,
            banAccount = BAN_ACCOUNT,
            apps = { type = "list", max = #APPS, unique = "app", of = { type = "object", fields = {
                app = { type = "enum", values = appIds },
                deletePost = DELETE_POST,
                banAccount = BAN_ACCOUNT,
            } } },
        } },
        admin = { type = "object", fields = {
            noticeDelay = int(0, 60000),
        } },
    },
}

PhoneAdminLive(PhoneLibPanel.files, "settings")
PhoneAdminLive(PhoneLibPanel.files, "server")

-- ------------------------------------------------------------------------------------------------ tabs
local TRIPOD_ON = { path = "camera.tripod.active", equals = true }
local PROP_ON = { path = "camera.tripod.prop", notEquals = false, ["and"] = TRIPOD_ON }
local XYZ = { { key = "x", label = "X" }, { key = "y", label = "Y" }, { key = "z", label = "Z" } }

---`opts`: extra field keys (unit, step, decimals, advanced, showIf).
---@param path string
---@param min number
---@param max number
---@param label string
---@param hint? string
---@param opts? table<string, any>
---@return table
local function number(path, min, max, label, hint, opts)
    ---@type table<string, any>
    local field = { widget = "number", path = path, min = min, max = max, label = label, hint = hint }
    for k, v in pairs(opts or {}) do field[k] = v end
    return field
end

local METERS = { unit = "m", step = 0.01, decimals = 2, advanced = true }

PhoneLibPanel.tabs[#PhoneLibPanel.tabs + 1] = {
    id = "libCamera",
    file = "settings",
    icon = "camera",
    label = "UI_ADMIN_LIB_CAMERA",
    desc = "UI_ADMIN_LIB_CAMERA_DESC",
    cards = {
        { icon = "hand-pointer", title = "UI_ADMIN_LIB_CAM_LOOK", desc = "UI_ADMIN_LIB_CAM_LOOK_DESC", fields = {
            number("camera.dragSensitivity", 0.1, 5, "UI_ADMIN_LIB_CAM_DRAG", "UI_ADMIN_LIB_CAM_DRAG_HINT", { step = 0.1, decimals = 1 }),
            { widget = "switch", path = "camera.invertX", label = "UI_ADMIN_LIB_CAM_INVERT_X", hint = "UI_ADMIN_LIB_CAM_INVERT_X_HINT" },
            { widget = "switch", path = "camera.invertY", label = "UI_ADMIN_LIB_CAM_INVERT_Y", hint = "UI_ADMIN_LIB_CAM_INVERT_Y_HINT" },
        } },
        { icon = "face-smile", title = "UI_ADMIN_LIB_CAM_FRONT", desc = "UI_ADMIN_LIB_CAM_FRONT_DESC", fields = {
            { widget = "worldEdit", path = "camera.lens.front", tool = "lensFront", button = "UI_ADMIN_LIB_CAM_ADJUST", label = "UI_ADMIN_LIB_CAM_SPOT", hint = "UI_ADMIN_LIB_CAM_FRONT_SPOT_HINT" },
            number("camera.lens.front.lift", -0.5, 1, "UI_ADMIN_LIB_CAM_LIFT", "UI_ADMIN_LIB_CAM_LIFT_HINT", METERS),
            number("camera.lens.front.pull", 0, 1, "UI_ADMIN_LIB_CAM_PULL", "UI_ADMIN_LIB_CAM_PULL_HINT", METERS),
            number("camera.lens.front.side", -0.5, 0.5, "UI_ADMIN_LIB_CAM_SIDE", "UI_ADMIN_LIB_CAM_SIDE_HINT", METERS),
            number("camera.lens.front.aimHeight", -0.5, 0.5, "UI_ADMIN_LIB_CAM_AIM_HEIGHT", "UI_ADMIN_LIB_CAM_AIM_HEIGHT_HINT", METERS),
            { widget = "worldEdit", path = "camera.lens.front.fallback.bone", tool = "bone", button = "UI_ADMIN_LIB_CAM_BONE_PICK", label = "UI_ADMIN_LIB_CAM_FALLBACK_BONE", hint = "UI_ADMIN_LIB_CAM_FALLBACK_BONE_HINT", advanced = true },
            { widget = "vec", path = "camera.lens.front.fallback.offset", axes = XYZ, step = 0.01, decimals = 2, unit = "m", limit = 1, label = "UI_ADMIN_LIB_CAM_FALLBACK_OFFSET", hint = "UI_ADMIN_LIB_CAM_FALLBACK_OFFSET_HINT", advanced = true },
        } },
        { icon = "camera", title = "UI_ADMIN_LIB_CAM_BACK", desc = "UI_ADMIN_LIB_CAM_BACK_DESC", fields = {
            { widget = "worldEdit", path = "camera.lens.back", tool = "lensBack", button = "UI_ADMIN_LIB_CAM_ADJUST", label = "UI_ADMIN_LIB_CAM_SPOT", hint = "UI_ADMIN_LIB_CAM_BACK_SPOT_HINT" },
            number("camera.lens.back.turnSpeed", 0.5, 20, "UI_ADMIN_LIB_CAM_TURN", "UI_ADMIN_LIB_CAM_TURN_HINT", { step = 0.5, decimals = 1 }),
            { widget = "switch", path = "camera.lens.back.hideSelf", label = "UI_ADMIN_LIB_CAM_HIDE_SELF", hint = "UI_ADMIN_LIB_CAM_HIDE_SELF_HINT" },
            number("camera.lens.back.forward", 0, 3, "UI_ADMIN_LIB_CAM_FORWARD", nil, METERS),
            number("camera.lens.back.height", -1, 2, "UI_ADMIN_LIB_CAM_HEIGHT", nil, METERS),
            number("camera.lens.back.side", -1.5, 1.5, "UI_ADMIN_LIB_CAM_SIDE", "UI_ADMIN_LIB_CAM_SIDE_HINT", METERS),
            number("camera.lens.back.aimDistance", 0.5, 20, "UI_ADMIN_LIB_CAM_AIM_DISTANCE", "UI_ADMIN_LIB_CAM_AIM_DISTANCE_HINT", { unit = "m", step = 0.5, decimals = 1, advanced = true }),
        } },
        { icon = "video", title = "UI_ADMIN_LIB_CAM_TRIPOD", desc = "UI_ADMIN_LIB_CAM_TRIPOD_DESC", fields = {
            { widget = "switch", path = "camera.tripod.active", label = "UI_ADMIN_LIB_CAM_TRIPOD_ON", hint = "UI_ADMIN_LIB_CAM_TRIPOD_ON_HINT" },
            { widget = "worldEdit", path = "camera.tripod.maxDistance", tool = "ring", button = "UI_ADMIN_LIB_RING", label = "UI_ADMIN_LIB_CAM_TRIPOD_DISTANCE", hint = "UI_ADMIN_LIB_CAM_TRIPOD_DISTANCE_HINT", showIf = TRIPOD_ON,
              number = { min = 2, max = 100, step = 0.5, decimals = 1, unit = "m" } },
            { widget = "switch", path = "camera.tripod.prop", on = "tgiann_phone_tripod", off = false, label = "UI_ADMIN_LIB_CAM_TRIPOD_PROP_ON", hint = "UI_ADMIN_LIB_CAM_TRIPOD_PROP_ON_HINT", showIf = TRIPOD_ON },
            { widget = "text", path = "camera.tripod.prop", max = 64, mono = true, label = "UI_ADMIN_LIB_CAM_TRIPOD_MODEL", showIf = PROP_ON },
            { widget = "worldEdit", path = "camera.tripod", tool = "tripodProp", button = "UI_ADMIN_LIB_CAM_ADJUST", label = "UI_ADMIN_LIB_CAM_TRIPOD_PLACE", hint = "UI_ADMIN_LIB_CAM_TRIPOD_PLACE_HINT", showIf = PROP_ON },
            number("camera.tripod.propBack", 0, 3, "UI_ADMIN_LIB_CAM_TRIPOD_BACK", nil, { unit = "m", step = 0.05, decimals = 2, advanced = true, showIf = PROP_ON }),
            number("camera.tripod.propHeading", -360, 360, "UI_ADMIN_LIB_CAM_TRIPOD_HEADING", nil, { unit = "°", step = 5, decimals = 0, advanced = true, showIf = PROP_ON }),
        } },
        { icon = "hand-holding", title = "UI_ADMIN_LIB_CAM_STICK", desc = "UI_ADMIN_LIB_CAM_STICK_DESC", fields = {
            { widget = "switch", path = "camera.selfieStick.active", label = "UI_ADMIN_LIB_CAM_STICK_ON", hint = "UI_ADMIN_LIB_CAM_STICK_ON_HINT" },
        } },
        { icon = "umbrella-beach", title = "UI_ADMIN_LIB_WEATHER", desc = "UI_ADMIN_LIB_WEATHER_DESC", fields = {
            { widget = "select", path = "weather.temperatureUnit", label = "UI_ADMIN_LIB_WEATHER_UNIT", options = {
                { value = "C", label = "UI_ADMIN_LIB_WEATHER_C" },
                { value = "F", label = "UI_ADMIN_LIB_WEATHER_F" },
            } },
        } },
    },
}

local DELETE_ON = { path = "deletePost.enabled", equals = true }
local BAN_ON = { path = "banAccount.enabled", equals = true }
local BAN_DAYS = { path = "banAccount.permanent", equals = false, ["and"] = BAN_ON }

---Rule fields of auto moderation, under `base` ("reportModeration." or "" inside a per-app row).
---@param base string
---@return table[]
local function ruleFields(base)
    ---@param cond { path: string, equals: any, ["and"]?: { path: string, equals: any } }
    ---@return table
    local function at(cond)
        ---@type { path: string, equals: any, ["and"]?: { path: string, equals: any } }
        local out = { path = base .. cond.path, equals = cond.equals }
        if cond["and"] then out["and"] = { path = base .. cond["and"].path, equals = cond["and"].equals } end
        return out
    end
    return {
        { widget = "switch", path = base .. "deletePost.enabled", label = "UI_ADMIN_LIB_MOD_DELETE", hint = "UI_ADMIN_LIB_MOD_DELETE_HINT" },
        number(base .. "deletePost.reports", 1, 1000, "UI_ADMIN_LIB_MOD_REPORTS", "UI_ADMIN_LIB_MOD_REPORTS_HINT", { integer = true, showIf = at(DELETE_ON) }),
        { widget = "switch", path = base .. "banAccount.enabled", label = "UI_ADMIN_LIB_MOD_BAN", hint = "UI_ADMIN_LIB_MOD_BAN_HINT" },
        number(base .. "banAccount.reports", 1, 1000, "UI_ADMIN_LIB_MOD_REPORTS", "UI_ADMIN_LIB_MOD_BAN_REPORTS_HINT", { integer = true, showIf = at(BAN_ON) }),
        { widget = "switch", path = base .. "banAccount.permanent", label = "UI_ADMIN_LIB_MOD_PERMANENT", showIf = at(BAN_ON) },
        number(base .. "banAccount.days", 1, 365, "UI_ADMIN_LIB_MOD_DAYS", nil, { integer = true, unit = "UI_ADMIN_LIB_UNIT_DAYS", showIf = at(BAN_DAYS) }),
        { widget = "switch", path = base .. "banAccount.purgePosts", label = "UI_ADMIN_LIB_MOD_PURGE", hint = "UI_ADMIN_LIB_MOD_PURGE_HINT", showIf = at(BAN_ON) },
        { widget = "text", path = base .. "banAccount.reason", max = 120, label = "UI_ADMIN_LIB_MOD_REASON", hint = "UI_ADMIN_LIB_MOD_REASON_HINT", showIf = at(BAN_ON) },
    }
end

local appRules = ruleFields("")

PhoneLibPanel.tabs[#PhoneLibPanel.tabs + 1] = {
    id = "libSocial",
    file = "server",
    icon = "shield",
    label = "UI_ADMIN_LIB_SOCIAL",
    desc = "UI_ADMIN_LIB_SOCIAL_DESC",
    cards = {
        { icon = "gavel", title = "UI_ADMIN_LIB_MOD", desc = "UI_ADMIN_LIB_MOD_DESC", fields = ruleFields("reportModeration.") },
        { icon = "list-check", title = "UI_ADMIN_LIB_MOD_APPS", desc = "UI_ADMIN_LIB_MOD_APPS_DESC", fields = {
            { widget = "list", path = "reportModeration.apps", max = #APPS, unique = "app", addLabel = "UI_ADMIN_LIB_MOD_APP_ADD", empty = "UI_ADMIN_LIB_MOD_APPS_EMPTY",
              -- unique = "app": Add asks which app first, then its rules open
              newRow = { deletePost = { enabled = false, reports = 10 }, banAccount = { enabled = false, reports = 25, permanent = false, days = 7, purgePosts = false, reason = "Too many reports from other players" } },
              rows = { { widget = "select", path = "app", label = "UI_ADMIN_LIB_MOD_APP", options = PhoneLibPanel.options.moderationApps } },
              rowTitle = { lang = "UI_ADMIN_LIB_APP_{app|upper}" },
              detail = { title = { lang = "UI_ADMIN_LIB_APP_{app|upper}" }, cards = {
                  { icon = "gavel", title = "UI_ADMIN_LIB_MOD", fields = appRules },
              } } },
            { widget = "text", path = "reportModeration.by", max = 40, label = "UI_ADMIN_LIB_MOD_BY", hint = "UI_ADMIN_LIB_MOD_BY_HINT" },
        } },
        { icon = "key", title = "UI_ADMIN_LIB_AUTH", desc = "UI_ADMIN_LIB_AUTH_DESC", fields = {
            number("socialAuth.codeTtlMinutes", 1, 1440, "UI_ADMIN_LIB_AUTH_TTL", nil, { integer = true, unit = "UI_ADMIN_LIB_UNIT_MIN" }),
            number("socialAuth.maxTries", 1, 50, "UI_ADMIN_LIB_AUTH_TRIES", "UI_ADMIN_LIB_AUTH_TRIES_HINT", { integer = true }),
            number("socialAuth.resendSeconds", 0, 3600, "UI_ADMIN_LIB_AUTH_RESEND", "UI_ADMIN_LIB_AUTH_RESEND_HINT", { integer = true, unit = "UI_ADMIN_LIB_UNIT_S" }),
            number("socialAuth.maxPerHour", 1, 100, "UI_ADMIN_LIB_AUTH_HOURLY", "UI_ADMIN_LIB_AUTH_HOURLY_HINT", { integer = true }),
        } },
        { icon = "bell", title = "UI_ADMIN_LIB_NOTICE", desc = "UI_ADMIN_LIB_NOTICE_DESC", fields = {
            number("admin.noticeDelay", 0, 60000, "UI_ADMIN_LIB_NOTICE_DELAY", "UI_ADMIN_LIB_NOTICE_DELAY_HINT", { integer = true, step = 500, unit = "ms" }),
        } },
    },
}
