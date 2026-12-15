local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/notification'] = __tlua_m; ---Sends a persistent notification to a player's active phone account.
---Stored in the database and pushed live when the phone is open.
local Notifications = __tlua['tgiann-phone/server/classes/notifications'].Notifications;
local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;

local Accounts = __tlua['tgiann-phone/server/classes/accounts'].Accounts;

---@return number? id nil when the player has no ready phone session/account
local function AddPhoneNotification(src, data)
    local session = Sessions.get(src)
    if session and session.account then
        return Notifications.add(session.account, data)
    end
    -- No resolved account (phone never opened this session) — deliver as a
    -- transient client-only notification, only to a player carrying a phone
    if session and not session:carriesPhone() then return nil end
    TriggerClientEvent("tgiann-phone:addNotification", src, data)
    return nil
end __tlua_m.AddPhoneNotification = AddPhoneNotification;

---Sends a persistent notification to a phone number — works for offline
---owners too (they see it the next time their phone loads).
---@param phoneNumber string raw 10-digit number
---@return number? id nil when the number has no account
local function AddPhoneNotificationToNumber(phoneNumber, data)
    local account = Accounts.getByNumber(phoneNumber)
    if not account then return nil end
    return Notifications.add(account, data)
end __tlua_m.AddPhoneNotificationToNumber = AddPhoneNotificationToNumber;

Export("AddNotification", AddPhoneNotification)
Export("AddNotificationToNumber", AddPhoneNotificationToNumber)
Export("AddLiveNotifications", Notifications.addLive)
-- built from notification.tlua by cfx-lua-ls
