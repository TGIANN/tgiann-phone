---Person to person money of the phone (bank app without tgiann-bank, money cards in Messages).
---tgiann-bank moves it between main accounts while it runs; otherwise the framework bank money is used and an
---offline receiver gets it when their phone next opens.
PhoneMoney = {}

local BANK = "tgiann-bank"

---@return boolean
function PhoneMoney.bankActive()
    return GetResourceState(BANK) == "started"
end

---@param amount number
---@return string
function PhoneMoney.format(amount)
    local formatted = tostring(math.floor(tonumber(amount) or 0)):reverse():gsub("(%d%d%d)", "%1,"):reverse():gsub("^,", "")
    return "$" .. formatted
end

-- tgiann-bank Transfer refusals the phone has a UI_BANK_MSG_ text for
local BANK_REASONS = { NO_ACCOUNT = true, NO_PERMISSION = true, INVALID_AMOUNT = true, NO_MONEY_ACCOUNT = true }

---Who money sent to a phone number reaches (NumberUtility.resolveHolder).
---@param number string
---@return { citizenid: string, name: string, number: string }?
function PhoneMoney.target(number)
    number = type(number) == "string" and number:gsub("%D", "") or ""
    local citizenid, name = NumberUtility.resolveHolder(number)
    if not citizenid then return nil end
    return { citizenid = citizenid, name = name or FormatPhoneNumber(number), number = number }
end

---@param citizenid string
---@param cb fun(source: number, session: PhoneSession)
function PhoneMoney.forEachSession(citizenid, cb)
    for source, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session.citizenid == citizenid then cb(source, session) end
    end
end

---Bank money the player can send.
---@param session PhoneSession
---@return number
function PhoneMoney.balance(session)
    if PhoneMoney.bankActive() then
        local iban = exports[BANK]:GetMainIban(session.citizenid)
        return iban and math.floor(tonumber(exports[BANK]:GetAccountBalance(iban)) or 0) or 0
    end
    return math.floor(tonumber(tgiCore.getMoney(session.xPlayer, "bank")) or 0)
end

---@param citizenid string
local function pushBalance(citizenid)
    if PhoneMoney.bankActive() then return end
    PhoneMoney.forEachSession(citizenid, function(source, session)
        TriggerClientEvent("tgiann-phone:bankDelta", source, { type = "balance", iban = session:getNumber() or "", balance = PhoneMoney.balance(session) })
    end)
end

---ai-core: one transfer with both ledger rows to an online receiver, straight into a stored character's bank otherwise
---(no payout waits for the phone). The open bank apps follow ai-core's money changes.
---@param session PhoneSession
---@param target { citizenid: string, name: string, number: string }
---@param amount number
---@return boolean ok
---@return string? errorKey
---@return { citizenid: string, name: string, number: string }? target
local function sendAiCore(session, target, amount)
    local senderName = session:getDisplayName()
    local reason = t("MONEY_LEDGER_TRANSFER", senderName, target.name):sub(1, 64)
    local notification = { app = "bank", category = "transfer", title = t("BANK_NOTIF_TITLE"), message = t("MONEY_NOTIF_RECEIVED", senderName, PhoneMoney.format(amount)) }
    local xSender = tgiCore.getPlayer(session.source)
    if not xSender then return false, "UI_MONEY_FAILED" end
    local xTarget = tgiCore.getPlayerById(target.citizenid)
    if xTarget then
        if not tgiCore.TransferMoney(xSender, xTarget, "bank", amount, reason) then
            return false, "UI_MONEY_NO_MONEY"
        end
        PhoneMoney.forEachSession(target.citizenid, function(source) AddPhoneNotification(source, notification) end)
        return true, nil, target
    end

    if not tgiCore.removeMoney(xSender, "bank", amount, reason) then return false, "UI_MONEY_NO_MONEY" end
    if not tgiCore.AddMoneyByCid(target.citizenid, "bank", amount, reason) then
        tgiCore.addMoney(xSender, "bank", amount, reason)
        return false, "UI_MONEY_FAILED"
    end
    AddPhoneNotificationToNumber(target.number, notification)
    return true, nil, target
end

---Sends `amount` from the session's bank money to the holder of `number`. Returns a lang key on failure.
---@param session PhoneSession
---@param number string
---@param amount number
---@param note? string
---@return boolean ok
---@return string? errorKey
---@return { citizenid: string, name: string, number: string }? target
function PhoneMoney.send(session, number, amount, note)
    amount = math.floor(tonumber(amount) or 0)
    if amount < 1 or amount > config.money.maxTransfer then return false, "UI_MONEY_BAD_AMOUNT" end
    local target = PhoneMoney.target(number)
    if not target then return false, "UI_MONEY_NO_TARGET" end
    if target.citizenid == session.citizenid then return false, "UI_MONEY_SELF" end

    if PhoneMoney.bankActive() then
        local iban = exports[BANK]:GetMainIban(session.citizenid)
        if not iban then return false, "UI_MONEY_NO_ACCOUNT" end
        local result = exports[BANK]:Transfer(session.citizenid, iban, target.number, amount, note)
        if type(result) ~= "table" or result.success ~= true then
            -- the bank's reason when the phone has a text for it (no money, no permission...)
            local reason = type(result) == "table" and BANK_REASONS[result.message]
            return false, reason and ("UI_BANK_MSG_" .. result.message) or "UI_MONEY_FAILED"
        end
        return true, nil, target
    end

    if config.framework == "aicore" then return sendAiCore(session, target, amount) end

    if not tgiCore.removeMoney(session.xPlayer, "bank", amount) then return false, "UI_MONEY_NO_MONEY" end
    local xTarget = tgiCore.getPlayerById(target.citizenid)
    local senderName = session:getDisplayName()
    if xTarget then
        tgiCore.addMoney(xTarget, "bank", amount)
        PhoneMoney.forEachSession(target.citizenid, function(source)
            AddPhoneNotification(source, { app = "bank", category = "transfer", title = t("BANK_NOTIF_TITLE"), message = t("MONEY_NOTIF_RECEIVED", senderName, PhoneMoney.format(amount)) })
        end)
        pushBalance(target.citizenid)
    else
        MySQL.insert.await("INSERT INTO tgiann_phone_money_payouts (citizenid, amount, sender_name, created_at) VALUES (?, ?, ?, ?)", { target.citizenid, amount, senderName, os.time() })
    end
    pushBalance(session.citizenid)
    return true, nil, target
end

---Pays out money sent while the player was away (framework mode only).
---@param session PhoneSession
function PhoneMoney.claim(session)
    if PhoneMoney.bankActive() or not session.xPlayer then return end
    local rows = MySQL.query.await("SELECT id, amount FROM tgiann_phone_money_payouts WHERE citizenid = ?", { session.citizenid }) or {}
    if #rows == 0 then return end
    local total = 0
    for i = 1, #rows do
        -- Only the call whose DELETE removed the row pays it: parallel opens read the same rows
        if MySQL.update.await("DELETE FROM tgiann_phone_money_payouts WHERE id = ?", { rows[i].id }) == 1 then
            total = total + rows[i].amount
        end
    end
    if total <= 0 then return end
    tgiCore.addMoney(session.xPlayer, "bank", total)
    AddPhoneNotification(session.source, { app = "bank", category = "transfer", title = t("BANK_NOTIF_TITLE"), message = t("MONEY_NOTIF_AWAY", PhoneMoney.format(total)) })
end
