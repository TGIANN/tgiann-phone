---Overdue sweep: applies the overdue rule once to every unpaid invoice or installment part past its due date.
local FormatMoney = __tlua['tgiann-phone/shared/main'].FormatMoney;

local BillingService = __tlua['tgiann-phone/server/billing/service'].BillingService;
local BillingStore = __tlua['tgiann-phone/server/billing/store'].BillingStore;

local BillingMoney = __tlua['tgiann-phone/server/billing/money'].BillingMoney;
local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;

local BillingCollection = {}

local BATCH = 100

local function notifyBoth(invoice, receiverNumber, message)
    BillingService.notify(invoice.receiverCitizenid, receiverNumber, message, invoice.id, "invoice")
    BillingService.notify(invoice.issuerCitizenid, nil, message, invoice.id, "business")
end

local function markOnly(invoice, remaining, receiverNumber)
    BillingStore.addEvent(invoice.id, "overdue", nil, remaining)
    notifyBoth(invoice, receiverNumber, t("BILLING_NOTIF_OVERDUE", invoice.ref, invoice.senderLabel))
end

---Multiplies what is left once by the invoice's penalty multiplier.
local function penalize(invoice, remaining, partId, receiverNumber)
    local add = math.floor(remaining * (invoice.penaltyMultiplier - 1))
    if add <= 0 then
        markOnly(invoice, remaining, receiverNumber)
        return
    end
    BillingStore.addPenalty(invoice.id, add, partId)
    BillingStore.addEvent(invoice.id, "penalty", nil, add)
    notifyBoth(invoice, receiverNumber, t("BILLING_NOTIF_PENALTY", invoice.ref, FormatMoney(remaining), FormatMoney(remaining + add)))
end

---Closes what the collection fully covered: the part, and the invoice once nothing is left open.
local function settle(invoice, partId)
    if partId then
        BillingStore.payPart(partId)
        if BillingStore.hasOpenParts(invoice.id) then return end
    end
    if BillingStore.transition(invoice.id, "paid", { "unpaid" }) then
        local paid = BillingStore.get(invoice.id)
        if paid then TriggerEvent("tgiann-phone:invoicePaid", paid, invoice.receiverCitizenid) end
    end
end

---@param remaining number amount due of the invoice or the part
local function applyRule(invoice, remaining, partId, receiverNumber)
    local mode = invoice.overdueMode
    if mode == "debt" then
        penalize(invoice, remaining, partId, receiverNumber)
        return
    end
    if mode ~= "partial" then
        markOnly(invoice, remaining, receiverNumber)
        return
    end
    local take = BillingMoney.collect(invoice, remaining)
    if take > 0 then
        BillingStore.addPaid(invoice.id, take)
        BillingMoney.credit(invoice, take, invoice.receiverName)
        BillingStore.addEvent(invoice.id, "collected", invoice.receiverCitizenid, take)
        notifyBoth(invoice, receiverNumber, t("BILLING_NOTIF_COLLECTED", FormatMoney(take), invoice.ref))
        remaining = remaining - take
        if remaining <= 0 then
            settle(invoice, partId)
            return
        end
        if partId then BillingStore.reducePart(partId, take) end
    end
    penalize(invoice, remaining, partId, receiverNumber)
end

---@return boolean handled
local function processInvoice(row, time)
    if not BillingService.lock(row.id) then return false end
    local invoice = BillingStore.get(row.id)
    local handled = invoice ~= nil and invoice.status == "unpaid" and #invoice.installments == 0 and BillingStore.markOverdue(row.id, time)
    if handled and invoice then applyRule(invoice, invoice.amountDue, nil, row.receiver_number) end
    BillingService.unlock(row.id)
    return handled
end

---@return boolean handled
local function processPart(row, time)
    local invoiceId = row.invoice_id
    if not BillingService.lock(invoiceId) then return false end
    local invoice = BillingStore.get(invoiceId)
    local handled = invoice ~= nil and invoice.status == "unpaid" and BillingStore.markPartOverdue(row.id, time)
    if handled and invoice then applyRule(invoice, row.amount + row.penalty, row.id, row.receiver_number) end
    BillingService.unlock(invoiceId)
    return handled
end

---Runs one pass over the overdue invoices and parts, then pushes every changed invoice.
function BillingCollection.sweep()
    local time = BillingStore.now()
    local touched = {}
    for _, row in ipairs(BillingStore.overdueInvoices(time, BATCH)) do
        if processInvoice(row, time) then touched[row.id] = true end
    end
    for _, row in ipairs(BillingStore.overdueParts(time, BATCH)) do
        if processPart(row, time) then touched[row.invoice_id] = true end
    end
    for id in pairs(touched) do
        local invoice = BillingStore.get(id)
        if invoice then BillingService.push(invoice) end
    end
end

MySQL.ready(function()
    CreateThread(function()
        while true do
            Wait(math.max(10, math.floor(tonumber(BillingService.setting("sweepSeconds")) or 60)) * 1000)
            if PhoneApps.isEnabled("billing") then BillingCollection.sweep() end
        end
    end)
end)
-- built from collection.tlua by cfx-lua-ls
