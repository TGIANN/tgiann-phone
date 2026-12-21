---Sends a persistent notification to a player's active phone account.
---Stored in the database and pushed live when the phone is open.

---Returns `id` (nil when the player has no ready phone session/account).
---@param src number
---@param data PhoneNotificationData
---@return number?
function AddPhoneNotification(src, data)
    local session = Sessions.get(src)
    if session and session.account then
        return Notifications.add(session.account, data)
    end
    -- No resolved account (phone never opened this session) — deliver as a
    -- transient client-only notification, only to a player carrying a phone
    if session and not session:carriesPhone() then return nil end
    TriggerClientEvent("tgiann-phone:addNotification", src, data)
    return nil
end

---Sends a persistent notification to a phone number — works for offline
---owners too (they see it the next time their phone loads).
---`phoneNumber`: raw 10-digit number.
---Returns `id` (nil when the number has no account).
---@param phoneNumber string
---@param data PhoneNotificationData
---@return number?
function AddPhoneNotificationToNumber(phoneNumber, data)
    local account = Accounts.getByNumber(phoneNumber)
    if not account then return nil end
    return Notifications.add(account, data)
end

Export("AddNotification", AddPhoneNotification)
Export("AddNotificationToNumber", AddPhoneNotificationToNumber)
Export("AddLiveNotifications", Notifications.addLive)
