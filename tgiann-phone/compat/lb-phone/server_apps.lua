-- lb-phone compatibility (server): phone & user, notifications, contacts, wallet, security, mail and messages.
-- Every export here only translates lb-phone arguments and return values to tgiann-phone's own exports.
local TrimText = __tlua['tgiann-phone/server/phoneLib'].TrimText;
local IsImageUrlAllowed = __tlua['tgiann-phone/server/main'].IsImageUrlAllowed;
local AddPhoneNotificationToNumber = __tlua['tgiann-phone/server/notification'].AddPhoneNotificationToNumber;
local TDropSend = __tlua['tgiann-phone/server/tdrop'].TDropSend;
local FormatMoney = __tlua['tgiann-phone/shared/main'].FormatMoney;
local FormatPhoneNumber = __tlua['tgiann-phone/shared/number'].FormatPhoneNumber;

local LbPhoneCompat = __tlua['tgiann-phone/compat/lb-phone/shared'].LbPhoneCompat;

local LbServer = __tlua['tgiann-phone/compat/lb-phone/server'].LbServer;
local ContactExports = __tlua['tgiann-phone/server/exports/contacts'].ContactExports;
local MailExports = __tlua['tgiann-phone/server/exports/mail'].MailExports;
local MessageExports = __tlua['tgiann-phone/server/exports/messages'].MessageExports;
local NotificationExports = __tlua['tgiann-phone/server/exports/notifications'].NotificationExports;
local SecurityExports = __tlua['tgiann-phone/server/exports/security'].SecurityExports;
local PhoneExports = __tlua['tgiann-phone/server/exports/phone'].PhoneExports;
local AddPhoneNotification = __tlua['tgiann-phone/server/notification'].AddPhoneNotification;

-- Text of the message SentMoney writes into the Messages app (%s = amount)
local TEXTS = {
    sentMoney = "Sent you %s",
}

local digits = LbPhoneCompat.digits

-- Misc

LbServer.export("GetConfig", function()
    local info = PhoneExports.getPhoneConfig() --[[@as PhoneConfigInfo]]
    return {
        Framework = info.framework,
        Debug = info.debug,
        EmailDomain = info.emailDomain,
        Item = {
            Require = info.phoneItem.required,
            Name = info.phoneItem.names[1],
            Names = info.phoneItem.names,
            Unique = info.phoneItem.unique,
        },
        PhoneNumber = {
            Format = "(xxx) xxx-xxxx",
            Length = 10,
            Prefixes = info.numberPrefixes,
        },
    }
end)

LbServer.export("FormatNumber", function(phoneNumber)
    return FormatPhoneNumber(digits(phoneNumber) or phoneNumber)
end)

---Words of config.blacklistedWords in the text (lowercase compare)
LbServer.export("ContainsBlacklistedWord", function(_, text)
    if type(text) ~= "string" or text == "" then return false end
    local lower = text:lower()
    for _, word in ipairs(config.blacklistedWords or {}) do
        if type(word) == "string" and word ~= "" and lower:find(word:lower(), 1, true) then return true end
    end
    return false
end)

-- AirShare: the phone's TDrop. A script share needs no range and ignores the receiver's TDrop switch

---@return table? request TDropSend data without target
local function airShareRequest(shareType, shareData)
    if shareType == "image" then
        if type(shareData.src) ~= "string" then return nil end
        return { kind = "media", url = shareData.src, mediaType = shareData.isVideo and "video" or "image", orientation = "portrait" }
    elseif shareType == "contact" then
        local number = digits(shareData.number)
        if not number then return nil end
        local name = TrimText(("%s %s"):format(shareData.firstname or "", shareData.lastname or "")) or ""
        return { kind = "number", number = number, name = name ~= "" and name or number }
    elseif shareType == "location" then
        local location = shareData.location
        if type(location) ~= "table" and type(location) ~= "vector2" and type(location) ~= "vector3" then return nil end
        -- lb-phone sends the point as [y, x]
        local x, y = tonumber(location.y or location[2]), tonumber(location.x or location[1])
        if not x or not y then return nil end
        return { kind = "location", x = x, y = y, label = type(shareData.name) == "string" and shareData.name or nil }
    elseif shareType == "note" then
        if type(shareData.content) ~= "string" then return nil end
        return { kind = "note", title = shareData.title, body = shareData.content }
    end
    return nil
