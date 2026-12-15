local OnPhoneKeybinds, PhoneKeybindName, SetPhoneKeybind, ShippedPhoneKey = __tlua['tgiann-phone/client/utilty/keybinds'].OnPhoneKeybinds, __tlua['tgiann-phone/client/utilty/keybinds'].PhoneKeybindName, __tlua['tgiann-phone/client/utilty/keybinds'].SetPhoneKeybind, __tlua['tgiann-phone/client/utilty/keybinds'].ShippedPhoneKey;

local PhoneCamera = __tlua['tgiann-phone/client/camera'].PhoneCamera;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local HEADING_PER_PX, PITCH_PER_PX = 0.15, 0.15
local MIN_PITCH, MAX_PITCH = -65.0, 45.0

local function wrapHeading(value)
    return (value + 180.0) % 360.0 - 180.0
end

local DEADZONE_PX = 0.05
local TRACK_RESET_MS = 300

local PhoneLook = {}

---Heading/pitch the look keeps setting; the game's own read-back drifts, so it is only read when a new look starts.
local tracked = { heading = 0.0, pitch = 0.0, at = 0 }

---Turns the camera app lens when it is live, otherwise the gameplay cam, by a pixel-scale delta.
function PhoneLook.apply(dx, dy)
    if math.abs(dx) < DEADZONE_PX then dx = 0.0 end
    if math.abs(dy) < DEADZONE_PX then dy = 0.0 end
    if dx == 0.0 and dy == 0.0 then return end
    if PhoneCamera.active then
        PhoneCamera.look(dx, dy)
        return
    end
    local now = GetGameTimer()
    if now - tracked.at > TRACK_RESET_MS then
        tracked.heading = GetGameplayCamRelativeHeading()
        tracked.pitch = GetGameplayCamRelativePitch()
    end
    tracked.at = now
    local cfg = config.lookWhileOpen
    local sensitivity = cfg.sensitivity or 1.0
    local invert = cfg.invertY and -1.0 or 1.0
    if dx ~= 0.0 then
        tracked.heading = wrapHeading(tracked.heading - dx * HEADING_PER_PX * sensitivity)
        SetGameplayCamRelativeHeading(tracked.heading)
    end
    if dy ~= 0.0 then
        tracked.pitch = math.min(MAX_PITCH, math.max(MIN_PITCH, tracked.pitch - dy * PITCH_PER_PX * sensitivity * invert))
        SetGameplayCamRelativePitch(tracked.pitch, 1.0)
    end
end

---Drag outside the open phone. Deltas arrive once per UI frame only while a drag is going on.
RegisterNuiCallback("phoneLook", function(data, cb)
    cb("ok")
    if not config.lookWhileOpen.active or not UiUtility.isOpen() or type(data) ~= "table" then return end
    PhoneLook.apply(type(data.dx) == "number" and data.dx or 0.0, type(data.dy) == "number" and data.dy or 0.0)
end)

-- the hold key only exists while looking around and holding are both on (admin panel > Phone)
OnPhoneKeybinds(function()
    local cfg = config.lookWhileOpen
    UiUtility.sendNuiMessageAsync("lookConfig", { active = cfg.active })
    SetPhoneKeybind("tgiann_phone_look_hold", cfg.active and cfg.holdToLook.active and cfg.holdToLook.key, ShippedPhoneKey("lookWhileOpen.holdToLook.key"), {
        description = t("KEYBIND_LOOK_HOLD"),
        onPressed = function() UiUtility.setLookKey(true) end,
        onReleased = function() UiUtility.setLookKey(false) end,
    })
end)

---Special keys come back from the game as "b_<code>" instead of their name.
local BUTTON_KEYS = {
    ["1000"] = "LSHIFT",
    ["1002"] = "TAB",
    ["1013"] = "LCONTROL",
    ["1015"] = "LMENU",
    ["2000"] = "SPACE",
}

---Key the player bound to a keybind of this script right now, nil when the game can't name it
local function boundKey(name)
    local raw = GetControlInstructionalButton(0, joaat("+" .. name) | 0x80000000, true) or ""
    local kind, value = raw:match("^(%a)_(.+)$")
    return kind == "t" and value or (kind == "b" and BUTTON_KEYS[value]) or nil
end

---Key the player bound to hold-to-look right now (for the tutorials), nil when the feature is off.
RegisterNuiCallback("lookHoldKey", function(_, cb)
    local name = PhoneKeybindName("tgiann_phone_look_hold")
    if not name then return cb({}) end
    cb({ key = boundKey(name) })
end)

---Keys shown beside the phone.
RegisterNuiCallback("phoneKeys", function(_, cb)
    local open, look, fold = PhoneKeybindName("tgiann_phone_toggle"), PhoneKeybindName("tgiann_phone_look_hold"), PhoneKeybindName("tgiann_phone_fold")
    cb({
        open = open and boundKey(open) or config.openPhoneKey,
        look = look and (boundKey(look) or config.lookWhileOpen.holdToLook.key) or nil,
        fold = fold and boundKey(fold) or config.foldPhoneKey,
    })
end)
-- built from look.tlua by cfx-lua-ls
