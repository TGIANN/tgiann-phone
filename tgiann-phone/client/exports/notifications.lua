---@param id number|string notification id; saved notifications (positive ids) are deleted from the account too
---@return boolean removed
local function dismissNotification(id)
    local notificationId = tonumber(id)
    if not notificationId then return false end
    if notificationId > 0 then lib.callback.await("tgiann-phone:dismissNotifications", false, { notificationId }) end
    RemovePhoneNotification(notificationId)
    return true
end

PhoneExports.dismissNotification = dismissNotification

Export("DismissNotification", dismissNotification)
-- built from notifications.tlua by cfx-lua-ls
