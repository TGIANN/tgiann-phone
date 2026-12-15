local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/sms'] = __tlua_m; ---The phone's native Messages app: a Messenger instance addressed by phone
---numbers. Live messages reach every open phone answering to the number.
local AddPhoneNotificationToNumber = __tlua['tgiann-phone/server/notification'].AddPhoneNotificationToNumber;
local CreatePhoneMessenger = __tlua['tgiann-phone/server/phoneLib'].CreatePhoneMessenger;
local FormatPhoneNumber = __tlua['tgiann-phone/shared/number'].FormatPhoneNumber;

local Calls = __tlua['tgiann-phone/server/classes/call'].Calls;

local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;
;
local PhoneMoney = __tlua['tgiann-phone/server/payments'].PhoneMoney;
local SignalStore = __tlua['tgiann-phone/server/signal'].SignalStore;

local NumberUtility = __tlua['tgiann-phone/server/utilty/number'].NumberUtility;

---@return string? number
local function numberOf(source)
    local session = Sessions.getReady(source)
    if not session then return nil end
    return session:getNumber()
end

---Preview line of a message without text: photo count or the shared card.
local function NotificationTextOf(message)
    if message.body then return message.body end
    local attachment = message.attachment
    if attachment then
        if attachment.type == "contact" then return t("SMS_CONTACT_NOTIF", attachment.name) end
        if attachment.type == "note" then return t("SMS_NOTE_NOTIF", attachment.title ~= "" and attachment.title or t("TDROP_NOTE")) end
        if attachment.type == "voice" then return t("SMS_VOICE_NOTIF", attachment.name) end
        if attachment.type == "gif" then return t("SMS_GIF_NOTIF") end
        if attachment.type == "sticker" then return t("SMS_STICKER_NOTIF") end
        if attachment.type == "money" then
            return t(attachment.mode == "request" and "SMS_MONEY_REQUEST_NOTIF" or "SMS_MONEY_SENT_NOTIF", PhoneMoney.format(attachment.amount))
        end
        if attachment.type == "location" then
            return attachment.label and t("SMS_LOCATION_NOTIF_LABEL", attachment.label) or t("SMS_LOCATION_NOTIF")
        end
    end
    if message.media and #message.media > 1 then return t("SMS_MEDIA_NOTIF_MULTI", #message.media) end
    return t("SMS_MEDIA_NOTIF")
end __tlua_m.NotificationTextOf = NotificationTextOf;

---Next time a phone may text a job line (GetGameTimer ms).
local lineTextAt = {}
AddEventHandler("playerDropped", function() lineTextAt[source] = nil end)

local SmsMessenger = CreatePhoneMessenger("sms", {
    resolveAddress = numberOf,
    resolveTarget = function(fromNumber, target)
        local number = target:gsub("%D", "")
        if not NumberUtility.isNumber(number) or number == fromNumber then return nil end
        return number
    end,
    -- A number the receiver blocked never reaches them; the sending phone needs signal (a number is live on one phone at a time)
    canMessage = function(fromNumber, toNumber, source)
        if SignalStore and SignalStore.noService(source) then return false, "UI_MSG_NO_SIGNAL" end
        local line = Calls.fixedLine(toNumber)
        if line then
            if not line.messages then return false, "UI_MSG_LINE_OFF" end
            -- every text to a line reaches all its members: one per second per phone
            local now = GetGameTimer()
            if (lineTextAt[source] or 0) > now then return false, "UI_SOCIAL_MSG_COOLDOWN" end
            lineTextAt[source] = now + 1000
        end
        local blocked = MySQL.scalar.await("SELECT 1 FROM tgiann_phone_blocked WHERE number = ? AND blocked = ?", { toNumber, fromNumber })
        if blocked then return false, "UI_MSG_CANT_DELIVER" end
        return true
    end,
    sourcesOf = function(number)
        local sources = {}
        for source, session in pairs(Sessions.bySource) do
            if session.status == "ready" and session:getNumber() == number then
                sources[#sources + 1] = source
            end
        end
        return sources
    end,
    -- A job line (911...) answers in the line tab of its members' Messages app
    onSent = function(fromAddress, toAddress, message)
        __tlua['tgiann-phone/server/lineInbox'].LineInbox.onSent(fromAddress, toAddress, message)
    end,
    onUpdated = function(message, members)
        __tlua['tgiann-phone/server/lineInbox'].LineInbox.onUpdated(message, members)
    end,
    notify = function(number, message)
        local line = Calls.fixedLine(message.sender)
        AddPhoneNotificationToNumber(number, {
            app = "messages",
            category = "message",
            title = line and line.label or FormatPhoneNumber(message.sender),
            message = NotificationTextOf(message),
            clickData = { app = "sms", conversationId = message.conversationId, address = message.sender },
        })
    end,
}) __tlua_m.SmsMessenger = SmsMessenger;

lib.addCommand("phonefillsms", {
    help = "Fills your phone with test conversations (scroll testing)",
    restricted = "group.admin",
    params = {
        { name = "count", type = "number", help = "Conversation count (default 20)", optional = true },
    },
}, function(source, args)
    local number = numberOf(source)
    if not number then
        tgiLib.notif(source, "Open your phone first (SIM required)", "error")
        return
    end

    -- Notification spam off while seeding
    local count = args.count or 20
    for i = 1, count do
        local from = ("555%07d"):format(1000000 + i)
        for m = 1, (i % 3) + 1 do
            SmsMessenger.send(from, number, { body = ("Test message %d from conversation %d"):format(m, i), silent = true })
        end
    end
    tgiLib.notif(source, ("Created %d test conversations"):format(count), "success")
end)
-- built from sms.tlua by cfx-lua-ls
