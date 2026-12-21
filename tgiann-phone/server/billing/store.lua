---Billing persistence: invoices, their line items, the event log and offline payouts.
local PAGE_SIZE = 30
BillingStore = { PAGE_SIZE = PAGE_SIZE }

---@return number
local function now()
    return os.time() * 1000
end
BillingStore.now = now

---@param count number
---@return string
local function placeholders(count)
    return ("?,"):rep(count):sub(1, -2)
end
---@param value any
---@return boolean
local function truthy(value)
    return value == true or value == 1
end

---@param row table<string, any>
---@return BillingInstallment
local function toInstallment(row)
    return {
        seq = row.seq,
        amount = row.amount,
        dueAt = row.due_at,
        paidAt = row.paid_at,
        penalty = row.penalty,
        overdueAt = row.overdue_at,
    }
end

---@param row table<string, any>
---@return string[]
local function photosOf(row)
    if row.photos then
        local list = json.decode(row.photos)
        if type(list) == "table" then return list end
    end
    if row.photo_url and row.photo_url ~= "" then return { row.photo_url } end
    return {}
end

---@param row table<string, any>
---@return BillingDispute?
local function disputeOf(row)
    if not row.dispute_reason then return nil end
    return {
        reason = row.dispute_reason,
        openedAt = row.disputed_at,
        resolution = row.dispute_resolution,
        note = row.dispute_note,
        resolvedAt = row.dispute_resolved_at,
        resolverName = row.dispute_resolver_name,
    }
end

---@param row table<string, any>
---@param items? table[]
---@param parts? BillingInstallment[]
---@return BillingInvoice
local function toInvoice(row, items, parts)
    parts = parts or {}
    local dueAt = row.due_at
    for i = 1, #parts do
        if not parts[i].paidAt then
            dueAt = parts[i].dueAt
            break
        end
    end
    local penalty, paidAmount = row.penalty or 0, row.paid_amount or 0
    return {
        id = row.id,
        ref = row.ref,
        senderType = row.sender_type,
        senderId = row.sender_id,
        senderLabel = row.sender_label,
        issuerCitizenid = row.issuer_citizenid,
        issuerName = row.issuer_name,
        receiverCitizenid = row.receiver_citizenid,
        receiverName = row.receiver_name,
        total = row.total,
        subtotal = row.subtotal > 0 and row.subtotal or row.total - row.vat,
        vatRate = tonumber(row.vat_rate) or 0,
        vat = row.vat,
        commission = row.commission,
        brandColor = row.brand_color,
        brandLogo = row.brand_logo,
        status = row.status,
        note = row.note,
        items = items or {},
        createdAt = row.created_at,
        paidAt = row.paid_at,
        dueAt = dueAt,
        overdueMode = row.overdue_mode or "none",
        penaltyMultiplier = tonumber(row.penalty_multiplier) or 1,
        penalty = penalty,
        paidAmount = paidAmount,
        amountDue = math.max(0, row.total + penalty - paidAmount),
        overdueAt = row.overdue_at,
        installments = parts,
        requireSignature = truthy(row.require_signature),
        signature = row.signature,
        signedAt = row.signed_at,
        photos = photosOf(row),
        refundedAmount = row.refunded_amount or 0,
        refundedAt = row.refunded_at,
        dispute = disputeOf(row),
    }
end

