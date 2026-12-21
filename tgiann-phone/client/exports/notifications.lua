---`id`: notification id; saved notifications (positive ids) are deleted from the account too.
---Returns `removed`.
---@param id number|string
---@return boolean
local function dismissNotification(id)
    local notificationId = tonumber(id)
    if not notificationId then return false end
    if notificationId > 0 then lib.callback.await("tgiann-phone:dismissNotifications", false, { notificationId }) end
    RemovePhoneNotification(notificationId)
    return true
end

NotificationExports = {}

NotificationExports.dismissNotification = dismissNotification

Export("DismissNotification", dismissNotification)