end

local function airShare(sender, target, shareType, shareData)
    sender, target = tonumber(sender), tonumber(target)
    if not sender or not target or type(shareData) ~= "table" then return false end
    local request = airShareRequest(shareType, shareData)
    if not request then
        LbServer.warnOnce("AirShare:" .. tostring(shareType), "share type is not supported by tgiann-phone")
        return false
    end
    request.target = target
    return TDropSend(sender, request, true).ok == true
end

LbServer.export("AirShare", airShare)
LbServer.export("TDrop", airShare)

-- Phone & user

LbServer.export("GetEquippedPhoneNumber", function(target)
    return PhoneExports.getPhoneNumber(target)
end)

LbServer.export("GetSourceFromNumber", function(phoneNumber)
    return PhoneExports.getSourceByNumber(phoneNumber) or false
end)

LbServer.export("HasPhoneItem", function(source, phoneNumber)
    return PhoneExports.hasPhone(source, phoneNumber)
end)

LbServer.export("GetSettings", function(phoneNumber)
    local settings = PhoneExports.getPhoneSettings(phoneNumber) --[[@as table?]]
    if not settings then return nil end
    settings.airplaneMode = settings.flightMode == true
    settings.flightMode = nil
    settings.doNotDisturb = settings.doNotDisturb == true
    local streamer = settings.streamerMode --[[@as table?]]
    settings.streamerMode = type(streamer) == "table" and streamer.on == true
    settings.name = settings.profileName
    settings.locale = settings.language
    return settings
end)

LbServer.export("HasAirplaneMode", function(phoneNumber)
    return PhoneExports.isFlightModeOn(phoneNumber)
end)

LbServer.export("FactoryReset", function(phoneNumber)
    PhoneExports.factoryResetPhone(phoneNumber)
end)

AddEventHandler("tgiann-phone:hook:factoryReset", function(source, phoneNumber)
    LbServer.event("factoryReset", nil, source, phoneNumber)
end)

-- Notifications

---lb-phone notification data to this phone's notification. Buttons and thumbnails ride along in clickData.lbPhone.
local function toNotification(data)
    local avatarUrl = IsImageUrlAllowed(data.avatar)
    if not avatarUrl and data.showAvatar then avatarUrl = "" end
    local buttons = type(data.customData) == "table" and data.customData.buttons or nil
    return {
        app = LbPhoneCompat.toAppId(data.app),
        title = tostring(data.title or ""),
        message = data.content ~= nil and tostring(data.content) or nil,
        avatarUrl = avatarUrl,
        clickData = { lbPhone = { app = data.app, buttons = buttons, thumbnail = data.thumbnail } },
    }
end

LbServer.export("SendNotification", function(target, data)
    if type(data) ~= "table" then return nil end
    local notification = toNotification(data)
    local source = tonumber(target)
    if source and PhoneExports.isOnline(source) then
        PhoneExports.sessionOf(source)
        return AddPhoneNotification(source, notification)
    end
    local number = digits(target)
    if not number then return nil end
    return AddPhoneNotificationToNumber(number, notification)
end)

LbServer.export("NotifyEveryone", function(notify, data)
    if type(data) ~= "table" then return end
    NotificationExports.addNotificationToEveryone(toNotification(data), notify == "all")
end)

LbServer.export("EmergencyNotification", function(source, data)
    source = tonumber(source)
    if type(data) ~= "table" or not source or not PhoneExports.isOnline(source) then return nil end
    PhoneExports.sessionOf(source)
    return AddPhoneNotification(source, {
        app = "settings",
        title = tostring(data.title or ""),
        message = data.content ~= nil and tostring(data.content) or nil,
        clickData = { lbPhone = { emergency = true, icon = data.icon } },
    })
end)

-- Contacts

LbServer.export("AddContact", function(phoneNumber, data)
    if type(data) ~= "table" then return false end
    local name = ("%s %s"):format(data.firstname or "", data.lastname or "")
    local ok = ContactExports.addContact(phoneNumber, {
        name = name,
        number = data.number,
        avatarUrl = data.avatar,
        email = data.email,
        notes = data.address,
    })
    return ok
end)

