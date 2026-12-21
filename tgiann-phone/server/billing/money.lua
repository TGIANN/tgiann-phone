---Invoice money: tgiann-bank accounts while the bank runs, framework money otherwise.

BillingMoney = {}

local BANK = "tgiann-bank"

---@return boolean
function BillingMoney.bankActive()
    return IsResourceStarted(BANK)
end

---@param account TgiannBankAccount
---@return boolean
local function canPayFrom(account)
    if account.type == "player_main" then return true end
    if account.frozen then return false end
    local perms = account.perms
    return type(perms) == "table" and (perms.can_withdraw == true or perms.can_transfer == true)
end

---Money sources the payer may choose from.
---@param session PhoneSession
---@return BillingPayOption[]
function BillingMoney.options(session)
    local list = {}
    if BillingMoney.bankActive() then
        local accounts = exports[BANK]:GetPlayerAccounts(session.citizenid) or {}
        for i = 1, #accounts do
            local account = accounts[i]
            if canPayFrom(account) then
                list[#list + 1] = {
                    id = account.iban,
                    kind = account.type,
                    label = account.name,
                    balance = account.hideBalance ~= true and account.balance or nil,
                }
            end
        end
        return list
    end
    for i = 1, #config.billing.frameworkPayment do
        local moneyType = config.billing.frameworkPayment[i]
        list[#list + 1] = { id = moneyType, kind = moneyType, balance = tgiLib.getMoney(session.xPlayer, moneyType) }
    end
    return list
end

---@param session PhoneSession
---@param optionId string
---@return boolean
local function isOption(session, optionId)
    local options = BillingMoney.options(session)
    for i = 1, #options do
        if options[i].id == optionId then return true end
    end
    return false
end

---Takes `amount` from the payer for the invoice. Returns a lang key on failure.
---Returns `ok`, `errorKey`.
---@param session PhoneSession
---@param optionId string?
---@param amount number
---@param invoice BillingInvoice
---@return boolean, string?
function BillingMoney.debit(session, optionId, amount, invoice)
    if type(optionId) ~= "string" or not isOption(session, optionId) then return false, "UI_BILLING_MSG_NO_ACCOUNT" end
    if BillingMoney.bankActive() then
        local left = exports[BANK]:RemoveMoney(optionId, amount, invoice.senderLabel, invoice.ref, "invoice")
        if left == false or left == nil then return false, "UI_BILLING_MSG_NO_MONEY" end
        return true
    end
    if not tgiLib.removeMoney(session.xPlayer, optionId, amount) then return false, "UI_BILLING_MSG_NO_MONEY" end
    return true
end

---Takes up to `amount` from the receiver's main bank money for an overdue invoice, never below zero.
---Without tgiann-bank only online receivers can be charged.
---Returns `taken`.
---@param invoice BillingInvoice
---@param amount number
---@return number
function BillingMoney.collect(invoice, amount)
    if amount <= 0 then return 0 end
    local citizenid = invoice.receiverCitizenid
    if BillingMoney.bankActive() then
        local iban = exports[BANK]:GetMainIban(citizenid)
        if not iban then return 0 end
        local take = math.min(math.floor(tonumber(exports[BANK]:GetAccountBalance(iban)) or 0), amount)
        if take <= 0 then return 0 end
        local left = exports[BANK]:RemoveMoney(iban, take, t("BILLING_COLLECTION_REASON", invoice.ref), invoice.ref, "invoice")
        if left == false or left == nil then return 0 end
        return take
    end
    local xPlayer = tgiLib.getPlayerById(citizenid)
    if not xPlayer then return 0 end
    local take = math.min(math.floor(tonumber(tgiLib.getMoney(xPlayer, "bank")) or 0), amount)
    if take <= 0 or not tgiLib.removeMoney(xPlayer, "bank", take) then return 0 end
    return take
end

---`channel`: tgiann-bank history channel.
---@param iban? string
---@param amount number
---@param reason string
---@param invoice BillingInvoice
---@param channel string
---@return boolean
local function bankDeposit(iban, amount, reason, invoice, channel)
    return iban ~= nil and exports[BANK]:AddMoney(iban, amount, reason, invoice.ref, channel) ~= false
end

---@param citizenid string
---@param amount number
---@param reason string
---@param invoice BillingInvoice
---@param channel string
local function payCitizen(citizenid, amount, reason, invoice, channel)
    if amount <= 0 then return end
    if BillingMoney.bankActive() and bankDeposit(exports[BANK]:GetMainIban(citizenid), amount, reason, invoice, channel) then return end
    local xPlayer = tgiLib.getPlayerById(citizenid)
    if xPlayer then
        tgiLib.addMoney(xPlayer, "bank", amount)
    else
        BillingStore.addPayout(citizenid, amount, invoice.id)
    end
end

---@param job string
---@param amount number
---@param reason string
---@param invoice BillingInvoice
---@param channel string
local function payJob(job, amount, reason, invoice, channel)
    if amount <= 0 then return end
    if BillingMoney.bankActive() and bankDeposit(exports[BANK]:GetJobIbanFromName(job) or nil, amount, reason, invoice, channel) then return end
    tgiLib.AddJobMoney(job, amount)
end

---@return string?
local function treasuryJob()
    local job = config.billing.tax.treasuryJob
    return job and job ~= "" and job or nil
end

---Tax money of a city invoice goes to the treasury job when one is set, the billing treasury otherwise.
---@param amount number
---@param reason string
---@param invoice BillingInvoice
local function payCity(amount, reason, invoice)
    if amount <= 0 then return end
    local job = treasuryJob()
    if job then payJob(job, amount, reason, invoice, "tax") end
    BillingStore.addLedger("tax", amount, invoice.id, job)
end

---@param keyName string
---@param amount number
---@param reason string
---@param invoice BillingInvoice
local function payOwnable(keyName, amount, reason, invoice)
    if amount <= 0 then return end
    if BillingMoney.bankActive() and bankDeposit(exports[BANK]:GetOwnableIban(keyName), amount, reason, invoice, "invoice") then return end
    exports["tgiann-lib"]:ControlPanelAddMoney(keyName, amount)
end

---Splits one payment of an invoice: its share of the VAT leaves the economy (only the ledger records it),
---its share of the commission goes to the employee who issued it, the rest (penalties included) to the sender.
---@param invoice BillingInvoice
---@param amount number
---@param payerName string
function BillingMoney.credit(invoice, amount, payerName)
    if amount <= 0 then return end
    local gross = invoice.total + (invoice.penalty or 0)
    local vat, commission = 0, 0
    if gross > 0 then
        vat = math.floor((invoice.vat or 0) * amount / gross)
        commission = math.floor((invoice.commission or 0) * amount / gross)
    end
    local net = amount - vat - commission
    if invoice.senderType == "job" then
        payJob(invoice.senderId, net, payerName, invoice, "invoice")
    elseif invoice.senderType == "ownable" then
        payOwnable(invoice.senderId, net, payerName, invoice)
    elseif invoice.senderType == "city" then
        payCity(net, t("BILLING_TAX_REASON", invoice.ref), invoice)
    else
        payCitizen(invoice.senderId, net, payerName, invoice, "invoice")
    end
    if commission > 0 then
        payCitizen(invoice.issuerCitizenid, commission, t("BILLING_COMMISSION_REASON", invoice.senderLabel), invoice, "salary")
        BillingStore.addLedger("commission", commission, invoice.id)
    end
    if vat > 0 then BillingStore.addLedger("vat", vat, invoice.id) end
end

---@param iban any
---@param amount number
---@param reason string
---@param invoice BillingInvoice
---@return boolean
local function bankWithdraw(iban, amount, reason, invoice)
    local left = exports[BANK]:RemoveMoney(iban, amount, reason, invoice.ref, "invoice")
    return left ~= false and left ~= nil
end

---@param citizenid string
---@param amount number
---@param reason string
---@param invoice BillingInvoice
---@return boolean
local function takeCitizen(citizenid, amount, reason, invoice)
    if amount <= 0 then return true end
    if BillingMoney.bankActive() then
        local iban = exports[BANK]:GetMainIban(citizenid)
        if iban then return bankWithdraw(iban, amount, reason, invoice) end
    end
    local xPlayer = tgiLib.getPlayerById(citizenid)
    if not xPlayer then return false end
    return tgiLib.removeMoney(xPlayer, "bank", amount) and true or false
end

---@param job string
---@param amount number
---@param reason string
---@param invoice BillingInvoice
---@return boolean
local function takeJob(job, amount, reason, invoice)
    if amount <= 0 then return true end
    if BillingMoney.bankActive() then
        local iban = exports[BANK]:GetJobIbanFromName(job)
        if iban then return bankWithdraw(iban, amount, reason, invoice) end
    end
    return tgiLib.RemoveJobMoney(job, amount) and true or false
end

---@param amount number
---@param reason string
---@param invoice BillingInvoice
---@return boolean
local function takeCity(amount, reason, invoice)
    if amount <= 0 then return true end
    local job = treasuryJob()
    if job and not takeJob(job, amount, reason, invoice) then return false end
    BillingStore.addLedger("tax", -amount, invoice.id, job)
    return true
end

---@param keyName string
---@param amount number
---@param reason string
---@param invoice BillingInvoice
---@return boolean
local function takeOwnable(keyName, amount, reason, invoice)
    if amount <= 0 then return true end
    if BillingMoney.bankActive() then
        local iban = exports[BANK]:GetOwnableIban(keyName)
        if iban then return bankWithdraw(iban, amount, reason, invoice) end
    end
    return exports["tgiann-lib"]:ControlPanelRemoveMoney(keyName, amount) == true
end

---@param invoice BillingInvoice
---@param amount number
---@param reason string
---@return boolean
local function takeSender(invoice, amount, reason)
    if invoice.senderType == "job" then return takeJob(invoice.senderId, amount, reason, invoice) end
    if invoice.senderType == "ownable" then return takeOwnable(invoice.senderId, amount, reason, invoice) end
    if invoice.senderType == "city" then return takeCity(amount, reason, invoice) end
    return takeCitizen(invoice.senderId, amount, reason, invoice)
end

---@param invoice BillingInvoice
---@param amount number
---@param reason string
local function giveSender(invoice, amount, reason)
    if invoice.senderType == "job" then
        payJob(invoice.senderId, amount, reason, invoice, "invoice")
    elseif invoice.senderType == "ownable" then
        payOwnable(invoice.senderId, amount, reason, invoice)
    elseif invoice.senderType == "city" then
        payCity(amount, reason, invoice)
    else
        payCitizen(invoice.senderId, amount, reason, invoice, "invoice")
    end
end

---Sends `amount` of a paid invoice back to the receiver, reversing the split of `credit`:
---the sender returns its share, the issuer his commission (the sender covers it when he can't), the VAT share
---left the economy on payment so it is created again, the receiver always gets the full `amount` back.
---Returns `ok`, `errorKey`.
---@param invoice BillingInvoice
---@param amount number
---@return boolean, string?
function BillingMoney.refund(invoice, amount)
    if amount <= 0 then return true end
    local gross = invoice.total + (invoice.penalty or 0)
    local vat, commission = 0, 0
    if gross > 0 then
        vat = math.floor((invoice.vat or 0) * amount / gross)
        commission = math.floor((invoice.commission or 0) * amount / gross)
    end
    local net = amount - vat - commission
    local reason = t("BILLING_REFUND_REASON", invoice.ref)
    if not takeSender(invoice, net, reason) then return false, "UI_BILLING_MSG_REFUND_NO_MONEY" end
    if commission > 0 then
        if not takeCitizen(invoice.issuerCitizenid, commission, reason, invoice) and not takeSender(invoice, commission, reason) then
            giveSender(invoice, net, reason)
            return false, "UI_BILLING_MSG_REFUND_NO_MONEY"
        end
        BillingStore.addLedger("commission", -commission, invoice.id)
    end
    if vat > 0 then BillingStore.addLedger("vat", -vat, invoice.id) end
    payCitizen(invoice.receiverCitizenid, amount, reason, invoice, "invoice")
    return true
end

---Hands out the bank money an offline player earned from invoices while away.
---@param session PhoneSession
function BillingMoney.claimPayouts(session)
    local amount = BillingStore.takePayouts(session.citizenid)
    if amount > 0 then tgiLib.addMoney(session.xPlayer, "bank", amount) end
end
