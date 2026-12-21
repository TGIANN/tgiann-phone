---Disputes: the receiver pauses an unpaid invoice, the issuer, a business manager or a resolver job settles it.

local RESOLUTIONS = { rejected = true, reduced = true, cancelled = true }
local NOTE_MAX = 200
local LIST_MAX = 50

BillingDisputes = {}

---@param id number
---@param reason string
---@return boolean
function BillingDisputes.openDispute(id, reason)
    local time = BillingStore.now()
    return (MySQL.update.await("UPDATE tgiann_phone_invoices SET status = 'disputed', dispute_reason = ?, disputed_at = ?, updated_at = ? WHERE id = ? AND status = 'unpaid' AND dispute_reason IS NULL", {
        reason, time, time, id,
    }) or 0) == 1
end

---@param id number
---@param resolution "rejected"|"reduced"|"cancelled"
---@param note? string
---@param resolverCitizenid string
---@param resolverName string
function BillingDisputes.closeDispute(id, resolution, note, resolverCitizenid, resolverName)
    local time = BillingStore.now()
    MySQL.update.await("UPDATE tgiann_phone_invoices SET dispute_resolution = ?, dispute_note = NULLIF(?, ''), dispute_resolved_at = ?, dispute_resolver_citizenid = ?, dispute_resolver_name = ?, updated_at = ? WHERE id = ?", {
        resolution, note or "", time, resolverCitizenid, resolverName:sub(1, 64), time, id,
    })
end

---Lowers the total of an invoice, VAT and commission scale with it; open parts shrink from the last one.
---@param invoice BillingInvoice
---@param newTotal number
function BillingDisputes.reduceTotal(invoice, newTotal)
    local total = invoice.total
    local vat = total > 0 and math.floor(invoice.vat * newTotal / total) or 0
    local commission = total > 0 and math.floor(invoice.commission * newTotal / total) or 0
    MySQL.update.await("UPDATE tgiann_phone_invoices SET total = ?, subtotal = ?, vat = ?, commission = ?, updated_at = ? WHERE id = ?", {
        newTotal, newTotal - vat, vat, commission, BillingStore.now(), invoice.id,
    })
    local diff = total - newTotal
    if #invoice.installments == 0 or diff <= 0 then return end
    local parts = MySQL.query.await("SELECT id, amount FROM tgiann_phone_invoice_installments WHERE invoice_id = ? AND paid_at IS NULL ORDER BY seq DESC", { invoice.id }) or {}
    for i = 1, #parts do
        if diff <= 0 then break end
        local part = parts[i]
        local take = math.min(diff, part.amount)
        diff = diff - take
        if part.amount - take <= 0 then
            MySQL.update.await("DELETE FROM tgiann_phone_invoice_installments WHERE id = ?", { part.id })
        else
            BillingStore.reducePart(part.id, take)
        end
    end
end

---@return BillingInvoice[]
function BillingDisputes.openDisputes()
    local rows = MySQL.query.await("SELECT * FROM tgiann_phone_invoices WHERE status = 'disputed' ORDER BY disputed_at DESC LIMIT ?", { LIST_MAX }) or {}
    return BillingStore.hydrate(rows)
end

---Returns `result`.
---@param session PhoneSession
---@param id any
---@param reason any
---@return table
function BillingDisputes.dispute(session, id, reason)
    local settings = config.billing.disputes
    if not settings or not settings.active then return { ok = false, error = "UI_BILLING_UNAVAILABLE" } end
    local text = BillingRefunds.cleanText(reason, settings.reasonMax or NOTE_MAX)
    if not text or (utf8.len(text) or 0) < 3 then return { ok = false, error = "UI_BILLING_MSG_DISPUTE_INVALID" } end
    local invoiceId = tonumber(id) or 0
    if not BillingService.lock(invoiceId) then return { ok = false, error = "UI_BILLING_MSG_FAILED" } end
    local invoice = BillingStore.get(invoiceId)
    if not invoice or invoice.receiverCitizenid ~= session.citizenid then
        BillingService.unlock(invoiceId)
        return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" }
    end
    local opened = invoice.status == "unpaid" and not invoice.dispute and BillingDisputes.openDispute(invoiceId, text)
    BillingService.unlock(invoiceId)
    if not opened then return { ok = false, error = "UI_BILLING_MSG_NOT_DISPUTABLE" } end
    BillingStore.addEvent(invoiceId, "disputed", session.citizenid, nil, text)
    BillingService.push(BillingStore.reload(invoiceId))
    BillingService.notify(invoice.issuerCitizenid, nil, t("BILLING_NOTIF_DISPUTED", invoice.receiverName, invoice.ref), invoice.id, "business")
    return { ok = true, message = "UI_BILLING_MSG_DISPUTED" }
