---Money cards in Messages: send money that lands at once, or ask for money that the other side pays with one tap.
---Cards are written by the server only (trusted attachments); their state lives in the card itself.

---requests being answered right now (double taps).
---@type table<number, true>
local answering = {}

---@param source number
---@return PhoneSession?, string?
local function sessionOf(source)
    local session = Sessions.getReady(source)
    local number = session and session:getNumber()
    if not session or not number then return nil end
    return session, number
end

---Direct peer of a conversation, or the typed number.
---@param number string
---@param data table
---@return string?
local function peerOf(number, data)
    if type(data.conversationId) == "number" then
        if not SmsMessenger.isMember(number, data.conversationId) then return nil end
        return SmsMessenger.getOtherMember(number, data.conversationId)
    end
    local to = type(data.to) == "string" and data.to:gsub("%D", "") or ""
    return NumberUtility.isNumber(to) and to ~= number and to or nil
end

---@param data table
---@return string?
local function noteOf(data)
    local note = type(data.note) == "string" and data.note:sub(1, 60) or nil
    return note ~= "" and note or nil
end

lib.callback.register("tgiann-phone:smsMoneySend",
    ---@param data any
    function(source, data)
        local session, number = sessionOf(source)
        if not session or not number or type(data) ~= "table" then return { ok = false } end
        local peer = peerOf(number, data)
        if not peer then return { ok = false, error = "UI_MONEY_NO_TARGET" } end
        local amount = math.floor(tonumber(data.amount) or 0)
        local ok, err = PhoneMoney.send(session, peer, amount, noteOf(data))
        if not ok then return { ok = false, error = err } end
        local message = SmsMessenger.send(number, peer, {
            conversationId = data.conversationId,
            attachment = { type = "money", mode = "send", status = "paid", amount = amount, note = noteOf(data) },
            trusted = true,
        })
        -- the money has moved: a card that could not be written must not read as a failure (a retry would pay twice)
        return { ok = true, message = message }
    end)

lib.callback.register("tgiann-phone:smsMoneyRequest",
    ---@param data any
    function(source, data)
        local session, number = sessionOf(source)
        if not session or not number or type(data) ~= "table" then return { ok = false } end
        local peer = peerOf(number, data)
        if not peer then return { ok = false, error = "UI_MONEY_NO_TARGET" } end
        local amount = math.floor(tonumber(data.amount) or 0)
        if amount < 1 or amount > config.money.maxTransfer then return { ok = false, error = "UI_MONEY_BAD_AMOUNT" } end
        local message = SmsMessenger.send(number, peer, {
            conversationId = data.conversationId,
            attachment = { type = "money", mode = "request", status = "pending", amount = amount, note = noteOf(data) },
            trusted = true,
        })
        return { ok = message ~= nil, message = message }
    end)

---Pay / decline (the asked side) or cancel (the asking side) a pending request.
lib.callback.register("tgiann-phone:smsMoneyAnswer",
    ---@param data any
    function(source, data)
        local session, number = sessionOf(source)
        if not session or not number or type(data) ~= "table" then return { ok = false } end
        local id = math.floor(tonumber(data.messageId) or 0)
        ---@type any
        local action = data.action
        if answering[id] then return { ok = false } end
        -- Taken before the first database wait: a double tap on Pay must not pay twice
        answering[id] = true
        local message = SmsMessenger.getMessage(id)
        local card = message and message.attachment
        if not card or card.type ~= "money" or card.mode ~= "request" or card.status ~= "pending" then
            answering[id] = nil
            return { ok = false, error = "UI_MONEY_REQUEST_CLOSED" }
        end
        local own = message.sender == number
        if not SmsMessenger.isMember(number, message.conversationId) or (action == "cancel") ~= own or (action ~= "pay" and action ~= "decline" and action ~= "cancel") then
            answering[id] = nil
            return { ok = false }
        end

        if action == "pay" then
            local ok, err = PhoneMoney.send(session, message.sender, card.amount, card.note)
            if not ok then
                answering[id] = nil
                return { ok = false, error = err }
            end
        end
        local status = action == "pay" and "paid" or action == "decline" and "declined" or "cancelled"
        local updated = SmsMessenger.setAttachment(id, { type = "money", mode = "request", status = status, amount = card.amount, note = card.note })
        answering[id] = nil
        if action ~= "cancel" then
            AddPhoneNotificationToNumber(message.sender, {
                app = "messages",
                category = "payment",
                title = FormatPhoneNumber(number),
                message = t(action == "pay" and "MONEY_NOTIF_REQUEST_PAID" or "MONEY_NOTIF_REQUEST_DECLINED", PhoneMoney.format(card.amount)),
                clickData = { app = "sms", conversationId = message.conversationId, address = number },
            })
        end
        return { ok = updated ~= nil, message = updated }
    end)
