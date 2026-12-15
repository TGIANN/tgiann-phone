-- Cell signal in the phone admin panel: towers and dead zones (data/signalTowers.json, data/signalZones.json) reach
-- every player as snapshot + deltas and client/signal.lua measures the bars from them. The map editor is a page of
-- this resource's UI (ui ?adminEmbed=signal) inside the tab; it edits through the "signal" action
-- (client/signal.lua -> server/signal.lua), never through panel patches. The settings are plain panel fields.
local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

local COORD = { type = "number", min = -20000, max = 20000 }
local HEIGHT = { type = "number", min = -1000, max = 3000 }
local LABEL = { type = "text", max = 40, optional = true }

PhoneAdmin.files.signal = {
    kind = "settings",
    path = "data/signal.json",
    sync = "all",
    defaults = {
        active = true, checkInterval = 2000, interiorPenalty = 1, fullRange = 500, maxRange = 1500,
        jammer = true, jammerRadius = 30, jammerDuration = 30, jammerPerPlayer = 1,
    },
    sections = {
        active = { type = "bool" },
        checkInterval = { type = "number", min = 500, max = 10000, integer = true },
        interiorPenalty = { type = "number", min = 0, max = 4, integer = true },
        -- ranges a new tower starts with
        fullRange = { type = "number", min = 50, max = 19950, integer = true },
        maxRange = { type = "number", min = 100, max = 20000, integer = true },
        -- the jammer item while tgiann-voice does not run (shared/jammer.lua)
        jammer = { type = "bool" },
        jammerRadius = { type = "number", min = 5, max = 500, integer = true },
        jammerDuration = { type = "number", min = 0, max = 1440, integer = true },
        jammerPerPlayer = { type = "number", min = 1, max = 20, integer = true },
    },
}

---@type { active: boolean, radius: number, duration: number, perPlayer: number }
config.jammer = { active = true, radius = 30, duration = 30, perPlayer = 1 }

-- config.signal = { active, checkInterval } from the panel, the same table refilled on every edit
---@type PhoneSignalConfig
config.signal = { active = true, checkInterval = 2000 }
AdminPanel.OnApply("signal", function(_, record)
    if not record then return end
    config.signal.active = record.active ~= false
    config.signal.checkInterval = tonumber(record.checkInterval) or 2000
    config.jammer.active = record.jammer ~= false
    config.jammer.radius = tonumber(record.jammerRadius) or 30
    config.jammer.duration = tonumber(record.jammerDuration) or 30
    config.jammer.perPlayer = tonumber(record.jammerPerPlayer) or 1
end)

PhoneAdmin.files.signalTowers = {
    path = "data/signalTowers.json",
    sync = "all",
    labelPath = "label",
    sections = {
        label = LABEL,
        customLabel = { type = "bool" },
        x = COORD,
        y = COORD,
        z = HEIGHT,
        fullRange = { type = "number", min = 50, max = 19950, integer = true },
        maxRange = { type = "number", min = 100, max = 20000, integer = true },
    },
}

PhoneAdmin.files.signalZones = {
    path = "data/signalZones.json",
    sync = "all",
    labelPath = "label",
    sections = {
        label = LABEL,
        customLabel = { type = "bool" },
        type = { type = "enum", values = { "sphere", "mlo" } },
        x = COORD,
        y = COORD,
        z = HEIGHT,
        radius = { type = "number", min = 5, max = 5000, optional = true },
        penalty = { type = "number", min = 1, max = 4, integer = true },
    },
}

PhoneAdmin.tab(45, {
    id = "signal",
    file = "signal",
    icon = "tower-broadcast",
    label = "UI_ADMIN_SIGNAL_TITLE",
    desc = "UI_ADMIN_SIGNAL_DESC",
    groups = {
        { id = "map", icon = "map-location", label = "UI_ADMIN_SIGNAL_GROUP_MAP" },
        { id = "settings", icon = "sliders", label = "UI_ADMIN_SIGNAL_GROUP_SETTINGS" },
    },
    cards = {
        { group = "map", fill = true, desc = "UI_ADMIN_SIGNAL_MAP_DESC", fields = {
            { widget = "embed", path = "", page = "ui/build/index.html?adminEmbed=signal", viewport = "screen", files = { "signalTowers", "signalZones" } },
        } },
        { group = "settings", icon = "sliders", title = "UI_ADMIN_SIGNAL_GROUP_SETTINGS", fields = {
            { widget = "switch", path = "active", label = "UI_ADMIN_SIGNAL_ACTIVE", hint = "UI_ADMIN_SIGNAL_ACTIVE_HINT" },
            { widget = "number", path = "checkInterval", scale = 0.001, min = 0.5, max = 10, step = 0.5, decimals = 1, unit = "UI_ADMIN_UNIT_SECONDS", label = "UI_ADMIN_SIGNAL_INTERVAL", hint = "UI_ADMIN_SIGNAL_INTERVAL_HINT", showIf = { path = "active", equals = true } },
            { widget = "number", path = "interiorPenalty", min = 0, max = 4, integer = true, label = "UI_ADMIN_SIGNAL_INTERIOR", hint = "UI_ADMIN_SIGNAL_INTERIOR_HINT" },
            { widget = "number", path = "fullRange", min = 50, max = 19950, integer = true, label = "UI_ADMIN_SIGNAL_DEFAULT_FULL", hint = "UI_ADMIN_SIGNAL_DEFAULT_FULL_HINT" },
            { widget = "number", path = "maxRange", min = 100, max = 20000, integer = true, label = "UI_ADMIN_SIGNAL_DEFAULT_MAX", hint = "UI_ADMIN_SIGNAL_DEFAULT_MAX_HINT" },
        } },
        { group = "settings", icon = "tower-cell", title = "UI_ADMIN_SIGNAL_JAMMER", desc = "UI_ADMIN_SIGNAL_JAMMER_DESC", fields = {
            { widget = "switch", path = "jammer", label = "UI_ADMIN_SIGNAL_JAMMER_ACTIVE", hint = "UI_ADMIN_SIGNAL_JAMMER_ACTIVE_HINT" },
            { widget = "number", path = "jammerRadius", min = 5, max = 500, integer = true, label = "UI_ADMIN_SIGNAL_JAMMER_RADIUS", hint = "UI_ADMIN_SIGNAL_JAMMER_RADIUS_HINT", showIf = { path = "jammer", equals = true } },
            { widget = "number", path = "jammerDuration", min = 0, max = 1440, integer = true, unit = "UI_ADMIN_UNIT_MINUTES", label = "UI_ADMIN_SIGNAL_JAMMER_DURATION", hint = "UI_ADMIN_SIGNAL_JAMMER_DURATION_HINT", showIf = { path = "jammer", equals = true } },
            { widget = "number", path = "jammerPerPlayer", min = 1, max = 20, integer = true, label = "UI_ADMIN_SIGNAL_JAMMER_LIMIT", hint = "UI_ADMIN_SIGNAL_JAMMER_LIMIT_HINT", showIf = { path = "jammer", equals = true } },
        } },
    },
})
-- built from signal.tlua by cfx-lua-ls