end

---@param invoice BillingInvoice
local function resumeDue(invoice)
    local shift = BillingStore.now() - (invoice.dispute and invoice.dispute.openedAt or BillingStore.now())
    if shift > 0 then BillingStore.shiftDue(invoice.id, shift) end
end

---Applies the outcome. Money moves first, so a failed refund leaves the dispute open.
---Returns `ok`, `errorKey`.
---@param session PhoneSession
---@param invoice BillingInvoice
---@param resolution "rejected"|"reduced"|"cancelled"
---@param newTotal? number
---@return boolean, string?
local function settle(session, invoice, resolution, newTotal)
    if resolution == "rejected" then
        if not BillingStore.transition(invoice.id, "unpaid", { "disputed" }) then return false, "UI_BILLING_MSG_NOT_PENDING" end
        resumeDue(invoice)
        return true
    end
    if resolution == "reduced" then
        local paid = invoice.paidAmount
        if not newTotal or newTotal < paid or newTotal >= invoice.total then return false, "UI_BILLING_MSG_RESOLVE_INVALID" end
        BillingDisputes.reduceTotal(invoice, newTotal)
        if newTotal + invoice.penalty <= paid then
            if BillingStore.transition(invoice.id, "paid", { "disputed" }) then
                TriggerEvent("tgiann-phone:invoicePaid", BillingStore.reload(invoice.id), invoice.receiverCitizenid)
            end
        else
            BillingStore.transition(invoice.id, "unpaid", { "disputed" })
            resumeDue(invoice)
        end
        return true
    end
    local refundable = BillingRefunds.refundable(invoice)
    if refundable > 0 then
        local ok, err = BillingRefunds.apply(invoice, refundable, { citizenid = session.citizenid, name = tgiLib.getCharacterName(session.xPlayer) }, nil)
        if not ok then return false, err end
    end
    BillingStore.transition(invoice.id, "cancelled", { "disputed" })
    return true
end

---Returns `result`.
---@param session PhoneSession
---@param id any
---@param resolution any
---@param note any
---@param newTotal any
---@return table
function BillingDisputes.resolveDispute(session, id, resolution, note, newTotal)
    if not RESOLUTIONS[resolution] then return { ok = false, error = "UI_BILLING_MSG_RESOLVE_INVALID" } end
    local total = tonumber(newTotal)
    if resolution == "reduced" and (not total or total ~= math.floor(total)) then return { ok = false, error = "UI_BILLING_MSG_RESOLVE_INVALID" } end
    local cleanNote = BillingRefunds.cleanText(note, NOTE_MAX)
    if not cleanNote and type(note) == "string" and note:find("%S") then return { ok = false, error = "UI_BILLING_MSG_RESOLVE_INVALID" } end
    local invoiceId = tonumber(id) or 0
    if not BillingService.lock(invoiceId) then return { ok = false, error = "UI_BILLING_MSG_FAILED" } end
    local invoice = BillingStore.get(invoiceId)
    if not invoice or not BillingAuth.canResolve(session, invoice) then
        BillingService.unlock(invoiceId)
        return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" }
    end
    if invoice.status ~= "disputed" then
        BillingService.unlock(invoiceId)
        return { ok = false, error = "UI_BILLING_MSG_NOT_PENDING" }
    end
    local ok, err = settle(session, invoice, resolution, total and math.floor(total) or nil)
    if ok then BillingDisputes.closeDispute(invoiceId, resolution, cleanNote, session.citizenid, tgiLib.getCharacterName(session.xPlayer)) end
    BillingService.unlock(invoiceId)
    if not ok then return { ok = false, error = err } end
    BillingStore.addEvent(invoiceId, "resolved", session.citizenid, resolution == "reduced" and total or nil, resolution)
    BillingService.push(BillingStore.reload(invoiceId))
    local message
    if resolution == "rejected" then
        message = t("BILLING_NOTIF_DISPUTE_REJECTED", invoice.ref)
    elseif resolution == "reduced" then
        message = t("BILLING_NOTIF_DISPUTE_REDUCED", invoice.ref, FormatMoney(math.floor(total --[[@as number]])))
    else
        message = t("BILLING_NOTIF_DISPUTE_CANCELLED", invoice.ref)
    end
    BillingService.notify(invoice.receiverCitizenid, nil, message, invoice.id, "invoice")
    return { ok = true, message = "UI_BILLING_MSG_RESOLVED" }
end

---Returns `result`.
---@param session PhoneSession
---@return table
function BillingDisputes.disputes(session)
    if not BillingAuth.isResolver(session) then return { ok = false, error = "UI_BILLING_MSG_NOT_ALLOWED" } end
    return { ok = true, invoices = BillingDisputes.openDisputes() }
end
