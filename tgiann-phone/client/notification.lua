local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/notification'] = __tlua_m; ---Client-side notification: TRANSIENT only (not saved to the account).
---For persistent notifications use the SERVER exports AddNotification /
---AddNotificationToNumber — they store to the database and survive restarts.
local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local function AddPhoneNotification(data)
    -- Pocketed phone: lift it for the pulse banner first, so the UI is there to show it
    if not Phone.isOpen then
        local holdMs = (data.actions and math.max(15, config.notifications.peek.seconds) or config.notifications.peek.seconds) * 1000
        Phone:peek(holdMs, "notification")
    end
    -- Another open is still waiting for its state: that state replaces the notification list, so add after it
    if Phone.opening then
        CreateThread(function()
            while Phone.opening do Wait(0) end
            UiUtility.sendNuiMessage("addNotification", data)
        end)
        return
    end
    UiUtility.sendNuiMessage("addNotification", data)
end __tlua_m.AddPhoneNotification = AddPhoneNotification;

local function RemovePhoneNotification(id)
    UiUtility.sendNuiMessage("removeNotification", id)
end __tlua_m.RemovePhoneNotification = RemovePhoneNotification;

local function setPhoneNotifications(list)
    UiUtility.sendNuiMessage("setNotifications", list)
end

Export("AddNotification", AddPhoneNotification)
Export("RemoveNotification", RemovePhoneNotification)
Export("SetNotifications", setPhoneNotifications)

RegisterNetEvent("tgiann-phone:addNotification")
AddEventHandler("tgiann-phone:addNotification", AddPhoneNotification)

RegisterNetEvent("tgiann-phone:removeNotification")
AddEventHandler("tgiann-phone:removeNotification", RemovePhoneNotification)

RegisterNuiCallback("notificationClicked", function(data, cb)
    Editable.onNotificationClicked(data)
    cb("ok")
end)

---Accept/decline button on an actions banner (data = full notification + action "accept"|"decline")
RegisterNuiCallback("notificationAction", function(data, cb)
    local click = data and data.clickData
    if type(click) == "table" and click.type == "tdrop" then
        lib.callback.await("tgiann-phone:tdropRespond", false, {
            requestId = click.requestId,
            accept = data.action == "accept",
        })
    elseif type(click) == "table" and click.type == "pos" then
        lib.callback.await("tgiann-phone:posRespond", false, {
            requestId = click.requestId,
            accept = data.action == "accept",
        })
    end
    Editable.onNotificationAction(data)
    cb("ok")
end)

RegisterNuiCallback("notificationDismissed", function(data, cb)
    -- Persisted notifications (positive ids) are deleted server-side too
    local storedIds = {}
    for i = 1, #(data.ids or {}) do
        if type(data.ids[i]) == "number" and data.ids[i] > 0 then
            storedIds[#storedIds + 1] = data.ids[i]
        end
    end
    if #storedIds > 0 then
        lib.callback.await("tgiann-phone:dismissNotifications", false, storedIds)
    end
    Editable.onNotificationDismissed(data.app, data.ids)
    cb("ok")
end)
-- built from notification.tlua by cfx-lua-ls
