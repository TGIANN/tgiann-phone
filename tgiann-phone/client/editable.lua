---@diagnostic disable: unused-local
Editable = {}

-- Return false to block opening the phone (add your own checks: handcuffed, dead, item...)
---@return boolean
function Editable.canOpenPhone()
    return true
end

-- Return false to take the phone out of the player's hand for now (no prop, no animation), e.g. while your police script has the player cuffed
---@return boolean
function Editable.canHoldPhone()
    return true
end

-- Called when the phone UI opens
function Editable.uiOpened()
    -- TriggerEvent("tgiann-lumihud:ui", false)
end

-- Called when the phone UI closes
function Editable.uiClosed()
    -- TriggerEvent("tgiann-lumihud:ui", true)
end

-- Called when the phone store (NPC shop) opens
function Editable.shopOpened()
    TriggerEvent("tgiann-lumihud:ui", false)
end

-- Called when the phone store closes
function Editable.shopClosed()
    TriggerEvent("tgiann-lumihud:ui", true)
end

-- Called when the player taps a notification (data = full notification incl. app, clickData)
---@diagnostic disable-next-line: unused-local
---@param data PhoneNotificationData
function Editable.onNotificationClicked(data)
end

-- Called when the player swipes a notification (or a whole app group) away
---@diagnostic disable-next-line: unused-local
---@param app string
---@param ids number[]
function Editable.onNotificationDismissed(app, ids)
end

-- Called when the player answers an actions banner (data = full notification incl. clickData, plus action = "accept"|"decline")
---@diagnostic disable-next-line: unused-local
---@param data PhoneNotificationData|{ action: "accept"|"decline" }
function Editable.onNotificationAction(data)
end

-- Called on every call state change of this player (view.status: ringing, active, ended; view.direction: incoming, outgoing)
---@diagnostic disable-next-line: unused-local
---@param view PhoneCallView
function Editable.onCallState(view)
end

-- Called when the player picks a language in Settings > General > Language
---@param lang string
function Editable.onSetupLanguageChanged(lang)
    TriggerEvent("tgiann:changeLanguage", lang)
end

-- Called when the setup wizard finishes and the server saved it (data = pin, theme, lockScreens, lockScreenId, hideNotifContentOnLock, motionLevel)
---@diagnostic disable-next-line: unused-local
---@param data table
function Editable.onSetupComplete(data)
end

-- Called when the player taps an app on the home screen / dock
---@diagnostic disable-next-line: unused-local
---@param appId string
function Editable.onAppOpened(appId)
end

-- Called when the player toggles flight mode (true = no calls/messages should reach the phone)
---@diagnostic disable-next-line: unused-local
---@param enabled boolean
function Editable.onFlightModeChanged(enabled)
end

-- Called when the player toggles Do Not Disturb (notifications arrive silently)
---@diagnostic disable-next-line: unused-local
---@param enabled boolean
function Editable.onDoNotDisturbChanged(enabled)
end