-- Wallet: shown as a Bank notification (this phone has no separate wallet history)

LbServer.export("AddTransaction", function(phoneNumber, amount, title, image)
    local number = digits(phoneNumber)
    amount = tonumber(amount)
    if not number or not amount then return end
    title = tostring(title or ""):sub(1, 50)
    AddPhoneNotificationToNumber(number, {
        app = "bank",
        title = title,
        message = FormatMoney(amount),
        clickData = { lbPhone = { transaction = true, image = image } },
    })
    LbServer.event("onAddTransaction", nil, amount >= 0 and "received" or "paid", number, amount, title, image)
end)

-- Security

LbServer.export("GetPin", function(phoneNumber)
    return SecurityExports.getPhonePin(phoneNumber)
end)

LbServer.export("ResetSecurity", function(phoneNumber)
    SecurityExports.resetPhoneSecurity(phoneNumber)
end)

-- Mail

LbServer.export("SendMail", function(data)
    if type(data) ~= "table" then return false end
    local actions = nil
    if type(data.actions) == "table" then
        actions = {}
        for _, action in ipairs(data.actions) do
            if type(action) == "table" then
                actions[#actions + 1] = { label = action.label or action.name, data = action.data }
            end
        end
    end
    return MailExports.sendMail({
        to = data.to,
        from = data.sender,
        subject = data.subject,
        message = data.message,
        attachments = data.attachments,
        actions = actions,
    })
end)

LbServer.export("CreateMailAccount", function(address, password, cb)
    local ok, reason = MailExports.createMailAccount(address, password)
    LbServer.callback(cb, ok, reason)
    return ok, reason
end)

LbServer.export("GetEmailAddress", function(phoneNumber)
    return MailExports.getMailAddress(phoneNumber)
end)

LbServer.export("DeleteMail", function(id)
    return MailExports.deleteMail(id)
end)

AddEventHandler("tgiann-phone:hook:mailSent", function(mail)
    local actions = nil
    if type(mail.actions) == "table" then
        actions = {}
        for i, action in ipairs(mail.actions) do
            actions[i] = { label = action.label, name = action.label, data = action.data }
        end
    end
    LbServer.event("mail:mailSent", nil, {
        id = mail.id,
        to = mail.to,
        sender = mail.sender,
        subject = mail.subject,
        message = mail.message,
        attachments = mail.attachments,
        actions = actions,
        timestamp = mail.timestamp,
    })
end)

-- Messages

local function sendMessage(from, to, message, attachments, channelId)
    local ok, result = MessageExports.sendSms(from, to, { body = message, media = attachments, conversationId = channelId })
    if not ok or type(result) ~= "table" then return nil end
    local sent = result --[[@as PhoneSmsResult]]
    return { channelId = sent.conversationId, messageId = sent.messageId }
end

LbServer.export("SendMessage", function(from, to, message, attachments, cb, channelId)
    local result = sendMessage(from, to, message, attachments, channelId)
    LbServer.callback(cb, result)
    return result
end)

LbServer.export("SentMoney", function(from, to, amount)
    sendMessage(from, to, TEXTS.sentMoney:format(FormatMoney(tonumber(amount) or 0)))
end)

LbServer.export("SendCoords", function(from, to, coords)
    if type(coords) ~= "table" and type(coords) ~= "vector2" and type(coords) ~= "vector3" then return end
    local x = tonumber(coords.x or coords[1])
    local y = tonumber(coords.y or coords[2])
    if not x or not y then return end
    MessageExports.sendLocationMessage(from, to, x, y)
end)

AddEventHandler("tgiann-phone:hook:messageSent", function(app, fromAddress, toAddress, message)
    if app ~= "sms" then return end
    LbServer.event("messages:messageSent", nil, {
        channelId = message.conversationId,
        messageId = message.id,
        sender = fromAddress,
        recipient = toAddress,
        message = message.body or "",
        attachments = message.media and json.encode(message.media) or nil,
    })
end)
-- built from server_apps.tlua by cfx-lua-ls
