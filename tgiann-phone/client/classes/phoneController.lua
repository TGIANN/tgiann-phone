---Client-side phone lifecycle: open/close, the pocket peek and the server-resolved phone state.

---@class (exact) PhoneController : OxClass
---@field isOpen boolean fully open, the UI has focus
---@field peeking boolean lifted just enough for the TGI Pulse, no focus
---@field peekUntil? number game time the peek ends; nil = held (a call is going on)
---@field doNotDisturb boolean mirrors the phone setting (notifications do not lift the phone)
---@field callOngoing boolean a call is ringing or active on this phone (closing drops to the peek instead)
---@field appCallOngoing boolean another resource's phone app has a call going (SetAppCall), kept in view the same way
---@field opening boolean a requestOpen is in flight
---@field preloading? boolean a background load (preload) is in flight; opening the phone does not wait for it
---@field disabled boolean SetPhoneDisabled(true): the phone cannot be opened or lifted
---@field phoneNumber? string number of the phone in use, known once the phone state was loaded
---@field email? string account email of the phone in use
---@field settings PhoneSettings last known settings of the phone in use
---@field isDead boolean mirrors tgiLib:playerdead
---@field constructor fun(self: PhoneController)
---@field blockedByDeath fun(self: PhoneController):boolean
---@field blockedByWeapon fun(self: PhoneController):boolean
---@field answerBlocked fun(self: PhoneController):boolean
---@field readSettings fun(self: PhoneController, payload: table)
---@field emitVisibility fun(self: PhoneController)
---@field open fun(self: PhoneController, silent?: boolean)
---@field preload fun(self: PhoneController, tries?: number)
---@field keepsCallInView fun(self: PhoneController):boolean
---@field peekFromOpen fun(self: PhoneController)
---@field close fun(self: PhoneController)
---@field onUiClosed fun(self: PhoneController)
---@field peek fun(self: PhoneController, holdMs?: number, reason: "notification"|"call")
---@field holdPeek fun(self: PhoneController, holdMs?: number)
---@field releasePeek fun(self: PhoneController)
---@field endPeek fun(self: PhoneController)
---@field watchPeek fun(self: PhoneController)
---@field applySettings fun(self: PhoneController, patch: table<string, any>)
---@field setDisabled fun(self: PhoneController, disabled: boolean)
---@field onDeviceLocked fun(self: PhoneController, email: string, hasSim: boolean, lostMode: { message: string, number?: string }?)
---@field reload fun(self: PhoneController)
---@field forceClose fun(self: PhoneController)
---@field setDead fun(self: PhoneController, dead: boolean)
local PhoneController = Class("PhoneController") --@as PhoneController

---Ended call keeps the lifted phone up for a beat before it drops back.
local PEEK_AFTER_CALL_MS = 3000

function PhoneController:constructor()
    self.isOpen = false
    self.peeking = false
    self.peekUntil = nil
    self.doNotDisturb = false
    self.callOngoing = false
    self.appCallOngoing = false
    self.opening = false
    self.disabled = false
    self.phoneNumber = nil
    self.email = nil
    self.settings = {}
    self.isDead = false
end

---@return boolean
function PhoneController:blockedByDeath()
    return self.isDead and config.dead.blockPhone == true
end

---A weapon in hand keeps the phone shut (weapons.blockArmed).
---@return boolean
function PhoneController:blockedByWeapon()
    return cache.weapon and config.weapons.blockArmed == true or false
end

---@return boolean
function PhoneController:answerBlocked()
    return self.isDead and config.dead.blockAnswer == true
end

---@param payload table
function PhoneController:readSettings(payload)
    local ready = payload.status == "ready"
    self.email = ready and payload.email or nil
    self.phoneNumber = ready and payload.phoneNumber ~= "" and payload.phoneNumber or nil
    if ready and type(payload.settings) == "table" then self.settings = payload.settings end
    if type(payload.settings) == "table" and payload.settings.doNotDisturb ~= nil then
        self.doNotDisturb = payload.settings.doNotDisturb == true
    end
    TriggerEvent("tgiann-phone:hook:phoneState", payload)
end

---Local hook for compat layers: open = focused phone, onScreen = open or lifted for the pulse.
function PhoneController:emitVisibility()
    TriggerEvent("tgiann-phone:hook:visibility", self.isOpen, self.isOpen or self.peeking)
end

