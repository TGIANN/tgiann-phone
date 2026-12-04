---Refunds: money of a paid invoice sent back to the receiver, in full or in parts.
BillingRefunds = {}

---@param id number
---@param amount number
---@param actor { citizenid?: string, name: string }
---@param reason? string
function BillingStore.addRefund(id, amount, actor, reason)
    local time = BillingStore.now()
    MySQL.insert.await("INSERT INTO tgiann_phone_invoice_refunds (invoice_id, amount, actor_citizenid, actor_name, reason, created_at) VALUES (?, ?, NULLIF(?, ''), ?, NULLIF(?, ''), ?)", {
        id, amount, actor.citizenid or "", (actor.name or ""):sub(1, 64), reason or "", time,
    })
    MySQL.update.await("UPDATE tgiann_phone_invoices SET refunded_amount = refunded_amount + ?, refunded_at = ?, updated_at = ? WHERE id = ?", { amount, time, time, id })
    local row = MySQL.single.await("SELECT status, total, penalty, paid_amount, refunded_amount FROM tgiann_phone_invoices WHERE id = ?", { id })
    if not row or row.status ~= "paid" then return end
    local paid = row.paid_amount > 0 and row.paid_amount or row.total + row.penalty
    if row.refunded_amount >= paid then BillingStore.transition(id, "refunded", { "paid" }) end
end

---@param id number
---@return BillingRefund[]
function BillingStore.refundsOf(id)
    local rows = MySQL.query.await("SELECT id, amount, actor_name, reason, created_at FROM tgiann_phone_invoice_refunds WHERE invoice_id = ? ORDER BY created_at, id", { id }) or {}
    local list = {}
    for i = 1, #rows do
        local row = rows[i]
        list[i] = { id = row.id, amount = row.amount, actorName = row.actor_name, reason = row.reason, createdAt = row.created_at }
    end
    return list
end

---What the receiver paid so far. Paid invoices from before `paid_amount` was tracked count as paid in full.
---@param invoice BillingInvoice
---@return number
function BillingRefunds.paidOf(invoice)
    if invoice.paidAmount > 0 then return invoice.paidAmount end
    if invoice.status == "paid" or invoice.status == "refunded" then return invoice.total + (invoice.penalty or 0) end
    return 0
end

---@param invoice BillingInvoice
---@return number
function BillingRefunds.refundable(invoice)
    return math.max(0, BillingRefunds.paidOf(invoice) - (invoice.refundedAmount or 0))
end

---Moves the money and records the refund. Call it under the invoice lock.
---@param invoice BillingInvoice
---@param amount number
---@param actor { citizenid?: string, name: string }
---@param reason? string
---@return boolean ok
---@return string? errorKey
function BillingRefunds.apply(invoice, amount, actor, reason)
    local ok, err = BillingMoney.refund(invoice, amount)
    if not ok then return false, err end
    BillingStore.addRefund(invoice.id, amount, actor, reason)
    BillingStore.addEvent(invoice.id, "refunded", actor.citizenid, amount, reason)
    return true
end

---@param value any
---@param max number
---@return string?
function BillingRefunds.cleanText(value, max)
    if type(value) ~= "string" then return nil end
    local text = value:gsub("^%s+", ""):gsub("%s+$", "")
    if text == "" then return nil end
    local length = utf8.len(text)
    if not length or length > max then return nil end
    return text
end

---Refunds a paid invoice; `amount` nil sends back everything left.
---@param invoiceId number
---@param amount? number
---@param actor { citizenid?: string, name: string }
---@param reason? string
---@return boolean ok
---@return string? errorKey
---@return number? amount
function BillingRefunds.run(invoiceId, amount, actor, reason)
    if not BillingService.lock(invoiceId) then return false, "UI_BILLING_MSG_FAILED" end
    local invoice = BillingStore.get(invoiceId)
    if not invoice then
        BillingService.unlock(invoiceId)
        return false, "UI_BILLING_MSG_NOT_FOUND"
    end
    local left = invoice.status == "paid" and BillingRefunds.refundable(invoice) or 0
    amount = amount or left
    if left <= 0 or amount < 1 or amount > left then
        BillingService.unlock(invoiceId)
        return false, "UI_BILLING_MSG_REFUND_INVALID"
    end
    local ok, err = BillingRefunds.apply(invoice, amount, actor, reason)
    BillingService.unlock(invoiceId)
    if not ok then return false, err end
    local fresh = BillingStore.get(invoiceId) --[[@as BillingInvoice]]
    BillingService.push(fresh)
    BillingService.notify(invoice.receiverCitizenid, nil, t("BILLING_NOTIF_REFUNDED", invoice.ref, FormatMoney(amount), invoice.senderLabel), invoice.id, "invoice")
    TriggerEvent("tgiann-phone:invoiceRefunded", fresh, amount)
    return true, nil, amount
end

---@param session PhoneSession
---@param id any
---@param amount any
---@param reason any
---@return table result
function BillingService.refund(session, id, amount, reason)
    local settings = config.billing.refunds
    if not settings or not settings.active then return { ok = false, error = "UI_BILLING_UNAVAILABLE" } end
    local invoice = BillingStore.get(tonumber(id) or 0)
    if not invoice or not BillingAuth.canCancel(session, invoice) then return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" } end
    local value = tonumber(amount)
    if not value or value ~= math.floor(value) or value < 1 then return { ok = false, error = "UI_BILLING_MSG_REFUND_INVALID" } end
    local note
    if reason ~= nil and reason ~= "" then
        note = BillingRefunds.cleanText(reason, settings.reasonMax or 120)
        if not note and type(reason) == "string" and reason:find("%S") then return { ok = false, error = "UI_BILLING_MSG_REFUND_INVALID" } end
    end
    local actor = { citizenid = session.citizenid, name = tgiCore.getCharacterName(session.xPlayer) }
    local ok, err = BillingRefunds.run(invoice.id, math.floor(value), actor, note)
    if not ok then return { ok = false, error = err } end
    return { ok = true, message = "UI_BILLING_MSG_REFUNDED", params = { math.floor(value) } }
end
