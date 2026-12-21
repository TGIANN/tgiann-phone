---Billing exports for other scripts. Script calls skip the in-app permission checks: the caller decides.

---Returns `citizenid`, `name`.
---@param src number
---@return string?, string?
local function playerOf(src)
    local xPlayer = tgiLib.getPlayer(src)
    if not xPlayer then return nil end
    return tostring(xPlayer:getCid()), xPlayer:getCharacterName()
end

---@param target { kind: "source"|"number"|"citizenid", value: string|number }
---@return { citizenid: string, name: string, number?: string }?
local function receiverOf(target)
    if type(target) ~= "table" then return nil end
    if target.kind == "source" then
        local cid, name = playerOf(tonumber(target.value) or -1)
        if not cid then return nil end
        local session = Sessions.get(tonumber(target.value) --[[@as number]])
        return { citizenid = cid, name = name --[[@as string]], number = session and session:getNumber() or nil }
    end
    if target.kind == "number" then
        local number = tostring(target.value or ""):gsub("%D", "")
        local row = MySQL.single.await("SELECT holder_citizenid, holder_name FROM tgiann_phone_numbers WHERE number = ?", { number })
        if not row or not row.holder_citizenid then return nil end
        return { citizenid = row.holder_citizenid, name = row.holder_name or number, number = number }
    end
    if target.kind == "citizenid" and type(target.value) == "string" then
        local cid = target.value --@as string
        return { citizenid = cid, name = tgiLib.GetCharacterNameByCid(cid) or cid }
    end
    return nil
end

