Editable = {}

-- Return false to block opening the phone (add your own checks: handcuffed, dead, item...)
function Editable.canOpenPhone()
    return true
end

-- Return false to take the phone out of the player's hand for now (no prop, no animation), e.g. while your police script has the player cuffed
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
---@param data PhoneNotificationData
---@diagnostic disable-next-line: unused-local
function Editable.onNotificationClicked(data)
end

-- Called when the player swipes a notification (or a whole app group) away
---@param app string
---@param ids number[]
---@diagnostic disable-next-line: unused-local
function Editable.onNotificationDismissed(app, ids)
end

-- Called when the player answers an actions banner (data = full notification incl. clickData, plus action = "accept"|"decline")
---@param data PhoneNotificationData|{ action: "accept"|"decline" }
---@diagnostic disable-next-line: unused-local
function Editable.onNotificationAction(data)
end

-- Called on every call state change of this player (view.status: ringing, active, ended; view.direction: incoming, outgoing)
---@param view PhoneCallView
---@diagnostic disable-next-line: unused-local
function Editable.onCallState(view)
end

-- Called when the player picks a language in Settings > General > Language
---@param lang string
function Editable.onSetupLanguageChanged(lang)
    TriggerEvent("tgiann:changeLanguage", lang)
end

-- Called when the setup wizard finishes and the server saved it (data = pin, theme, lockScreens, lockScreenId, hideNotifContentOnLock, motionLevel)
---@param data table
---@diagnostic disable-next-line: unused-local
function Editable.onSetupComplete(data)
end

-- Called when the player taps an app on the home screen / dock
---@param appId string
---@diagnostic disable-next-line: unused-local
function Editable.onAppOpened(appId)
end

-- Called when the player toggles flight mode (true = no calls/messages should reach the phone)
---@param enabled boolean
---@diagnostic disable-next-line: unused-local
function Editable.onFlightModeChanged(enabled)
end

-- Called when the player toggles Do Not Disturb (notifications arrive silently)
---@param enabled boolean
---@diagnostic disable-next-line: unused-local
function Editable.onDoNotDisturbChanged(enabled)
end
