local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/exports/messages'] = __tlua_m; ---Sends a Messages app text from one number to another (works while either side is offline).
local SanitizeMapLocation = __tlua['tgiann-phone/server/phoneLib'].SanitizeMapLocation;
local SmsMessenger = __tlua['tgiann-phone/server/sms'].SmsMessenger;

local PhoneExports = __tlua['tgiann-phone/server/exports/phone'].PhoneExports;

---@return boolean ok, PhoneSmsResult|string resultOrError
local function sendSms(fromNumber, toNumber, data)
    local from, to = PhoneExports.digits(fromNumber), PhoneExports.digits(toNumber)
    if not from or not to or from == to or type(data) ~= "table" then return false, "UI_MSG_SEND_FAILED" end
    local sent = SmsMessenger.send(from, to, {
        body = data.body ~= nil and tostring(data.body) or nil,
        media = data.media,
        conversationId = tonumber(data.conversationId),
    })
    if not sent then return false, "UI_MSG_SEND_FAILED" end
    SmsMessenger.deliver(from, sent)
    return true, { conversationId = sent.conversationId, messageId = sent.id }
end
local MessageExports = {} __tlua_m.MessageExports = MessageExports;

MessageExports.sendSms = sendSms
Export("SendSms", sendSms)

---Sends a location card (opens in Maps) as a Messages app text (works while either side is offline).
---@return boolean ok, PhoneSmsResult|string resultOrError
local function sendLocationMessage(fromNumber, toNumber, x, y, label)
    local from, to = PhoneExports.digits(fromNumber), PhoneExports.digits(toNumber)
    if not from or not to or from == to then return false, "UI_MSG_SEND_FAILED" end
    local location = SanitizeMapLocation({ x = x, y = y, label = label })
    if not location then return false, "UI_MSG_SEND_FAILED" end
    local sent = SmsMessenger.send(from, to, {
        attachment = { type = "location", x = location.x, y = location.y, label = location.label },
    })
    if not sent then return false, "UI_MSG_SEND_FAILED" end
    SmsMessenger.deliver(from, sent)
    return true, { conversationId = sent.conversationId, messageId = sent.id }
end
MessageExports.sendLocationMessage = sendLocationMessage
Export("SendLocationMessage", sendLocationMessage)
-- built from messages.tlua by cfx-lua-ls