---@param rows table<string, any>[]
---@return BillingInvoice[]
function BillingStore.hydrate(rows)
    if not rows or #rows == 0 then return {} end
    ---@type number[], table<number, { label: string, price: number, quantity: number }[]>, number[], table<number, BillingInstallment[]>
    local ids, byId, splitIds, partsById = {}, {}, {}, {}
    for i = 1, #rows do
        local row = rows[i]
        ids[i] = row.id
        byId[row.id] = {}
        if (row.installment_count or 1) > 1 then
            splitIds[#splitIds + 1] = row.id
            partsById[row.id] = {}
        end
    end
    local itemRows = MySQL.query.await(("SELECT invoice_id, label, unit_price, quantity FROM tgiann_phone_invoice_items WHERE invoice_id IN (%s) ORDER BY id"):format(placeholders(#ids)), ids) or {}
    for i = 1, #itemRows do
        local item = itemRows[i]
        local list = byId[item.invoice_id]
        list[#list + 1] = { label = item.label, price = item.unit_price, quantity = item.quantity }
    end
    if #splitIds > 0 then
        local partRows = MySQL.query.await(("SELECT invoice_id, seq, amount, due_at, paid_at, penalty, overdue_at FROM tgiann_phone_invoice_installments WHERE invoice_id IN (%s) ORDER BY invoice_id, seq"):format(placeholders(#splitIds)), splitIds) or {}
        for i = 1, #partRows do
            local list = partsById[partRows[i].invoice_id]
            list[#list + 1] = toInstallment(partRows[i])
        end
    end
    ---@type table<integer, BillingInvoice>
    local out = {}
    for i = 1, #rows do out[i] = toInvoice(rows[i], byId[rows[i].id], partsById[rows[i].id]) end
    return out
end

---@param id number
---@return BillingInvoice?
function BillingStore.get(id)
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_invoices WHERE id = ?", { id })
    if not row then return nil end
    return BillingStore.hydrate({ row })[1]
end

---The invoice again after this request wrote to it. Nothing deletes invoices, so a missing row is a broken
---database and stops the request here.
---@param id number
---@return BillingInvoice
function BillingStore.reload(id)
    local invoice = BillingStore.get(id)
    if not invoice then error(("invoice %d is missing from tgiann_phone_invoices"):format(id)) end
    return invoice
end

---@param ref string
---@return BillingInvoice?
function BillingStore.getByRef(ref)
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_invoices WHERE ref = ?", { ref })
    if not row then return nil end
    return BillingStore.hydrate({ row })[1]
end

---@return string
local function newRef()
    for _ = 1, 8 do
        local ref = "INV-" .. lib.string.random("AAA111")
        if not MySQL.scalar.await("SELECT 1 FROM tgiann_phone_invoices WHERE ref = ?", { ref }) then return ref end
    end
    return "INV-" .. lib.string.random("AAAA1111")
end

---`parts`: empty for single payment invoices.
---Returns `id`, `ref`.
---@param data { sender: BillingSender, issuerCitizenid: string, issuerName: string, receiverCitizenid: string, receiverName: string, receiverNumber?: string, total: number, subtotal: number, vatRate: number, vat: number, commission: number, brandColor?: string, brandLogo?: string, status: BillingStatus, note?: string, createdAt: number, dueAt?: number, overdueMode: BillingOverdueMode, penaltyMultiplier: number, installmentCount: number, installmentDays: number, requireSignature: boolean, photos?: string[] }
---@param items BillingItemInput[]
---@param parts { seq: number, amount: number, dueAt: number }[]
---@return number, string
function BillingStore.insert(data, items, parts)
    local ref = newRef()
    local time = data.createdAt
    local id = MySQL.insert.await([[
        INSERT INTO tgiann_phone_invoices
            (ref, sender_type, sender_id, sender_label, issuer_citizenid, issuer_name, receiver_citizenid, receiver_name, receiver_number,
             total, subtotal, vat_rate, vat, commission, brand_color, brand_logo, status, note, created_at, updated_at,
             due_at, overdue_mode, penalty_multiplier, installment_count, installment_days, require_signature, photos)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULLIF(?, ''), ?, ?, ?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), ?, NULLIF(?, ''), ?, ?,
                NULLIF(?, 0), ?, ?, ?, ?, ?, NULLIF(?, ''))
    ]], {
        ref, data.sender.type, data.sender.id, data.sender.label, data.issuerCitizenid, data.issuerName,
        data.receiverCitizenid, data.receiverName, data.receiverNumber or "",
        data.total, data.subtotal, data.vatRate, data.vat, data.commission, data.brandColor or "", data.brandLogo or "",
        data.status, data.note or "", time, time,
        data.dueAt or 0, data.overdueMode, data.penaltyMultiplier, data.installmentCount, data.installmentDays,
        data.requireSignature and 1 or 0, data.photos and #data.photos > 0 and json.encode(data.photos) or "",
    })
    -- One multi-row insert per table instead of one round trip per line
    if #items > 0 then
        ---@type table<integer, string>, table<integer, number|string>
        local values, params = {}, {}
        for i = 1, #items do
            local item = items[i]
            values[i] = "(?, ?, ?, ?)"
            local n = (i - 1) * 4
            params[n + 1], params[n + 2], params[n + 3], params[n + 4] = id, item.label, item.price, item.quantity
        end
        MySQL.insert.await("INSERT INTO tgiann_phone_invoice_items (invoice_id, label, unit_price, quantity) VALUES " .. table.concat(values, ", "), params)
    end
    if #parts > 0 then
        ---@type table<integer, string>, table<integer, number>
        local values, params = {}, {}
        for i = 1, #parts do
            local part = parts[i]
            values[i] = "(?, ?, ?, ?)"
            local n = (i - 1) * 4
            params[n + 1], params[n + 2], params[n + 3], params[n + 4] = id, part.seq, part.amount, part.dueAt
        end
        MySQL.insert.await("INSERT INTO tgiann_phone_invoice_installments (invoice_id, seq, amount, due_at) VALUES " .. table.concat(values, ", "), params)
    end
    return id, ref
end

---Moves the due dates of an invoice and its parts later by `shift` ms.
---@param id number
---@param shift number
function BillingStore.shiftDue(id, shift)
    MySQL.update.await("UPDATE tgiann_phone_invoices SET due_at = due_at + ? WHERE id = ? AND due_at IS NOT NULL", { shift, id })
    MySQL.update.await("UPDATE tgiann_phone_invoice_installments SET due_at = due_at + ? WHERE invoice_id = ?", { shift, id })
end

---Stores the receiver's signature once.
---@param id number
---@param signature string
---@return boolean
function BillingStore.sign(id, signature)
    local time = now()
    return (MySQL.update.await("UPDATE tgiann_phone_invoices SET signature = ?, signed_at = ?, updated_at = ? WHERE id = ? AND signature IS NULL", { signature, time, time, id }) or 0) == 1
end

---@param id number
---@param amount number
function BillingStore.addPaid(id, amount)
    MySQL.update.await("UPDATE tgiann_phone_invoices SET paid_amount = paid_amount + ?, updated_at = ? WHERE id = ?", { amount, now(), id })
end

---Adds an overdue penalty to the invoice total and, for split invoices, to the part it came from.
---@param id number
---@param amount number
---@param partId? number
function BillingStore.addPenalty(id, amount, partId)
    if partId then MySQL.update.await("UPDATE tgiann_phone_invoice_installments SET penalty = penalty + ? WHERE id = ?", { amount, partId }) end
    MySQL.update.await("UPDATE tgiann_phone_invoices SET penalty = penalty + ?, updated_at = ? WHERE id = ?", { amount, now(), id })
end

---Marks a single payment invoice overdue once, only while it is unpaid.
---@param id number
---@param time number
---@return boolean
function BillingStore.markOverdue(id, time)
    return (MySQL.update.await("UPDATE tgiann_phone_invoices SET overdue_at = ?, updated_at = ? WHERE id = ? AND status = 'unpaid' AND overdue_at IS NULL", { time, time, id }) or 0) == 1
end

---@param partId number
---@param time number
---@return boolean
function BillingStore.markPartOverdue(partId, time)
    return (MySQL.update.await("UPDATE tgiann_phone_invoice_installments SET overdue_at = ? WHERE id = ? AND paid_at IS NULL AND overdue_at IS NULL", { time, partId }) or 0) == 1
end

---First unpaid part of a split invoice.
---@param invoiceId number
---@return { id: number, seq: number, amount: number, penalty: number, due_at: number }?
function BillingStore.nextPart(invoiceId)
    return MySQL.single.await("SELECT id, seq, amount, penalty, due_at FROM tgiann_phone_invoice_installments WHERE invoice_id = ? AND paid_at IS NULL ORDER BY seq LIMIT 1", { invoiceId })
end

---Every open part of a split invoice, first due first.
---@param invoiceId number
---@return { id: number, seq: number, amount: number, penalty: number }[]
function BillingStore.openParts(invoiceId)
    return MySQL.query.await("SELECT id, seq, amount, penalty FROM tgiann_phone_invoice_installments WHERE invoice_id = ? AND paid_at IS NULL ORDER BY seq", { invoiceId }) or {}
end

---Marks a part paid only while it is still open: the guard that stops double payments of a part.
---@param partId number
---@return boolean
function BillingStore.payPart(partId)
    return (MySQL.update.await("UPDATE tgiann_phone_invoice_installments SET paid_at = ? WHERE id = ? AND paid_at IS NULL", { now(), partId }) or 0) == 1
end

---@param partId number
function BillingStore.unpayPart(partId)
    MySQL.update.await("UPDATE tgiann_phone_invoice_installments SET paid_at = NULL WHERE id = ?", { partId })
end

---Lowers what is left of a part after a partial collection.
---@param partId number
---@param amount number
function BillingStore.reducePart(partId, amount)
    MySQL.update.await("UPDATE tgiann_phone_invoice_installments SET amount = amount - ? WHERE id = ?", { amount, partId })
end

---@param invoiceId number
---@return boolean
function BillingStore.hasOpenParts(invoiceId)
    return MySQL.scalar.await("SELECT 1 FROM tgiann_phone_invoice_installments WHERE invoice_id = ? AND paid_at IS NULL LIMIT 1", { invoiceId }) ~= nil
end

---Unpaid single payment invoices past their due date that the overdue rule has not handled yet.
---@param time number
---@param limit number
---@return { id: number, receiver_number?: string }[]
function BillingStore.overdueInvoices(time, limit)
    return MySQL.query.await([[
        SELECT id, receiver_number FROM tgiann_phone_invoices
        WHERE status = 'unpaid' AND installment_count <= 1 AND due_at IS NOT NULL AND due_at <= ? AND overdue_at IS NULL
        ORDER BY due_at LIMIT ?
    ]], { time, limit }) or {}
end

---Unpaid parts of unpaid invoices past their due date that the overdue rule has not handled yet.
---@param time number
---@param limit number
---@return { id: number, invoice_id: number, seq: number, amount: number, penalty: number, receiver_number?: string }[]
function BillingStore.overdueParts(time, limit)
    return MySQL.query.await([[
        SELECT p.id, p.invoice_id, p.seq, p.amount, p.penalty, i.receiver_number
        FROM tgiann_phone_invoice_installments p
        JOIN tgiann_phone_invoices i ON i.id = p.invoice_id
        WHERE p.paid_at IS NULL AND p.overdue_at IS NULL AND p.due_at <= ? AND i.status = 'unpaid'
        ORDER BY p.due_at LIMIT ?
    ]], { time, limit }) or {}
end

---Moves an invoice to a new status only while it is still in one of `from`: the guard that stops double payments.
---@param id number
---@param status BillingStatus
---@param from BillingStatus[]
---@return boolean
function BillingStore.transition(id, status, from)
    local time = now()
    local params = { status, time, status, time, id }
    for i = 1, #from do params[#params + 1] = from[i] end
    local affected = MySQL.update.await(("UPDATE tgiann_phone_invoices SET status = ?, updated_at = ?, paid_at = CASE WHEN ? = 'paid' THEN ? ELSE paid_at END WHERE id = ? AND status IN (%s)"):format(placeholders(#from)), params)
    return (affected or 0) == 1
end

---@param invoiceId number
---@param eventType string
---@param actor? string
---@param amount? number
---@param note? string
function BillingStore.addEvent(invoiceId, eventType, actor, amount, note)
    MySQL.insert.await("INSERT INTO tgiann_phone_invoice_events (invoice_id, type, actor_citizenid, amount, note, created_at) VALUES (?, ?, NULLIF(?, ''), ?, NULLIF(?, ''), ?)", {
        invoiceId, eventType, actor or "", amount or 0, note or "", now(),
    })
end

---Open invoices first (pending, unpaid, disputed), then the rest newest first.
---Returns `invoices`, `hasMore`.
---@param citizenid string
---@param offset number
---@return BillingInvoice[], boolean
function BillingStore.listReceived(citizenid, offset)
    local rows = MySQL.query.await([[
        SELECT * FROM tgiann_phone_invoices WHERE receiver_citizenid = ?
        ORDER BY (status IN ('pending', 'unpaid', 'disputed')) DESC, id DESC LIMIT ? OFFSET ?
    ]], { citizenid, PAGE_SIZE + 1, offset }) or {}
    local hasMore = #rows > PAGE_SIZE
    if hasMore then rows[#rows] = nil end
    return BillingStore.hydrate(rows), hasMore
end

---Invoices issued by the player himself, every invoice of the businesses he may see in full,
---and his own invoices of the other businesses he bills for.
---Returns `invoices`, `hasMore`.
---@param citizenid string
---@param senders BillingSender[]
---@param offset number
---@return BillingInvoice[], boolean
function BillingStore.listSent(citizenid, senders, offset)
    local clauses, params = { "(sender_type = 'player' AND sender_id = ?)" }, { citizenid }
    for i = 1, #senders do
        local sender = senders[i]
        if sender.type ~= "player" then
            if sender.role.viewAll then
                clauses[#clauses + 1] = "(sender_type = ? AND sender_id = ?)"
            else
                clauses[#clauses + 1] = "(sender_type = ? AND sender_id = ? AND issuer_citizenid = ?)"
            end
            params[#params + 1] = sender.type
            params[#params + 1] = sender.id
            if not sender.role.viewAll then params[#params + 1] = citizenid end
        end
    end
    params[#params + 1] = PAGE_SIZE + 1
    params[#params + 1] = offset
    local rows = MySQL.query.await(("SELECT * FROM tgiann_phone_invoices WHERE %s ORDER BY id DESC LIMIT ? OFFSET ?"):format(table.concat(clauses, " OR ")), params) or {}
    local hasMore = #rows > PAGE_SIZE
    if hasMore then rows[#rows] = nil end
    return BillingStore.hydrate(rows), hasMore
end

---@type table<string, string>
local BUSINESS_FILTERS = {
    open = "status IN ('pending', 'unpaid', 'disputed')",
    paid = "status = 'paid'",
    closed = "status IN ('declined', 'cancelled', 'refunded')",
}

---Every invoice issued in a business name, newest first, with the per-filter counts for the Business tab.
---`query`: receiver, issuer or invoice number, "" for none.
---Returns `invoices`, `hasMore`, `counts`.
---@param senderType string
---@param senderId string
---@param filter "all"|"open"|"paid"|"closed"
---@param query string
---@param offset number
---@return BillingInvoice[], boolean, { all: number, open: number, paid: number, closed: number }
function BillingStore.listBusiness(senderType, senderId, filter, query, offset)
    local where, params = { "sender_type = ?", "sender_id = ?" }, { senderType, senderId }
    if query ~= "" then
        local like = "%" .. query .. "%"
        where[#where + 1] = "(receiver_name LIKE ? OR issuer_name LIKE ? OR ref LIKE ?)"
        params[#params + 1], params[#params + 2], params[#params + 3] = like, like, like
    end
    local base = table.concat(where, " AND ")
    local counts = MySQL.single.await(([[
        SELECT COUNT(*) AS allCount, SUM(%s) AS openCount, SUM(%s) AS paidCount, SUM(%s) AS closedCount
        FROM tgiann_phone_invoices WHERE %s
    ]]):format(BUSINESS_FILTERS.open, BUSINESS_FILTERS.paid, BUSINESS_FILTERS.closed, base), params) or {}
    local listWhere = BUSINESS_FILTERS[filter] and (base .. " AND " .. BUSINESS_FILTERS[filter]) or base
    local listParams = { table.unpack(params) }
    listParams[#listParams + 1] = PAGE_SIZE + 1
    listParams[#listParams + 1] = offset
    local rows = MySQL.query.await(("SELECT * FROM tgiann_phone_invoices WHERE %s ORDER BY id DESC LIMIT ? OFFSET ?"):format(listWhere), listParams) or {}
    local hasMore = #rows > PAGE_SIZE
    if hasMore then rows[#rows] = nil end
    return BillingStore.hydrate(rows), hasMore, {
        all = tonumber(counts.allCount) or 0,
        open = tonumber(counts.openCount) or 0,
        paid = tonumber(counts.paidCount) or 0,
        closed = tonumber(counts.closedCount) or 0,
    }
end

---@param citizenid string
---@return BillingSummary
function BillingStore.summary(citizenid)
    local time = now()
    local row = MySQL.single.await([[
        SELECT
            SUM(i.status = 'unpaid') AS unpaidCount,
            COALESCE(SUM(CASE WHEN i.status = 'unpaid' THEN i.total + i.penalty - i.paid_amount ELSE 0 END), 0) AS unpaidTotal,
            SUM(i.status = 'pending') AS pendingCount,
            SUM(i.status = 'disputed') AS disputedCount,
            SUM(i.status = 'unpaid' AND (
                (i.installment_count <= 1 AND i.due_at IS NOT NULL AND i.due_at <= ?)
                OR EXISTS (SELECT 1 FROM tgiann_phone_invoice_installments p WHERE p.invoice_id = i.id AND p.paid_at IS NULL AND p.due_at <= ?)
            )) AS overdueCount
        FROM tgiann_phone_invoices i WHERE i.receiver_citizenid = ?
    ]], { time, time, citizenid }) or {}
    return {
        unpaidCount = tonumber(row.unpaidCount) or 0,
        unpaidTotal = tonumber(row.unpaidTotal) or 0,
        pendingCount = tonumber(row.pendingCount) or 0,
        overdueCount = tonumber(row.overdueCount) or 0,
        disputedCount = tonumber(row.disputedCount) or 0,
    }
end

---Money that left an invoice for someone other than the business: "vat" (removed from the economy), "commission" and city "tax".
---`job`: treasury job the city tax went to, nil for the billing treasury.
---@param kind "vat"|"commission"|"tax"
---@param amount number
---@param invoiceId number?
---@param job? string
function BillingStore.addLedger(kind, amount, invoiceId, job)
    MySQL.insert.await("INSERT INTO tgiann_phone_billing_ledger (kind, amount, invoice_id, job, created_at) VALUES (?, ?, ?, NULLIF(?, ''), ?)", { kind, amount, invoiceId, job or "", now() })
end

---City taxes collected into the billing treasury (not paid to a treasury job).
---@return number
function BillingStore.treasuryBalance()
    return tonumber(MySQL.scalar.await("SELECT COALESCE(SUM(amount), 0) FROM tgiann_phone_billing_ledger WHERE kind = 'tax' AND job IS NULL")) or 0
end

---Ledger totals per kind not paid to a treasury job; "vat" is the VAT removed from the economy.
---@return { vat: number, tax: number, commission: number }
function BillingStore.ledgerTotals()
    local rows = MySQL.query.await("SELECT kind, COALESCE(SUM(amount), 0) AS total FROM tgiann_phone_billing_ledger WHERE job IS NULL GROUP BY kind") or {}
    ---@type { vat: number, tax: number, commission: number }
    local totals = { vat = 0, tax = 0, commission = 0 }
    for i = 1, #rows do
        if totals[rows[i].kind] then totals[rows[i].kind] = tonumber(rows[i].total) or 0 end
    end
    return totals
end

---Open invoices of a citizen (pending, unpaid, disputed), newest first.
---@param citizenid string
---@param limit number
---@return BillingInvoice[]
function BillingStore.listOpen(citizenid, limit)
    local rows = MySQL.query.await([[
        SELECT * FROM tgiann_phone_invoices WHERE receiver_citizenid = ? AND status IN ('pending', 'unpaid', 'disputed')
        ORDER BY id DESC LIMIT ?
    ]], { citizenid, limit }) or {}
    return BillingStore.hydrate(rows)
end

---@param citizenid string
---@param amount number
---@param invoiceId number
function BillingStore.addPayout(citizenid, amount, invoiceId)
    MySQL.insert.await("INSERT INTO tgiann_phone_billing_payouts (citizenid, amount, invoice_id, created_at) VALUES (?, ?, ?, ?)", { citizenid, amount, invoiceId, now() })
end

---Removes and returns what an offline player earned from paid invoices.
---@param citizenid string
---@return number
function BillingStore.takePayouts(citizenid)
    local rows = MySQL.query.await("SELECT id, amount FROM tgiann_phone_billing_payouts WHERE citizenid = ?", { citizenid }) or {}
    if #rows == 0 then return 0 end
    local ids, total = {}, 0
    for i = 1, #rows do
        ids[i] = rows[i].id
        total = total + rows[i].amount
    end
    MySQL.update.await(("DELETE FROM tgiann_phone_billing_payouts WHERE id IN (%s)"):format(placeholders(#ids)), ids)
    return total
end
