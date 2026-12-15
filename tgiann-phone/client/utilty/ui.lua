local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/utilty/ui'] = __tlua_m; ---Service exports of tgiann-phone-lib (camera, admin panel).
;
;

local PhoneLib = exports["tgiann-phone-lib"] __tlua_m.PhoneLib = PhoneLib;

local UiUtility = {} __tlua_m.UiUtility = UiUtility;

---Typing in a NUI text field: the keyboard belongs to the page, walking pauses.
local typing = false
local open = false

---The admin panel (/phoneadmin, this resource's tabs are in it) is up over the phone and owns the cursor and keyboard.
local adminPanel = false

---Hold-to-look: the look key is down, and whether the mouse currently belongs to the game camera.
local lookKeyDown = false
local lookHolding = false

---Controls that must never leak into the game while the phone keeps keyboard input
---(mouse look, pause menu, attack/aim, weapon wheel and scroll; the phone-open key is a keybind and stays).
---In a vehicle the mouse wheel changes the radio station (81-85) and the scroll controls (14-17, 261, 262) pick weapons:
---scrolling a list in the phone showed GTA's "Radio Off".
local BLOCKED_CONTROLS = { 1, 2, 3, 4, 5, 6, 199, 200, 24, 25, 37, 47, 58, 140, 141, 142, 143, 257, 263, 264, 99, 100, 115, 116,
    81, 82, 83, 84, 85, 14, 15, 16, 17, 261, 262, 241, 242 }

---Pause menu controls (ESC / P): still held off right after the phone closes, so the ESC that closed it does not
---open the pause menu on its release.
local PAUSE_CONTROLS = { 199, 200 }
local PAUSE_GUARD_MS = 400

local function guardPauseMenu()
    CreateThread(function()
        local guardUntil = GetGameTimer() + PAUSE_GUARD_MS
        while not open and (GetGameTimer() < guardUntil or IsDisabledControlPressed(0, 200) or IsDisabledControlPressed(0, 199)) do
            for i = 1, #PAUSE_CONTROLS do
                DisableControlAction(0, PAUSE_CONTROLS[i], true)
            end
            Wait(0)
        end
    end)
end

---Freed while hold-to-look is active so the game turns the camera itself (on foot and in vehicles).
local LOOK_CONTROLS = { true, true, true, true, true, true }

function UiUtility.sendNuiMessage(action, data)
    while not __tlua['tgiann-phone/client/main'].ClientState.uiLoaded do Wait(100) end
    SendNUIMessage({
        action = action,
        data = data == nil and json.null or data
    })
end

---sendNuiMessage without blocking the caller until the UI has loaded.
function UiUtility.sendNuiMessageAsync(action, data)
    CreateThread(function()
        UiUtility.sendNuiMessage(action, data)
    end)
end

---The phone is open with the cursor on it, but the player keeps walking with
---the keyboard until a text field takes focus (clothing/photocam pattern).
function UiUtility.applyKeepInput()
    SetNuiFocusKeepInput(open and not typing and not adminPanel)
end

---Hands the mouse to the game while the look key is held (the page has no focus meanwhile), or gives the cursor back.
local function setLookHold(active)
    if lookHolding == active then return end
    lookHolding = active
    PhoneLib:CameraMouseLook(active)
    SetNuiFocus(not active, not active)
    UiUtility.applyKeepInput()
    UiUtility.sendNuiMessage("lookHold", { active = active })
end

---Ends an active hold and requires a fresh key press (a release can be missed while input is away from the game).
function UiUtility.releaseLookHold()
    lookKeyDown = false
    if open then setLookHold(false) end
end

function UiUtility.setLookKey(down)
    lookKeyDown = down and open and not typing and not adminPanel
end

local function updateLookHold()
    if lookHolding and IsPauseMenuActive() then
        UiUtility.releaseLookHold()
    elseif lookKeyDown ~= lookHolding then
        setLookHold(lookKeyDown)
    end
end

function UiUtility.open()
    open = true
    UiUtility.sendNuiMessage("open")
    SetNuiFocus(true, true)
    UiUtility.applyKeepInput()
    Editable.uiOpened()
    CreateThread(function()
        while open do
            if not typing then
                updateLookHold()
                local freeLook = lookHolding and not __tlua['tgiann-phone/client/camera'].PhoneCamera.active
                for i = 1, #BLOCKED_CONTROLS do
                    local control = BLOCKED_CONTROLS[i]
                    if not (freeLook and LOOK_CONTROLS[control]) then
                        DisableControlAction(0, control, true)
                    end
                end
            end
            Wait(0)
        end
    end)
end

function UiUtility.isOpen()
    return open
end

function UiUtility.closed()
    open = false
    typing = false
    lookKeyDown = false
    if lookHolding then
        lookHolding = false
        PhoneLib:CameraMouseLook(false)
        UiUtility.sendNuiMessage("lookHold", { active = false })
    end
    SetNuiFocus(false, false)
    SetNuiFocusKeepInput(false)
    guardPauseMenu()
    Editable.uiClosed()
end

---NUI reports text-field focus changes.
function UiUtility.setTyping(focused)
    typing = focused
    if focused then UiUtility.releaseLookHold() end
    UiUtility.applyKeepInput()
    TriggerEvent("tgiann-phone:hook:typing", focused)
end

function UiUtility.changeUiLang(data)
    UiUtility.sendNuiMessage("changeLanguage", data)
end

-- the panel's text fields must not walk the character: keepInput goes off while it is open, the phone takes focus back after
AdminPanel.OnOpen(function()
    adminPanel = true
    UiUtility.releaseLookHold()
    UiUtility.applyKeepInput()
end)

AdminPanel.OnClose(function()
    adminPanel = false
    if open then SetNuiFocus(true, true) end
    UiUtility.applyKeepInput()
end)

RegisterNuiCallback("inputFocus", function(data, cb)
    UiUtility.setTyping(data == true or (type(data) == "table" and data.focused == true))
    cb("ok")
end)
-- built from ui.tlua by cfx-lua-ls
