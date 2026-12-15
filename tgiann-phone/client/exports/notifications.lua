local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/exports/notifications'] = __tlua_m; local RemovePhoneNotification = __tlua['tgiann-phone/client/notification'].RemovePhoneNotification;

---@param id number|string notification id; saved notifications (positive ids) are deleted from the account too
---@return boolean removed
local function dismissNotification(id)
    local notificationId = tonumber(id)
    if not notificationId then return false end
    if notificationId > 0 then lib.callback.await("tgiann-phone:dismissNotifications", false, { notificationId }) end
    RemovePhoneNotification(notificationId)
    return true
end

local NotificationExports = {} __tlua_m.NotificationExports = NotificationExports;

NotificationExports.dismissNotification = dismissNotification

Export("DismissNotification", dismissNotification)
-- built from notifications.tlua by cfx-lua-ls