---Full invoice: explicit sender, line items, optional note. `vat = true` adds the VAT of the sender (admin panel rates).
---Payment terms (`dueDays`, `installments`, `requireSignature`, `photos`) follow the same limits as the app; a single `photoUrl` is still accepted.
---`commission` is the issuer's share in money (at most the item total), paid to the issuer as the invoice is paid; it needs an `issuer`.
---Returns `invoice`, `errorKey`, `params`.
---@param data { sender: BillingSender, issuer?: number|string, target: { kind: "source"|"number"|"citizenid", value: string|number }, items: BillingItemInput[], note?: string, requireAccept?: boolean, vat?: boolean, commission?: number, dueDays?: number, installments?: { count: number, days: number }, requireSignature?: boolean, photos?: string[], photoUrl?: string }
---@return BillingInvoice?, string?, any[]?
local function CreateInvoice(data)
    if type(data) ~= "table" or type(data.sender) ~= "table" or not data.sender.type or not data.sender.id then return nil, "UI_BILLING_MSG_INVALID" end
    local terms, termsErr, termsParams = BillingService.cleanTerms(data)
    if not terms then return nil, termsErr, termsParams end
    local receiver = receiverOf(data.target)
    if not receiver then return nil, "UI_BILLING_MSG_NO_TARGET" end
    local issuerCid, issuerName
    local issuer = data.issuer
    if type(issuer) == "number" then issuerCid, issuerName = playerOf(issuer) end
    -- a citizenid: the character's name is shown as the issuer, online or not
    if type(issuer) == "string" then issuerCid, issuerName = issuer, tgiLib.GetCharacterNameByCid(issuer) or issuer end
    local items, total = {}, 0
    for i = 1, math.min(#(data.items or {}), config.billing.maxItems) do
        local item = data.items[i]
        local price, quantity = math.floor(tonumber(item.price) or 0), math.max(1, math.floor(tonumber(item.quantity) or 1))
        if price > 0 then
            items[#items + 1] = { label = tostring(item.label or "-"):sub(1, 40), price = price, quantity = quantity }
            total = total + price * quantity
        end
    end
    if #items == 0 then return nil, "UI_BILLING_MSG_INVALID" end
    -- without an issuer the commission would be paid to the sender id as if it were a character
    local commission = issuerCid and math.floor(tonumber(data.commission) or 0) or 0
    if commission ~= commission or commission < 0 then commission = 0 end
    commission = math.min(commission, total)
    local sender = { type = data.sender.type, id = tostring(data.sender.id), label = tostring(data.sender.label or data.sender.id):sub(1, 64) }
    local invoice = BillingService.insert({
        sender = sender,
        issuerCitizenid = issuerCid or tostring(data.sender.id),
        issuerName = issuerName or tostring(data.sender.label or data.sender.id),
        receiver = receiver,
        items = items,
        subtotal = total,
        vatRate = data.vat == true and BillingBusiness.vatRate(sender) or 0,
        commission = commission,
        note = type(data.note) == "string" and data.note:sub(1, 200) or nil,
        pending = data.requireAccept == true,
        dueDays = terms.dueDays,
        installments = terms.installments,
        requireSignature = terms.requireSignature,
        photos = terms.photos,
    })
    return invoice
end
Export("CreateInvoice", CreateInvoice)
BillingApi = {}

BillingApi.createInvoice = CreateInvoice

---Short form: one line item, issued by a player as his job (when he can bill for it) or as himself.
---`src`: issuing player.
---`targetSrc`: receiving player.
---Returns `invoice`, `errorKey`.
Export("SendInvoice",
    ---@param src number
    ---@param targetSrc number
    ---@param amount number
    ---@param reason string
    ---@param senderType? "job"|"player"
    ---@return BillingInvoice?, string?
    function(src, targetSrc, amount, reason, senderType)
        local session = Sessions.getOrCreate(src)
        if not session then return nil, "UI_BILLING_MSG_INVALID" end
        local senders = BillingAuth.senders(session)
        local sender
        for i = 1, #senders do
            if senders[i].type == (senderType or "job") then sender = senders[i] break end
        end
        sender = sender or { type = "player", id = session.citizenid, label = tgiLib.getCharacterName(session.xPlayer) }
        return CreateInvoice({
            sender = sender,
            issuer = src,
            target = { kind = "source", value = targetSrc },
            items = { { label = reason, price = amount, quantity = 1 } },
        })
    end)

---`id`: invoice id or ref.
Export("GetInvoice",
    ---@param id number|string
    ---@return BillingInvoice?
    function(id)
        if type(id) == "string" and id:find("^INV%-") then return BillingStore.getByRef(id) end
        return BillingStore.get(tonumber(id) or 0)
    end)

---Returns `invoices`, `hasMore`.
Export("GetReceivedInvoices",
    ---@param citizenid string
    ---@param offset? number
    ---@return BillingInvoice[], boolean
    function(citizenid, offset)
        return BillingStore.listReceived(citizenid, offset or 0)
    end)

Export("GetBillingSummary",
    ---@param citizenid string
    ---@return BillingSummary
    function(citizenid)
        return BillingStore.summary(citizenid)
    end)

Export("HasUnpaidInvoices",
    ---@param citizenid string
    ---@return boolean
    function(citizenid)
        return BillingStore.summary(citizenid).unpaidCount > 0
    end)

---True when what the citizen still owes on unpaid invoices (penalties included, paid parts left out) is above `amount`.
---`amount`: invalid or negative counts as 0.
---@param citizenid string
---@param amount any
---@return boolean
function BillingApi.unpaidTotalOver(citizenid, amount)
    local limit = tonumber(amount) or 0
    if limit ~= limit or limit < 0 then limit = 0 end
    return BillingStore.summary(citizenid).unpaidTotal > limit
end

---`citizenid`: citizenid, or the source of an online player.
---`amount`: invalid or negative counts as 0.
Export("HasUnpaidInvoicesOver",
    ---@param citizenid (string|number)?
    ---@param amount number
    ---@return boolean
    function(citizenid, amount)
        if type(citizenid) == "number" then citizenid = playerOf(citizenid) end
        if type(citizenid) ~= "string" then return false end
        return BillingApi.unpaidTotalOver(citizenid, amount)
    end)

---Open invoices of a citizen (pending, unpaid, disputed), newest first. `label` is the first line item, `amount` what is still owed.
---@param citizenid string
---@return BillingOpenInvoice[]
local function GetUnpaidInvoices(citizenid)
    if type(citizenid) ~= "string" then return {} end
    local rows = MySQL.query.await([[
        SELECT i.id, i.ref, i.sender_label, i.sender_type, i.status, i.total, i.penalty, i.paid_amount, i.due_at, i.created_at,
            (SELECT it.label FROM tgiann_phone_invoice_items it WHERE it.invoice_id = i.id ORDER BY it.id LIMIT 1) AS label
        FROM tgiann_phone_invoices i
        WHERE i.receiver_citizenid = ? AND i.status IN ('pending', 'unpaid', 'disputed')
        ORDER BY i.id DESC
    ]], { citizenid }) or {}
    local list = {}
    for i = 1, #rows do
        local row = rows[i]
        list[i] = {
            id = row.id,
            ref = row.ref,
            label = row.label or row.sender_label,
            sender = row.sender_label,
            senderType = row.sender_type,
            status = row.status,
            amount = math.max(0, (tonumber(row.total) or 0) + (tonumber(row.penalty) or 0) - (tonumber(row.paid_amount) or 0)),
            total = tonumber(row.total) or 0,
            dueAt = row.due_at,
            createdAt = row.created_at,
        }
    end
    return list
end
Export("GetUnpaidInvoices", GetUnpaidInvoices)
BillingApi.unpaidInvoices = GetUnpaidInvoices

---`id`: invoice id or ref.
---@param id number|string
---@return BillingInvoice?
local function findInvoice(id)
    if type(id) == "string" and id:find("^INV%-") then return BillingStore.getByRef(id) end
    return BillingStore.get(tonumber(id) or 0)
end
BillingApi.findInvoice = findInvoice

---Money already paid on an unpaid invoice goes back to the receiver first.
---`id`: invoice id or ref.
---Returns `ok`, `errorKey`.
Export("CancelInvoice",
    ---@param id number|string
    ---@return boolean, string?
    function(id)
        local invoice = findInvoice(id)
        if not invoice then return false, "UI_BILLING_MSG_NOT_FOUND" end
        return BillingService.cancelInvoice(invoice, nil)
    end)

---Sends money of a paid invoice back to the receiver, `amount` nil refunds everything left.
---`id`: invoice id or ref.
---Returns `ok`, `errorKey`.
Export("RefundInvoice",
    ---@param id number|string
    ---@param amount? number
    ---@param reason? string
    ---@return boolean, string?
    function(id, amount, reason)
        local invoice = findInvoice(id)
        if not invoice then return false, "UI_BILLING_MSG_NOT_FOUND" end
        local value = amount ~= nil and math.floor(tonumber(amount) or 0) or nil
        local note = BillingRefunds.cleanText(reason, 120)
        local ok, err = BillingRefunds.run(invoice.id, value, { name = invoice.senderLabel }, note)
        return ok, err
    end)

---Runs the city taxes now instead of waiting for the next pass.
---Returns `sent` (invoices).
Export("RunCityTaxes",
    ---@return number
    function()
        return BillingTaxes.run()
    end)

---One-off city invoice, sent in the city name with no VAT.
---`label`: line item, 1..40 characters.
---`dueDays`: 0..365, 0 = no due date.
---Returns `invoice`, `errorKey`.
Export("ChargeCityTax",
    ---@param citizenid string
    ---@param label string
    ---@param amount number
    ---@param dueDays? number
    ---@return BillingInvoice?, string?
    function(citizenid, label, amount, dueDays)
        return BillingTaxes.charge(citizenid, label, amount, dueDays)
    end)