---`silent`: no notification when death blocks it (the phone was not opened by the player).
---@param silent? boolean
function PhoneController:open(silent)
    if self.isOpen or self.opening or self.disabled then return end
    if self:blockedByDeath() then
        if not silent then Notify("PHONE_DEAD_BLOCKED", "error") end
        return
    end
    if PhoneBattery and PhoneBattery.isDead() then
        if not silent then Notify("PHONE_BATTERY_DEAD", "error") end
        return
    end
    if Shop and Shop.isOpen then return end
    if ClientState.posOpen or ClientState.paperOpen then return end
    if not Editable.canOpenPhone() then return end
    if self:blockedByWeapon() then
        if not silent then Notify("PHONE_ARMED_BLOCKED", "error") end
        return
    end

    self.opening = true
    local payload = lib.callback.await("tgiann-phone:requestOpen", false)
    -- the player opening it puts the weapon away first (its animation waits); a call or alarm opening it does not
    -- disarm them. Still `opening`, so a key press or death meanwhile is checked below. Nil on a tgiann-lib older
    -- than tgiLib.HolsterWeapon.
    if payload and not silent and cache.weapon and config.weapons.holster and not config.weapons.blockArmed and tgiLib.HolsterWeapon then
        tgiLib.HolsterWeapon()
    end
    self.opening = false
    if not payload or self.isOpen or self.disabled or self:blockedByDeath() then return end
    -- a weapon drawn while the server answered
    if self:blockedByWeapon() then
        if not silent then Notify("PHONE_ARMED_BLOCKED", "error") end
        return
    end

    self.isOpen = true
    self.peeking = false
    self.peekUntil = nil
    self:readSettings(payload)
    UiUtility.sendNuiMessage("phoneState", payload)
    UiUtility.open()
    if PhoneCamera.streaming then PhoneCamera.start() end
    HomeWidgets.start()
    self:emitVisibility()
end

---Loads the phone's data without showing it (the first phone the player carries when the item mode picks one):
---calls, messages and notifications reach a phone that was never opened since joining.
---`tries`: attempts 3 s apart while the server finds no phone (the inventory can load after the character).
---@param tries? number
function PhoneController:preload(tries)
    if self.preloading then return end
    self.preloading = true
    tries = tries or 1
    for attempt = 1, tries do
        if self.isOpen or self.peeking then break end
        ---@type boolean, PhoneStatePayload?
        local ok, payload = pcall(lib.callback.await, "tgiann-phone:requestOpen", false, true)
        if ok and payload then
            -- a real open or peek that landed meanwhile already sent its own state
            if not self.isOpen and not self.peeking then
                self:readSettings(payload)
                UiUtility.sendNuiMessage("phoneState", payload)
            end
            break
        end
        if attempt < tries then Wait(3000) end
    end
    self.preloading = false
end

---Putting the phone away during a call keeps the call in view: the phone
---drops to the peek strip (pulse) instead of leaving the screen.
---@return boolean
function PhoneController:keepsCallInView()
    return (self.callOngoing or self.appCallOngoing) and config.notifications.peek.active
end

---Open phone → peek strip without a new state request (the UI stays as it is).
function PhoneController:peekFromOpen()
    self.peeking = true
    self.peekUntil = nil
    UiUtility.sendNuiMessage("peek")
    self:watchPeek()
end

function PhoneController:close()
    if self.peeking then
        self:endPeek()
        return
    end
    if not self.isOpen then return end
    self.isOpen = false
    PhoneCamera.stop()
    UiUtility.closed()
    if self:keepsCallInView() then
        self:peekFromOpen()
    else
        UiUtility.sendNuiMessage("close")
    end
    self:emitVisibility()
end

---UI closed itself (ESC): release focus; with a call going on the UI waits for the peek.
function PhoneController:onUiClosed()
    self.isOpen = false
    PhoneCamera.stop()
    UiUtility.closed()
    if self:keepsCallInView() then
        self:peekFromOpen()
    else
        self.peeking = false
        self.peekUntil = nil
    end
    self:emitVisibility()
end

---Lifts the pocketed phone so the pulse shows (no focus, the player keeps
---playing). holdMs nil = stays up until endPeek / holdPeek says otherwise.
---@param holdMs? number
---@param reason "notification"|"call"
function PhoneController:peek(holdMs, reason)
    if self.isOpen or not config.notifications.peek.active then return end
    if reason == "notification" and self.doNotDisturb then return end
    if self:blockedByDeath() then return end
    if PhoneBattery and PhoneBattery.isDead() then return end
    if not self.peeking then
        if self.opening or self.disabled or not Editable.canOpenPhone() or self:blockedByWeapon() then return end
        self.opening = true
        local payload = lib.callback.await("tgiann-phone:requestOpen", false, true)
        self.opening = false
        if not payload or self.isOpen or self.peeking then return end
        self.peeking = true
        self:readSettings(payload)
        UiUtility.sendNuiMessage("phoneState", payload)
        UiUtility.sendNuiMessage("peek")
        self:watchPeek()
        self:emitVisibility()
    end
    self:holdPeek(holdMs)
