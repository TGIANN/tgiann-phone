---Shared NUI callbacks of every messaging app of this phone: the UI sends `app` and the matching
---tgiann-phone-lib Messenger handles the request with the app's own hooks.
local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;

local PhoneMessengers = __tlua['tgiann-phone/server/phoneLib'].PhoneMessengers;

---@return table? api
local function messengerOf(data)
    if type(data) ~= "table" or type(data.app) ~= "string" then return nil end
    return PhoneMessengers[data.app]
end

---The open phone is looking at a conversation (or none): its messages skip the notification.
RegisterNetEvent("tgiann-phone:chatActive")
AddEventHandler("tgiann-phone:chatActive", function(data)
    local src = source
    if not Sessions.get(src) then return end
    local messenger = messengerOf(data)
    local line = PhoneMessengers.smsline
    if line and messenger ~= line then line.setActive(src, nil) end
    if messenger and type(data.conversationId) == "number" then
        messenger.setActive(src, data.conversationId)
    else
        local any = next(PhoneMessengers) and PhoneMessengers[next(PhoneMessengers)]
        if any then any.setActive(src, nil) end
    end
end)

lib.callback.register("tgiann-phone:chatConversations", function(source, data)
    local messenger = messengerOf(data)
    if not messenger then return { ok = false } end
    return messenger.handleConversations(source, data)
end)

lib.callback.register("tgiann-phone:chatMessages", function(source, data)
    local messenger = messengerOf(data)
    if not messenger then return { ok = false } end
    return messenger.handleMessages(source, data)
end)

lib.callback.register("tgiann-phone:chatSend", function(source, data)
    local messenger = messengerOf(data)
    if not messenger then return { ok = false } end
    local attachment = type(data.attachment) == "table" and data.attachment or nil
    if config.locationSharing == false and attachment and (attachment.type == "location" or attachment.kind == "location") then
        return { ok = false, error = "UI_LOCATION_SHARING_OFF" }
    end
    local result = messenger.handleSend(source, data)
    local session = result.ok and Sessions.get(source)
    if session then Editable.onMessageSent(data.app, session, result.message) end
    return result
end)

lib.callback.register("tgiann-phone:chatEdit", function(source, data)
    local messenger = messengerOf(data)
    if not messenger then return { ok = false } end
    return messenger.handleEdit(source, data)
end)

lib.callback.register("tgiann-phone:chatDelete", function(source, data)
    local messenger = messengerOf(data)
    if not messenger then return { ok = false } end
    return messenger.handleDelete(source, data)
end)

---Mute / unmute (mutedUntil ms, -1 = always) or clear and archive a conversation for the caller only.
lib.callback.register("tgiann-phone:chatPrefs", function(source, data)
    local messenger = messengerOf(data)
    if not messenger then return { ok = false } end
    local pinned = nil
    if type(data.pinned) == "boolean" then pinned = data.pinned end
    return messenger.handlePrefs(source, { conversationId = data.conversationId, mutedUntil = data.mutedUntil, clear = data.clear == true, archived = data.archived, pinned = pinned })
end)

lib.callback.register("tgiann-phone:chatMarkRead", function(source, data)
    local messenger = messengerOf(data)
    if not messenger then return false end
    return messenger.handleMarkRead(source, data)
end)
-- built from chat.tlua by cfx-lua-ls
