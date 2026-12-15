local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/exports/notifications'] = __tlua_m; ---Notification for every phone: save = stored for every account (offline ones see it later), otherwise a live banner for online players only.
local Notifications = __tlua['tgiann-phone/server/classes/notifications'].Notifications;
local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;

---@return boolean ok
local function addNotificationToEveryone(data, save)
    if type(data) ~= "table" or type(data.app) ~= "string" then return false end
    if save then
        Notifications.addToEveryAccount(data)
    else
        -- players whose phone session shows a dropped phone get no banner (and no sound)
        local targets = {}
        for _, player in ipairs(GetPlayers()) do
            local source = tonumber(player) --[[@as number]]
            local session = Sessions.get(source)
            if not session or session:carriesPhone() then targets[#targets + 1] = source end
        end
        if #targets > 0 then lib.triggerClientEvent("tgiann-phone:addNotification", targets, data) end
    end
    return true
end
local NotificationExports = {} __tlua_m.NotificationExports = NotificationExports;

NotificationExports.addNotificationToEveryone = addNotificationToEveryone
Export("AddNotificationToEveryone", addNotificationToEveryone)
-- built from notifications.tlua by cfx-lua-ls