end

---Extends (holdMs) or pins (nil) the current peek.
---@param holdMs? number
function PhoneController:holdPeek(holdMs)
    if not self.peeking then return end
    if holdMs == nil then
        self.peekUntil = nil
        return
    end
    local untilMs = GetGameTimer() + holdMs
    if self.peekUntil == nil or untilMs > self.peekUntil then self.peekUntil = untilMs end
end

---A call ended while lifted: drop back shortly.
function PhoneController:releasePeek()
    if not self.peeking then return end
    self.peekUntil = GetGameTimer() + PEEK_AFTER_CALL_MS
end

function PhoneController:endPeek()
    if not self.peeking then return end
    self.peeking = false
    self.peekUntil = nil
    UiUtility.sendNuiMessage("close")
    self:emitVisibility()
end

function PhoneController:watchPeek()
    CreateThread(function()
        while self.peeking do
            if self.peekUntil and GetGameTimer() >= self.peekUntil then
                self:endPeek()
                break
            end
            Wait(200)
        end
    end)
end

---`patch`: settings the player just changed.
---@param patch table<string, any>
function PhoneController:applySettings(patch)
    for key, value in pairs(patch) do
        self.settings[key] = value
    end
end

---@param disabled boolean
function PhoneController:setDisabled(disabled)
    self.disabled = disabled
    if disabled then self:forceClose() end
end

---Another phone logged into this phone's account: show the locked screen live.
---@param email string
---@param hasSim boolean
---@param lostMode { message: string, number?: string }?
function PhoneController:onDeviceLocked(email, hasSim, lostMode)
    if not self.isOpen and not self.peeking then return end
    UiUtility.sendNuiMessage("phoneState", { status = "locked", lockedBy = email, hasSim = hasSim, lostMode = type(lostMode) == "table" and lostMode or nil })
end

---Another phone item was used while this one is on screen: show the new phone's state.
function PhoneController:reload()
    if self.opening then return end
    self.opening = true
    local payload = lib.callback.await("tgiann-phone:requestOpen", false)
    self.opening = false
    if not payload then
        self:forceClose()
        return
    end
    self:readSettings(payload)
    UiUtility.sendNuiMessage("phoneState", payload)
end

---Character logout / session reset: the phone leaves the screen at once, peek included.
function PhoneController:forceClose()
    local wasVisible = self.isOpen or self.peeking
    if self.isOpen then
        self.isOpen = false
        PhoneCamera.stop()
        UiUtility.closed()
    end
    self.peeking = false
    self.peekUntil = nil
    if wasVisible and ClientState.uiLoaded then UiUtility.sendNuiMessage("close") end
    self:emitVisibility()
end

---@param dead boolean
function PhoneController:setDead(dead)
    if self.isDead == dead then return end
    self.isDead = dead
    if self:blockedByDeath() then self:forceClose() end
    TriggerEvent("tgiann-phone:deadChanged", dead)
end

---@type PhoneController
Phone = PhoneController:new()

-- a weapon drawn while the phone is open (hotbar keys still reach the game): it goes back, or the phone closes
lib.onCache("weapon", function(weapon)
    if not weapon or not Phone.isOpen then return end
    if config.weapons.blockArmed then
        Phone:close()
    elseif config.weapons.holster then
        -- the cache updates after this handler: wait a frame so the swap is not undone
        SetTimeout(0, function()
            if Phone.isOpen and tgiLib.HolsterWeapon then tgiLib.HolsterWeapon() end
        end)
    end
end)

local deadEvents = 0

AddEventHandler("tgiLib:playerdead",
    ---@param dead boolean
    function(dead)
        deadEvents = deadEvents + 1
        Phone:setDead(dead and true or false)
    end)

OnPlayerLoaded(function()
    local seen = deadEvents
    local dead = tgiLib.IsTargetDead(cache.serverId)
    if seen ~= deadEvents then return end
    Phone:setDead(dead and true or false)
end)

OnPlayerLogout(function()
    Phone.isDead = false
end)
