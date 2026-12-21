-- Phone in hand in the admin panel (data/animations.json, every player reads it): the phone prop, the GTA
-- "cellphone@" animation sets, the poses of every phone state and when the phone leaves the hand. The section is
-- config.animations (shared/admin/live.lua), read by client/animations.lua.

local BOOL = { type = "bool" }
local DICT = { type = "name", max = 64 }
local BASE = { type = "name", max = 64 }
-- a step of a pose ("" = no clip for that step)
local CLIP = { type = "text", min = 0, max = 64 }
local OFFSET = { type = "vec3", limit = 1 }
local ROTATION = { type = "vec3", limit = 360 }

---@type integer[]
local CLASSES = {}
PhoneAdmin.options.vehicleClasses = {}
for class = 0, 22 do
    CLASSES[#CLASSES + 1] = class
    PhoneAdmin.options.vehicleClasses[#PhoneAdmin.options.vehicleClasses + 1] = { value = class, label = "UI_ADMIN_ANIM_CLASS_" .. class }
end

local DICT_KEYS = { "onFoot", "female", "stealth", "firstPerson", "driver", "driverFirstPerson", "passenger" }
---@type table<string, typeof DICT>
local dictFields = {}
for _, key in ipairs(DICT_KEYS) do dictFields[key] = DICT end

---`extra`: more fields of the pose.
---@param extra? table<string, any>
---@return table
local function pose(extra)
    ---@type table<string, any>
    local fields = { enter = CLIP, base = BASE, exit = CLIP, fromText = CLIP, toText = CLIP }
    for k, v in pairs(extra or {}) do fields[k] = v end
    return { type = "object", fields = fields }
end

PhoneAdmin.files.animations = {
    kind = "settings",
    path = "data/animations.json",
    sync = "all",
    defaults = {
        animations = {
            active = true,
            inVehicle = true,
            blend = 3.0,
            checkInterval = 500,
            prop = {
                active = true,
                model = "tgiann_phone",
                openModel = "tgiann_phone_open",
                bone = 28422,
                offset = { x = 0.0, y = 0.0, z = 0.0 },
                rotation = { x = 0.0, y = 0.0, z = 0.0 },
                openOffset = { x = 0.0, y = -0.005, z = 0.0 },
                openRotation = { x = 0.0, y = 0.0, z = 18.0 },
                -- the selfie stick in the hand (camera stick button), on the same bone; the phone sits at its end
                stickOffset = { x = 0.0, y = 0.0, z = 0.0 },
                stickRotation = { x = 0.0, y = 0.0, z = 0.0 },
                itemModels = {},
            },
            dicts = {
                onFoot = "cellphone@",
                female = "cellphone@female",
                stealth = "cellphone@stealth",
                firstPerson = "cellphone@first_person",
                driver = "cellphone@in_car@ds",
                driverFirstPerson = "cellphone@in_car@ds@first_person",
                passenger = "cellphone@in_car@ps",
            },
            text = { enter = "cellphone_text_in", base = "cellphone_text_read_base", exit = "cellphone_text_out", fromText = "", toText = "" },
            typing = { enter = "", base = "cellphone_text_read_base", exit = "", fromText = "", toText = "" },
            call = { enter = "cellphone_call_in", base = "cellphone_call_listen_base", exit = "cellphone_call_out", fromText = "cellphone_text_to_call", toText = "cellphone_call_to_text" },
            speaker = { enter = "", base = "cellphone_text_read_base", exit = "", fromText = "", toText = "" },
            landscape = { enter = "", base = "cellphone_horizontal_base", exit = "cellphone_horizontal_exit", fromText = "cellphone_horizontal_intro", toText = "cellphone_horizontal_outro" },
            selfie = { dict = "cellphone@self", enter = "selfie_in", base = "selfie", exit = "selfie_out", fromText = "selfie_in_from_text", toText = "selfie_out_to_text" },
            photo = { enter = "", base = "cellphone_photo_idle", exit = "", fromText = "cellphone_photo_ent", toText = "cellphone_photo_exit" },
            hideWhen = { swimming = true, ragdoll = true, falling = true, cuffed = true, aiming = true, scenario = true, vehicleClasses = { 8, 13 } },
        },
    },
    sections = {
        animations = { type = "object", fields = {
            active = BOOL,
            inVehicle = BOOL,
            blend = { type = "number", min = 1, max = 16 },
            checkInterval = { type = "number", min = 100, max = 5000, integer = true },
            prop = { type = "object", fields = {
                active = BOOL,
                model = { type = "name", max = 64 },
                openModel = { type = "name", max = 64 },
                bone = { type = "number", min = 0, max = 65535, integer = true },
                offset = OFFSET,
                rotation = ROTATION,
                openOffset = OFFSET,
                openRotation = ROTATION,
                stickOffset = OFFSET,
                stickRotation = ROTATION,
                itemModels = { type = "list", max = 50, unique = "item", of = { type = "object", fields = { item = { type = "name", max = 64 }, model = { type = "name", max = 64 } } } },
            } },
            dicts = { type = "object", fields = dictFields },
            text = pose(),
            typing = pose(),
            call = pose(),
            speaker = pose(),
            landscape = pose(),
            selfie = pose({ dict = DICT }),
            photo = pose(),
            hideWhen = { type = "object", fields = {
                swimming = BOOL, ragdoll = BOOL, falling = BOOL, cuffed = BOOL, aiming = BOOL, scenario = BOOL,
                vehicleClasses = { type = "list", max = #CLASSES, of = { type = "enum", values = CLASSES } },
            } },
        } },
    },
}

AdminLive.live("animations")

local XYZ = { { key = "x", label = "X" }, { key = "y", label = "Y" }, { key = "z", label = "Z" } }
local ON = { path = "animations.active", equals = true }
local PROP_ON = { path = "animations.prop.active", equals = true }

---@param path string
---@param label string
---@param unit string
---@param limit number
---@param step number
---@return table
local function vec(path, label, unit, limit, step)
    return { widget = "vec", path = path, axes = XYZ, step = step, decimals = unit == "m" and 3 or 1, unit = unit, limit = limit, label = label, advanced = true, showIf = PROP_ON }
end

---@param path string
---@param label string
---@param hint? string
---@return table
local function clip(path, label, hint)
    return { widget = "text", path = path, max = 64, mono = true, label = label, hint = hint }
end

---Clip fields of one pose: the looped clip, then the steps it has.
---@param key string
---@param steps string[]
---@return table[]
local function poseFields(key, steps)
    local fields = { clip("animations." .. key .. ".base", "UI_ADMIN_ANIM_BASE", "UI_ADMIN_ANIM_BASE_HINT") }
    for _, step in ipairs(steps) do
        fields[#fields + 1] = clip("animations." .. key .. "." .. step, "UI_ADMIN_ANIM_STEP_" .. step:upper(), "UI_ADMIN_ANIM_STEP_HINT")
    end
    return fields
end

local ALL_STEPS = { "enter", "exit", "fromText", "toText" }

local dictCardFields = {}
for _, key in ipairs(DICT_KEYS) do
    dictCardFields[#dictCardFields + 1] = { widget = "text", path = "animations.dicts." .. key, max = 64, mono = true, label = "UI_ADMIN_ANIM_DICT_" .. key:upper() }
end

local selfieFields = poseFields("selfie", ALL_STEPS)
table.insert(selfieFields, 1, { widget = "text", path = "animations.selfie.dict", max = 64, mono = true, label = "UI_ADMIN_ANIM_SELFIE_DICT", hint = "UI_ADMIN_ANIM_SELFIE_DICT_HINT" })

PhoneAdmin.tab(9, {
    id = "animations",
    file = "animations",
    icon = "hand",
    label = "UI_ADMIN_MODULE_ANIM",
    desc = "UI_ADMIN_MODULE_ANIM_DESC",
    groups = {
        { id = "general", icon = "sliders", label = "UI_ADMIN_ANIM_GROUP_GENERAL" },
        { id = "prop", icon = "mobile-screen", label = "UI_ADMIN_ANIM_GROUP_PROP" },
        { id = "poses", icon = "person", label = "UI_ADMIN_ANIM_GROUP_POSES" },
        { id = "hide", icon = "eye-slash", label = "UI_ADMIN_ANIM_GROUP_HIDE" },
    },
    cards = {
        { group = "general", icon = "hand", title = "UI_ADMIN_ANIM_GENERAL", desc = "UI_ADMIN_ANIM_GENERAL_DESC", fields = {
            { widget = "switch", path = "animations.active", label = "UI_ADMIN_ANIM_ACTIVE", hint = "UI_ADMIN_ANIM_ACTIVE_HINT" },
            { widget = "switch", path = "animations.inVehicle", label = "UI_ADMIN_ANIM_VEHICLE", hint = "UI_ADMIN_ANIM_VEHICLE_HINT", showIf = ON },
            { widget = "number", path = "animations.blend", min = 1, max = 16, step = 0.5, decimals = 1, label = "UI_ADMIN_ANIM_BLEND", hint = "UI_ADMIN_ANIM_BLEND_HINT", showIf = ON },
            { widget = "number", path = "animations.checkInterval", min = 100, max = 5000, step = 100, integer = true, unit = "ms", label = "UI_ADMIN_ANIM_CHECK", hint = "UI_ADMIN_ANIM_CHECK_HINT", showIf = ON },
        } },

        { group = "prop", icon = "mobile-screen", title = "UI_ADMIN_ANIM_PROP", desc = "UI_ADMIN_ANIM_PROP_DESC", showIf = ON, fields = {
            { widget = "switch", path = "animations.prop.active", label = "UI_ADMIN_ANIM_PROP_ACTIVE", hint = "UI_ADMIN_ANIM_PROP_ACTIVE_HINT" },
            { widget = "text", path = "animations.prop.model", max = 64, mono = true, label = "UI_ADMIN_ANIM_PROP_MODEL", hint = "UI_ADMIN_ANIM_PROP_MODEL_HINT", showIf = PROP_ON },
            { widget = "worldEdit", path = "animations.prop", tool = "phoneProp", button = "UI_ADMIN_ANIM_PROP_PLACE", label = "UI_ADMIN_ANIM_PROP_POS", hint = "UI_ADMIN_ANIM_PROP_POS_HINT", showIf = PROP_ON },
            vec("animations.prop.offset", "UI_ADMIN_ANIM_OFFSET", "m", 1, 0.005),
            vec("animations.prop.rotation", "UI_ADMIN_ANIM_ROTATION", "°", 360, 1),
            { widget = "worldEdit", path = "animations.prop.bone", tool = "bone", button = "UI_ADMIN_ANIM_BONE_PICK", label = "UI_ADMIN_ANIM_BONE", hint = "UI_ADMIN_ANIM_BONE_HINT", advanced = true, showIf = PROP_ON },
        } },
        { group = "prop", icon = "mobile-screen", title = "UI_ADMIN_ANIM_PROP_OPEN", desc = "UI_ADMIN_ANIM_PROP_OPEN_DESC", showIf = ON, fields = {
            { widget = "text", path = "animations.prop.openModel", max = 64, mono = true, label = "UI_ADMIN_ANIM_PROP_MODEL", showIf = PROP_ON },
            { widget = "worldEdit", path = "animations.prop", tool = "phonePropOpen", button = "UI_ADMIN_ANIM_PROP_PLACE", label = "UI_ADMIN_ANIM_PROP_POS", hint = "UI_ADMIN_ANIM_PROP_OPEN_POS_HINT", showIf = PROP_ON },
            vec("animations.prop.openOffset", "UI_ADMIN_ANIM_OFFSET", "m", 1, 0.005),
            vec("animations.prop.openRotation", "UI_ADMIN_ANIM_ROTATION", "°", 360, 1),
        } },
        { group = "prop", icon = "hand-holding", title = "UI_ADMIN_ANIM_STICK", desc = "UI_ADMIN_ANIM_STICK_DESC", showIf = ON, fields = {
            { widget = "worldEdit", path = "animations.prop", tool = "stickProp", button = "UI_ADMIN_ANIM_PROP_PLACE", label = "UI_ADMIN_ANIM_PROP_POS", hint = "UI_ADMIN_ANIM_STICK_POS_HINT", showIf = PROP_ON },
            vec("animations.prop.stickOffset", "UI_ADMIN_ANIM_OFFSET", "m", 1, 0.005),
            vec("animations.prop.stickRotation", "UI_ADMIN_ANIM_ROTATION", "°", 360, 1),
        } },
        { group = "prop", icon = "box-open", title = "UI_ADMIN_ANIM_ITEM_MODELS", desc = "UI_ADMIN_ANIM_ITEM_MODELS_DESC", showIf = ON, fields = {
            { widget = "list", path = "animations.prop.itemModels", addLabel = "UI_ADMIN_ANIM_ITEM_MODEL_ADD", empty = "UI_ADMIN_ANIM_ITEM_MODELS_EMPTY", max = 50,
              firstItem = "item", newRow = { item = "", model = "" },
              rows = {
                  { widget = "item", path = "item", label = "UI_ADMIN_ANIM_ITEM" },
                  { widget = "text", path = "model", max = 64, mono = true, label = "UI_ADMIN_ANIM_PROP_MODEL" },
              } },
        } },

        { group = "poses", icon = "layer-group", title = "UI_ADMIN_ANIM_DICTS", desc = "UI_ADMIN_ANIM_DICTS_DESC", showIf = ON, fields = dictCardFields },
        { group = "poses", icon = "mobile-screen", title = "UI_ADMIN_ANIM_POSE_TEXT", desc = "UI_ADMIN_ANIM_POSE_TEXT_DESC", showIf = ON, fields = poseFields("text", { "enter", "exit" }) },
        { group = "poses", icon = "keyboard", title = "UI_ADMIN_ANIM_POSE_TYPING", desc = "UI_ADMIN_ANIM_POSE_TYPING_DESC", showIf = ON, fields = poseFields("typing", {}) },
        { group = "poses", icon = "comment", title = "UI_ADMIN_ANIM_POSE_CALL", desc = "UI_ADMIN_ANIM_POSE_CALL_DESC", showIf = ON, fields = poseFields("call", ALL_STEPS) },
        { group = "poses", icon = "volume-high", title = "UI_ADMIN_ANIM_POSE_SPEAKER", desc = "UI_ADMIN_ANIM_POSE_SPEAKER_DESC", showIf = ON, fields = poseFields("speaker", {}) },
        { group = "poses", icon = "display", title = "UI_ADMIN_ANIM_POSE_LANDSCAPE", desc = "UI_ADMIN_ANIM_POSE_LANDSCAPE_DESC", showIf = ON, fields = poseFields("landscape", ALL_STEPS) },
        { group = "poses", icon = "face-smile", title = "UI_ADMIN_ANIM_POSE_SELFIE", desc = "UI_ADMIN_ANIM_POSE_SELFIE_DESC", showIf = ON, fields = selfieFields },
        { group = "poses", icon = "camera", title = "UI_ADMIN_ANIM_POSE_PHOTO", desc = "UI_ADMIN_ANIM_POSE_PHOTO_DESC", showIf = ON, fields = poseFields("photo", ALL_STEPS) },

        { group = "hide", icon = "eye-slash", title = "UI_ADMIN_ANIM_HIDE", desc = "UI_ADMIN_ANIM_HIDE_DESC", showIf = ON, fields = {
            { widget = "switch", path = "animations.hideWhen.swimming", label = "UI_ADMIN_ANIM_HIDE_SWIMMING" },
            { widget = "switch", path = "animations.hideWhen.ragdoll", label = "UI_ADMIN_ANIM_HIDE_RAGDOLL" },
            { widget = "switch", path = "animations.hideWhen.falling", label = "UI_ADMIN_ANIM_HIDE_FALLING" },
            { widget = "switch", path = "animations.hideWhen.cuffed", label = "UI_ADMIN_ANIM_HIDE_CUFFED", hint = "UI_ADMIN_ANIM_HIDE_CUFFED_HINT" },
            { widget = "switch", path = "animations.hideWhen.aiming", label = "UI_ADMIN_ANIM_HIDE_AIMING" },
            { widget = "switch", path = "animations.hideWhen.scenario", label = "UI_ADMIN_ANIM_HIDE_SCENARIO", hint = "UI_ADMIN_ANIM_HIDE_SCENARIO_HINT" },
            { widget = "checklist", path = "animations.hideWhen.vehicleClasses", source = "options:vehicleClasses", label = "UI_ADMIN_ANIM_HIDE_CLASSES", hint = "UI_ADMIN_ANIM_HIDE_CLASSES_HINT" },
        } },
    },
})
