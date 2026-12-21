---Invoice lifecycle: create, accept, decline, pay, cancel. Every change is pushed to the phones
---involved as a delta and announced with a phone notification.

---sources that loaded the billing snapshot.
---@type table<number, boolean>
local loaded = {}
BillingService = { loaded = loaded }

---citizenid -> os.time of the last created invoice.
---@type table<string, number>
local lastCreate = {}

---invoice id -> GetGameTimer of the lock.
---@type table<number, number>
local locks = {}
local LOCK_TIMEOUT = 30000
local DAY = 86400000
local OVERDUE_MODES = { partial = true, debt = true, none = true }

---@type PhoneBillingCollection
local COLLECTION_DEFAULTS = {
    defaultDueDays = 3,
    maxDueDays = 30,
    overdueMode = "partial",
    penaltyMultiplier = 2,
    installmentsMax = 10,
    installmentMinDays = 1,
    signatures = true,
    sweepSeconds = 60,
}

---A collection setting from the admin panel, falling back to the defaults.
---@param key string
---@return any
function BillingService.setting(key)
    ---@type table<string, any>?
    local collection = config.billing.collection
    local value = collection and collection[key]
    if value == nil then return COLLECTION_DEFAULTS[key] end
    return value
end

---Serialises money work on one invoice between payments, cancels and the overdue sweep.
---@param id number
---@return boolean
function BillingService.lock(id)
    local time = GetGameTimer()
    if locks[id] and time - locks[id] < LOCK_TIMEOUT then return false end
    locks[id] = time
    return true
end

---@param id number
function BillingService.unlock(id)
    locks[id] = nil
end

---@param source number
---@return PhoneSession?
function BillingService.readySession(source)
    local session = Sessions.getReady(source)
    if not session then return nil end
    return session
end

---@param invoice BillingInvoice
---@return table<number, PhoneSession>
local function audience(invoice)
    ---@type table<number, PhoneSession>
    local list = {}
    for source in pairs(loaded) do
        local session = BillingService.readySession(source)
        if session and BillingAuth.canView(session, invoice) then
            list[source] = session
        end
    end
    return list
end

---@param invoice BillingInvoice
function BillingService.push(invoice)
    BillingReads.dropReadCache(invoice)
    if invoice.refundedAmount > 0 and not invoice.refunds then invoice.refunds = BillingRefunds.refundsOf(invoice.id) end
    ---@type BillingSummary?
    local summary
    for source, session in pairs(audience(invoice)) do
        TriggerClientEvent("tgiann-phone:billingDelta", source, { type = "upsert", invoice = invoice })
        if session.citizenid == invoice.receiverCitizenid then
            summary = summary or BillingStore.summary(invoice.receiverCitizenid)
            TriggerClientEvent("tgiann-phone:billingDelta", source, { type = "summary", summary = summary })
        end
    end
end

---What the New tab needs to know about each identity: VAT, commission, brand and the price list.
---@param sender BillingSender
---@return table
function BillingService.senderPayload(sender)
    ---@type { type: BillingSenderType, id: string, label: string, manager?: boolean, commission: number, cancelAny: boolean, viewAll: boolean, vatRate: number, color?: string, logo?: string, listOnly?: boolean, prices?: BillingPriceItem[] }
    local out = {
        type = sender.type,
        id = sender.id,
        label = sender.label,
        manager = sender.manager,
        commission = sender.role.commission,
        cancelAny = sender.role.cancelAny,
        viewAll = sender.role.viewAll,
        vatRate = BillingBusiness.vatRate(sender),
    }
    if sender.type ~= "player" then
        local settings = BillingBusiness.settings(sender.type, sender.id)
        out.color, out.logo, out.listOnly = settings.color, settings.logo, settings.listOnly
        out.prices = (BillingBusiness.prices(sender.type, sender.id))
    end
    return out
end

---@param session PhoneSession
---@return table[]
function BillingService.sendersOf(session)
    local list = {}
    for i, sender in ipairs(BillingAuth.senders(session)) do list[i] = BillingService.senderPayload(sender) end
    return list
end

---@param source number
---@param session PhoneSession
local function sendSenders(source, session)
    TriggerClientEvent("tgiann-phone:billingDelta", source, { type = "senders", senders = BillingService.sendersOf(session) })
end

---Refreshes the sender list of every loaded phone the filter picks.
---@param filter fun(session: PhoneSession):boolean
function BillingService.pushSenders(filter)
    for source in pairs(loaded) do
        local session = BillingService.readySession(source)
        if session and filter(session) then sendSenders(source, session) end
    end
end

---Refreshes the sender list of everyone working for a job or an ownable business.
---@param senderType BillingSenderType
---@param senderId string
function BillingService.pushBusinessSenders(senderType, senderId)
    if senderType == "player" then return end
    BillingService.pushSenders(function(session)
        if senderType == "job" then
            local job = tgiLib.GetJobData(session.xPlayer)
            return job ~= nil and job.name == senderId
        end
        local panels = exports["tgiann-lib"]:GetPlayerControlPanelKeyNames(session.citizenid, true)
        return panels ~= nil and panels[senderId] ~= nil
    end)
end

---Notifies every phone of the character; offline characters get it on the number the invoice went to.
---`category`: invoices the player got / invoices their business sent.
---@param citizenid string
---@param number? string
---@param message string
---@param invoiceId number
---@param category "invoice"|"business"
local function notify(citizenid, number, message, invoiceId, category)
    local data = { app = "billing", category = category, title = t("BILLING_NOTIF_TITLE"), message = message, clickData = { app = "billing", id = invoiceId } }
    local delivered = false
    for source, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session.citizenid == citizenid then
            AddPhoneNotification(source, data)
            delivered = true
        end
    end
    if not delivered and number then AddPhoneNotificationToNumber(number, data) end
end
BillingService.notify = notify

---`range`: meters, the nearby list distance plus a margin by default.
---@param source number
---@param target number
---@param range? number
---@return boolean
local function withinReach(source, target, range)
    local pedA, pedB = GetPlayerPed(source), GetPlayerPed(target)
    if pedA == 0 or pedB == 0 then return false end
    return #(GetEntityCoords(pedA) - GetEntityCoords(pedB)) <= (range or config.billing.nearbyDistance + 2.0)
end
BillingService.withinReach = withinReach

---Players around the source who can receive an invoice.
---`range`: defaults to config.billing.nearbyDistance + 2.
---@param source number
---@param range? number
---@return { source: number, name: string }[]
function BillingService.nearby(source, range)
    local list = {}
    for _, id in ipairs(GetPlayers()) do
        local target = tonumber(id) --@as number
        if target ~= source and withinReach(source, target, range) then
            local xPlayer = tgiLib.getPlayer(target)
            if xPlayer then list[#list + 1] = { source = target, name = xPlayer:getCharacterName() } end
        end
    end
    return list
end

---`issuer`: nil when a script creates the invoice.
---Returns `errorKey`.
---@param issuer? PhoneSession
---@param target { kind: "source"|"number"|"citizenid", value: string|number }
---@return { citizenid: string, name: string, number?: string }?, string?
local function resolveReceiver(issuer, target)
    if type(target) ~= "table" then return nil, "UI_BILLING_MSG_NO_TARGET" end
    if target.kind == "source" then
        local src = tonumber(target.value)
        if not src then return nil, "UI_BILLING_MSG_NO_TARGET" end
        if issuer and not withinReach(issuer.source, src) then return nil, "UI_BILLING_MSG_TOO_FAR" end
        local xPlayer = tgiLib.getPlayer(src)
        if not xPlayer then return nil, "UI_BILLING_MSG_NO_TARGET" end
        local session = Sessions.get(src)
        return { citizenid = tostring(xPlayer:getCid()), name = xPlayer:getCharacterName(), number = session and session:getNumber() or nil }
    end
    if target.kind == "number" then
        local number = tostring(target.value or ""):gsub("%D", "")
        if number == "" then return nil, "UI_BILLING_MSG_NO_TARGET" end
        local row = MySQL.single.await("SELECT holder_citizenid, holder_name FROM tgiann_phone_numbers WHERE number = ?", { number })
        if not row or not row.holder_citizenid then return nil, "UI_BILLING_MSG_NO_TARGET" end
        return { citizenid = row.holder_citizenid, name = row.holder_name or number, number = number }
    end
    if target.kind == "citizenid" and type(target.value) == "string" and target.value ~= "" then
        local xPlayer = tgiLib.getPlayerById(target.value)
        return { citizenid = target.value, name = xPlayer and tgiLib.getCharacterName(xPlayer) or target.value }
    end
    return nil, "UI_BILLING_MSG_NO_TARGET"
end

---Returns `total`.
---@param raw any
---@return BillingItemInput[]?, number
local function cleanItems(raw)
    if type(raw) ~= "table" or #raw == 0 or #raw > config.billing.maxItems then return nil, 0 end
    ---@type any[]
    local list = raw
    local items, total = {}, 0
    for i = 1, #list do
        local item = list[i]
        if type(item) ~= "table" then return nil, 0 end
        local label = CleanText(tostring(item.label or ""), 40)
        local price = math.floor(tonumber(item.price) or 0)
        local quantity = math.floor(tonumber(item.quantity) or 1)
        if label == "" or price < 1 or quantity < 1 or quantity > config.billing.maxQuantity then return nil, 0 end
        items[i] = { label = label, price = price, quantity = quantity }
        total = total + price * quantity
    end
    if total > config.billing.maxAmount then return nil, 0 end
    return items, total
end

---`rate`: VAT percent.
---@param subtotal number
---@param rate number
---@return number
function BillingService.vatOf(subtotal, rate)
    if rate <= 0 then return 0 end
    return math.floor(subtotal * rate / 100 + 0.5)
end

---VAT rate of the sender and the issuer's commission share of the subtotal.
---Returns `vatRate`, `commission`.
---@param sender BillingSender
---@param subtotal number
---@return number, number
function BillingService.senderMoney(sender, subtotal)
    local commission = sender.type ~= "player" and math.floor(subtotal * sender.role.commission / 100) or 0
    return BillingBusiness.vatRate(sender), commission
end

---Photo links: allowed image hosts over https only.
---@param url any
---@return string?
function BillingService.cleanImageUrl(url)
    if type(url) ~= "string" or url == "" then return nil end
    local allowed = IsImageUrlAllowed(url)
    if not allowed or allowed == "" or not allowed:find("^https://") then return nil end
    return allowed
end

local SIGNATURE_W, SIGNATURE_H = 300, 100
local SIGNATURE_MAX_LENGTH, SIGNATURE_MAX_STROKES, SIGNATURE_MAX_POINTS = 12000, 60, 3000

---Validates a vector signature and returns it re-encoded, or nil when malformed.
---Shape: {"v":1,"w":300,"h":100,"s":[[x,y,x,y,...],...]}, integer coords inside the box.
---@param raw any
---@return string?
function BillingService.cleanSignature(raw)
    if type(raw) ~= "string" or raw == "" or #raw > SIGNATURE_MAX_LENGTH then return nil end
    ---@type table<string, any>?
    local decoded = json.decode(raw)
    if type(decoded) ~= "table" or decoded.v ~= 1 or decoded.w ~= SIGNATURE_W or decoded.h ~= SIGNATURE_H then return nil end
    if type(decoded.s) ~= "table" then return nil end
    ---@type any[]
    local list = decoded.s
    if #list < 1 or #list > SIGNATURE_MAX_STROKES then return nil end
    ---@type table<integer, table<integer, integer>>
    local strokes, points = {}, 0
    for i = 1, #list do
        if type(list[i]) ~= "table" then return nil end
        ---@type any[]
        local stroke = list[i]
        local count = #stroke
        if count < 2 or count % 2 ~= 0 then return nil end
        points = points + count / 2
        if points > SIGNATURE_MAX_POINTS then return nil end
        ---@type table<integer, integer>
        local clean = {}
        for j = 1, count do
            local n = stroke[j]
            if type(n) ~= "number" or n ~= math.floor(n) then return nil end
            local limit = j % 2 == 1 and SIGNATURE_W or SIGNATURE_H
            if n < 0 or n > limit then return nil end
            clean[j] = math.floor(n)
        end
        strokes[i] = clean
    end
    return json.encode({ v = 1, w = SIGNATURE_W, h = SIGNATURE_H, s = strokes })
end

---@param value any
---@return number?
local function wholeNumber(value)
    local number = tonumber(value)
    if not number or number ~= math.floor(number) then return nil end
    return math.floor(number)
end

---Validates the payment terms of a new invoice: due date, installment plan, signature and photos.
---Returns `terms`, `errorKey`, `params`.
---@param input table<string, any>
---@return { dueDays: number, installments?: { count: number, days: number }, requireSignature: boolean, photos: string[] }?, string?, any[]?
function BillingService.cleanTerms(input)
    local maxDueDays = math.floor(tonumber(BillingService.setting("maxDueDays")) or 0)
    local dueDays = input.dueDays == nil and 0 or wholeNumber(input.dueDays)
    if not dueDays or dueDays < 0 or dueDays > maxDueDays then return nil, "UI_BILLING_MSG_DUE_TOO_LONG", { maxDueDays } end
    local installments
    if input.installments ~= nil then
        if type(input.installments) ~= "table" then return nil, "UI_BILLING_MSG_INSTALLMENTS_INVALID" end
        local count = input.installments.count == nil and 1 or wholeNumber(input.installments.count)
        local days = input.installments.days == nil and 0 or wholeNumber(input.installments.days)
        if not count or not days or count < 1 then return nil, "UI_BILLING_MSG_INSTALLMENTS_INVALID" end
        if count > 1 then
            local maxCount = math.floor(tonumber(BillingService.setting("installmentsMax")) or 1)
            local minDays = math.floor(tonumber(BillingService.setting("installmentMinDays")) or 1)
            if count > maxCount or days < minDays or days > maxDueDays then return nil, "UI_BILLING_MSG_INSTALLMENTS_INVALID" end
            installments = { count = count, days = days }
        end
    end
    local raw = input.photos
    if raw == nil and input.photoUrl ~= nil and input.photoUrl ~= "" then raw = { input.photoUrl } end
    if raw ~= nil and type(raw) ~= "table" then return nil, "UI_BILLING_MSG_PHOTO_BLOCKED" end
    ---@type table<integer, string>
    local photos = {}
    if raw then
        for i = 1, math.min(#raw, config.billing.maxPhotos) do
            local url = BillingService.cleanImageUrl(raw[i])
            if not url then return nil, "UI_BILLING_MSG_PHOTO_BLOCKED" end
            photos[i] = url
        end
    end
    return {
        dueDays = dueDays,
        installments = installments,
        requireSignature = input.requireSignature == true and BillingService.setting("signatures") == true,
        photos = photos,
    }
end

---Overdue rule of a sender: its job or business override, else the general rule.
---@param sender BillingSender
---@return BillingOverdueMode
function BillingService.overdueModeOf(sender)
    local mode
    if sender.type == "job" then
        mode = (config.billing.jobOverdue or {})[sender.id]
    elseif sender.type == "ownable" then
        local rules = config.billing.ownableOverdue or {}
        mode = rules[sender.id]
        if not mode and next(rules) then
            local panel = exports["tgiann-lib"]:GetControlPanelData(sender.id)
            for rule, value in pairs(rules) do
                if OwnableRuleMatches(rule, sender.id, panel and panel.ownerResource) then
                    mode = value
                    break
                end
            end
        end
    end
    if not OVERDUE_MODES[mode] then mode = BillingService.setting("overdueMode") end
    return OVERDUE_MODES[mode] and mode or "none"
end

---@return number
local function penaltyMultiplier()
    local value = tonumber(BillingService.setting("penaltyMultiplier")) or 1
    return math.floor(math.max(1, math.min(value, 99)) * 100 + 0.5) / 100
end

---Even split of the total, the remainder goes on the last part.
---@param total number
---@param count number
---@param createdAt number
---@param dueDays number
---@param days number
---@return { seq: number, amount: number, dueAt: number }[]
local function splitParts(total, count, createdAt, dueDays, days)
    local parts, base = {}, math.floor(total / count)
    for k = 1, count do
        local offset = dueDays > 0 and (dueDays + (k - 1) * days) or (k * days)
        parts[k] = { seq = k, amount = k == count and total - base * (count - 1) or base, dueAt = createdAt + offset * DAY }
    end
    return parts
end

---Creates an invoice without permission checks: the caller decided who may send it.
---`subtotal` is the sum of the items, VAT comes on top of it; `commission` is the issuer's share of the subtotal.
---Payment terms must come through `BillingService.cleanTerms`.
---@param data { sender: BillingSender, issuerCitizenid: string, issuerName: string, receiver: { citizenid: string, name: string, number?: string }, items: BillingItemInput[], subtotal: number, vatRate?: number, commission?: number, note?: string, pending: boolean, dueDays?: number, installments?: { count: number, days: number }, requireSignature?: boolean, photos?: string[], overdueMode?: BillingOverdueMode, penaltyMultiplier?: number }
---@return BillingInvoice
function BillingService.insert(data)
    local vatRate = data.vatRate or 0
    local vat = BillingService.vatOf(data.subtotal, vatRate)
    local total = data.subtotal + vat
    local brandColor, brandLogo = BillingBusiness.brand(data.sender)
    local createdAt = BillingStore.now()
    local dueDays = data.dueDays or 0
    local count = data.installments and math.min(data.installments.count, total) or 1
    local days = count > 1 and data.installments.days or 0
    local parts, dueAt = {}, nil
    if count > 1 then
        parts = splitParts(total, count, createdAt, dueDays, days)
        dueAt = parts[count].dueAt
    elseif dueDays > 0 then
        dueAt = createdAt + dueDays * DAY
    end
    local multiplier = tonumber(data.penaltyMultiplier) or penaltyMultiplier()
    local id = BillingStore.insert({
        sender = data.sender,
        issuerCitizenid = data.issuerCitizenid,
        issuerName = data.issuerName,
        receiverCitizenid = data.receiver.citizenid,
        receiverName = data.receiver.name,
        receiverNumber = data.receiver.number,
        total = total,
        subtotal = data.subtotal,
        vatRate = vatRate,
        vat = vat,
        commission = data.commission or 0,
        brandColor = brandColor,
        brandLogo = brandLogo,
        status = data.pending and "pending" or "unpaid",
        note = data.note,
        createdAt = createdAt,
        dueAt = dueAt,
        overdueMode = OVERDUE_MODES[data.overdueMode] and data.overdueMode or BillingService.overdueModeOf(data.sender),
        penaltyMultiplier = math.max(1, math.min(multiplier, 99)),
        installmentCount = count,
        installmentDays = days,
        requireSignature = data.requireSignature == true,
        photos = data.photos,
    }, data.items, parts)
    BillingStore.addEvent(id, "created", data.issuerCitizenid, total)
    local invoice = BillingStore.reload(id)
    BillingService.push(invoice)
    local key = data.pending and "BILLING_NOTIF_PENDING" or "BILLING_NOTIF_NEW"
    notify(invoice.receiverCitizenid, data.receiver.number, t(key, invoice.senderLabel, FormatMoney(invoice.total)), invoice.id, "invoice")
    TriggerEvent("tgiann-phone:invoiceCreated", invoice)
    return invoice
end

---Returns `result`.
---@param session PhoneSession
---@param input BillingCreateInput
---@return table
function BillingService.create(session, input)
    if type(input) ~= "table" or type(input.sender) ~= "table" then return { ok = false, error = "UI_BILLING_MSG_INVALID" } end
    local time = os.time()
    if lastCreate[session.citizenid] and time - lastCreate[session.citizenid] < config.billing.createCooldown then
        return { ok = false, error = "UI_BILLING_MSG_COOLDOWN" }
    end
    local sender = BillingAuth.resolve(session, input.sender.type, input.sender.id)
    if not sender then return { ok = false, error = "UI_BILLING_MSG_NOT_ALLOWED" } end
    local items, subtotal = cleanItems(input.items)
    if not items then return { ok = false, error = "UI_BILLING_MSG_INVALID" } end
    local terms, termsErr, termsParams = BillingService.cleanTerms(input)
    if not terms then return { ok = false, error = termsErr, params = termsParams } end
    if sender.type ~= "player" and BillingBusiness.settings(sender.type, sender.id).listOnly then
        local prices = BillingBusiness.prices(sender.type, sender.id)
        if not BillingBusiness.itemsFromList(items, prices) then return { ok = false, error = "UI_BILLING_MSG_LIST_ONLY" } end
    end
    local vatRate, commission = BillingService.senderMoney(sender, subtotal)
    if subtotal + BillingService.vatOf(subtotal, vatRate) > config.billing.maxAmount then return { ok = false, error = "UI_BILLING_MSG_INVALID" } end
    local receiver, err = resolveReceiver(session, input.target)
    if not receiver then return { ok = false, error = err } end
    if receiver.citizenid == session.citizenid then return { ok = false, error = "UI_BILLING_MSG_SELF" } end
    lastCreate[session.citizenid] = time
    local note = type(input.note) == "string" and input.note:sub(1, 200) or nil
    local invoice = BillingService.insert({
        sender = sender,
        issuerCitizenid = session.citizenid,
        issuerName = tgiLib.getCharacterName(session.xPlayer),
        receiver = receiver,
        items = items,
        subtotal = subtotal,
        vatRate = vatRate,
        commission = commission,
        note = note,
        pending = BillingAuth.needsAccept(sender),
        dueDays = terms.dueDays,
        installments = terms.installments,
        requireSignature = terms.requireSignature,
        photos = terms.photos,
    })
    return { ok = true, message = "UI_BILLING_MSG_SENT", params = { invoice.ref }, id = invoice.id }
end

---@param session PhoneSession
---@param id any
---@return BillingInvoice?
local function ownInvoice(session, id)
    local invoice = BillingStore.get(tonumber(id) or 0)
    if not invoice or invoice.receiverCitizenid ~= session.citizenid then return nil end
    return invoice
end

---Stores the signature an invoice asks for; true when none is needed or it was signed before.
---@param invoice BillingInvoice
---@param signature any
---@return boolean
local function ensureSigned(invoice, signature)
    if not invoice.requireSignature or invoice.signature or invoice.signedAt then return true end
    local clean = BillingService.cleanSignature(signature)
    if not clean then return false end
    BillingStore.sign(invoice.id, clean)
    return true
end

---`signature`: vector strokes JSON, required to accept an invoice that asks for a signature.
---Returns `result`.
---@param session PhoneSession
---@param id any
---@param accept boolean
---@param signature? string
---@return table
function BillingService.respond(session, id, accept, signature)
    local invoice = ownInvoice(session, id)
    if not invoice then return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" } end
    if invoice.status ~= "pending" then return { ok = false, error = "UI_BILLING_MSG_NOT_PENDING" } end
    if accept and invoice.requireSignature and not invoice.signature and not invoice.signedAt and not BillingService.cleanSignature(signature) then
        return { ok = false, error = "UI_BILLING_MSG_SIGNATURE_REQUIRED" }
    end
    local status = accept and "unpaid" or "declined"
    if not BillingStore.transition(invoice.id, status, { "pending" }) then return { ok = false, error = "UI_BILLING_MSG_NOT_PENDING" } end
    if accept then
        ensureSigned(invoice, signature)
        local shift = BillingStore.now() - invoice.createdAt
        if shift > 0 then BillingStore.shiftDue(invoice.id, shift) end
    end
    BillingStore.addEvent(invoice.id, accept and "accepted" or "declined", session.citizenid)
    BillingService.push(BillingStore.reload(invoice.id))
    local key = accept and "BILLING_NOTIF_ACCEPTED" or "BILLING_NOTIF_DECLINED"
    notify(invoice.issuerCitizenid, nil, t(key, invoice.receiverName, invoice.ref), invoice.id, "business")
    return { ok = true, message = accept and "UI_BILLING_MSG_ACCEPTED" or "UI_BILLING_MSG_DECLINED" }
end

---Pays the next open part of a split invoice.
---Returns `result`.
---@param session PhoneSession
---@param invoice BillingInvoice
---@param optionId string?
---@return table
local function payInstallment(session, invoice, optionId)
    local part = BillingStore.nextPart(invoice.id)
    if not part then return { ok = false, error = "UI_BILLING_MSG_NOT_PAYABLE" } end
    local amount = part.amount + part.penalty
    if not BillingStore.payPart(part.id) then return { ok = false, error = "UI_BILLING_MSG_NOT_PAYABLE" } end
    local ok, err = BillingMoney.debit(session, optionId, amount, invoice)
    if not ok then
        BillingStore.unpayPart(part.id)
        return { ok = false, error = err }
    end
    BillingStore.addPaid(invoice.id, amount)
    local payerName = tgiLib.getCharacterName(session.xPlayer)
    BillingMoney.credit(invoice, amount, payerName)
    BillingStore.addEvent(invoice.id, "installment", session.citizenid, amount, optionId)
    local last = not BillingStore.hasOpenParts(invoice.id)
    if last then
        BillingStore.transition(invoice.id, "paid", { "unpaid" })
        BillingStore.addEvent(invoice.id, "paid", session.citizenid, invoice.paidAmount + amount, optionId)
    end
    local fresh = BillingStore.reload(invoice.id)
    BillingService.push(fresh)
    notify(invoice.issuerCitizenid, nil, t("BILLING_NOTIF_INSTALLMENT_PAID", payerName, part.seq, invoice.ref), invoice.id, "business")
    if last then TriggerEvent("tgiann-phone:invoicePaid", fresh, session.citizenid) end
    if last then return { ok = true, message = "UI_BILLING_MSG_PAID", params = { amount } } end
    return { ok = true, message = "UI_BILLING_MSG_INSTALLMENT_PAID", params = { part.seq } }
end

---Returns `result`.
---@param session PhoneSession
---@param invoiceId number
---@param optionId string?
---@param signature? string
---@return table
local function payLocked(session, invoiceId, optionId, signature)
    local invoice = ownInvoice(session, invoiceId)
    if not invoice then return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" } end
    if invoice.status ~= "unpaid" then return { ok = false, error = "UI_BILLING_MSG_NOT_PAYABLE" } end
    if not ensureSigned(invoice, signature) then return { ok = false, error = "UI_BILLING_MSG_SIGNATURE_REQUIRED" } end
    if #invoice.installments > 0 then return payInstallment(session, invoice, optionId) end
    local amount = invoice.amountDue
    if not BillingStore.transition(invoice.id, "paid", { "unpaid" }) then return { ok = false, error = "UI_BILLING_MSG_NOT_PAYABLE" } end
    if amount > 0 then
        local ok, err = BillingMoney.debit(session, optionId, amount, invoice)
        if not ok then
            BillingStore.transition(invoice.id, "unpaid", { "paid" })
            return { ok = false, error = err }
        end
        BillingStore.addPaid(invoice.id, amount)
    end
    local payerName = tgiLib.getCharacterName(session.xPlayer)
    BillingMoney.credit(invoice, amount, payerName)
    BillingStore.addEvent(invoice.id, "paid", session.citizenid, amount, optionId)
    local fresh = BillingStore.reload(invoice.id)
    BillingService.push(fresh)
    notify(invoice.issuerCitizenid, nil, t("BILLING_NOTIF_PAID", payerName, FormatMoney(amount), invoice.ref), invoice.id, "business")
    TriggerEvent("tgiann-phone:invoicePaid", fresh, session.citizenid)
    return { ok = true, message = "UI_BILLING_MSG_PAID", params = { amount } }
end

---Single payment invoices are paid in full (penalty included, minus what was collected);
---split invoices pay their next open part.
---`signature`: vector strokes JSON, required once when the invoice asks for a signature.
---Returns `result`.
---@param session PhoneSession
---@param id any
---@param optionId string?
---@param signature? string
---@return table
function BillingService.pay(session, id, optionId, signature)
    local invoiceId = tonumber(id) or 0
    if not BillingService.lock(invoiceId) then return { ok = false, error = "UI_BILLING_MSG_NOT_PAYABLE" } end
    local result = payLocked(session, invoiceId, optionId, signature)
    BillingService.unlock(invoiceId)
    return result
end

---@param invoice BillingInvoice
---@return boolean
local function waitsForSignature(invoice)
    return invoice.requireSignature and not invoice.signature and not invoice.signedAt
end

---What paying everything takes from an invoice now: the whole amount left, every open installment included.
---Returns `amount`, `parts` (open installments, 0 for single payment invoices).
---@param invoice BillingInvoice
---@return number, number
local function settleAmount(invoice)
    if #invoice.installments == 0 then return invoice.amountDue, 0 end
    local amount, parts = 0, 0
    for _, part in ipairs(invoice.installments) do
        if not part.paidAt then
            amount = amount + part.amount + (part.penalty or 0)
            parts = parts + 1
        end
    end
    return amount, parts
end

---Pays every open part of a split invoice with one charge.
---Returns `result`.
---@param session PhoneSession
---@param invoice BillingInvoice
---@param optionId string?
---@return table
local function settleParts(session, invoice, optionId)
    local parts = BillingStore.openParts(invoice.id)
    ---@type number[]
    local marked, amount = {}, 0
    for _, part in ipairs(parts) do
        if BillingStore.payPart(part.id) then
            marked[#marked + 1] = part.id
            amount = amount + part.amount + part.penalty
        end
    end
    if #marked == 0 then return { ok = false, error = "UI_BILLING_MSG_NOT_PAYABLE" } end
    local ok, err = BillingMoney.debit(session, optionId, amount, invoice)
    if not ok then
        for _, id in ipairs(marked) do BillingStore.unpayPart(id) end
        return { ok = false, error = err }
    end
    BillingStore.addPaid(invoice.id, amount)
    local payerName = tgiLib.getCharacterName(session.xPlayer)
    BillingMoney.credit(invoice, amount, payerName)
    BillingStore.transition(invoice.id, "paid", { "unpaid" })
    BillingStore.addEvent(invoice.id, "paid", session.citizenid, amount, optionId)
    local fresh = BillingStore.reload(invoice.id)
    BillingService.push(fresh)
    notify(invoice.issuerCitizenid, nil, t("BILLING_NOTIF_PAID", payerName, FormatMoney(amount), invoice.ref), invoice.id, "business")
    TriggerEvent("tgiann-phone:invoicePaid", fresh, session.citizenid)
    return { ok = true, amount = amount }
end

---Unpaid invoices of the player that "pay all" covers, and the ones that wait for a signature first.
---Returns `result`.
---@param session PhoneSession
---@return table
function BillingService.payAllPreview(session)
    local items, skipped, total = {}, {}, 0
    for _, invoice in ipairs(BillingStore.listOpen(session.citizenid, 200)) do
        if invoice.status == "unpaid" then
            local amount, parts = settleAmount(invoice)
            local row = { id = invoice.id, ref = invoice.ref, senderLabel = invoice.senderLabel, brandColor = invoice.brandColor, brandLogo = invoice.brandLogo, amount = amount, parts = parts, dueAt = invoice.dueAt }
            if waitsForSignature(invoice) then
                skipped[#skipped + 1] = row
            elseif amount > 0 then
                items[#items + 1] = row
                total = total + amount
            end
        end
    end
    return { ok = true, items = items, skipped = skipped, total = total }
end

---Pays the listed invoices from one money option. The balance is checked up front; an invoice that fails
---later (paid elsewhere, money gone) is skipped and counted.
---`ids`: invoice ids the player saw in the preview.
---Returns `result`.
---@param session PhoneSession
---@param ids any
---@param optionId string?
---@return table
function BillingService.payAll(session, ids, optionId)
    if type(ids) ~= "table" or #ids == 0 then return { ok = false, error = "UI_BILLING_MSG_NOT_PAYABLE" } end
    ---@type BillingInvoice[]
    local plan, total = {}, 0
    for i = 1, math.min(#ids, 200) do
        local invoice = ownInvoice(session, ids[i])
        if invoice and invoice.status == "unpaid" and not waitsForSignature(invoice) then
            plan[#plan + 1] = invoice
            total = total + settleAmount(invoice)
        end
    end
    if #plan == 0 then return { ok = false, error = "UI_BILLING_MSG_NOT_PAYABLE" } end
    for _, option in ipairs(BillingMoney.options(session)) do
        if option.id == optionId and option.balance ~= nil and option.balance < total then return { ok = false, error = "UI_BILLING_MSG_NO_MONEY" } end
    end
    local paid, failed, amount = 0, 0, 0
    for _, invoice in ipairs(plan) do
        local result
        if BillingService.lock(invoice.id) then
            local fresh = ownInvoice(session, invoice.id)
            if not fresh or fresh.status ~= "unpaid" then
                result = { ok = false }
            elseif #fresh.installments > 0 then
                result = settleParts(session, fresh, optionId)
            else
                local due = fresh.amountDue
                result = payLocked(session, fresh.id, optionId, nil)
                if result.ok then result.amount = due end
            end
            BillingService.unlock(invoice.id)
        else
            result = { ok = false }
        end
        if result.ok then
            paid = paid + 1
            amount = amount + (result.amount or 0)
        else
            failed = failed + 1
        end
    end
    if paid == 0 then return { ok = false, error = "UI_BILLING_MSG_NO_MONEY" } end
    if failed > 0 then return { ok = true, message = "UI_BILLING_MSG_PAID_ALL_PARTLY", params = { tostring(paid), amount, tostring(failed) } } end
    return { ok = true, message = "UI_BILLING_MSG_PAID_ALL", params = { tostring(paid), amount } }
end

---Money already paid on an unpaid invoice (installments, collection) goes back to the receiver first.
---`actor`: citizenid, nil for scripts.
---Returns `ok`, `errorKey`.
---@param invoice BillingInvoice
---@param actor? string
---@param actorName? string
---@return boolean, string?
function BillingService.cancelInvoice(invoice, actor, actorName)
    if not BillingService.lock(invoice.id) then return false end
    local fresh = BillingStore.get(invoice.id)
    if not fresh or (fresh.status ~= "pending" and fresh.status ~= "unpaid") then
        BillingService.unlock(invoice.id)
        return false
    end
    local refundable = fresh.status == "unpaid" and BillingRefunds.refundable(fresh) or 0
    if refundable > 0 then
        local ok, err = BillingRefunds.apply(fresh, refundable, { citizenid = actor, name = actorName or fresh.senderLabel }, nil)
        if not ok then
            BillingService.unlock(invoice.id)
            return false, err
        end
    end
    local cancelled = BillingStore.transition(invoice.id, "cancelled", { "pending", "unpaid" })
    BillingService.unlock(invoice.id)
    if not cancelled then return false end
    BillingStore.addEvent(invoice.id, "cancelled", actor)
    local cancelledInvoice = BillingStore.reload(invoice.id)
    BillingService.push(cancelledInvoice)
    notify(invoice.receiverCitizenid, nil, t("BILLING_NOTIF_CANCELLED", invoice.ref, invoice.senderLabel), invoice.id, "invoice")
    TriggerEvent("tgiann-phone:invoiceCancelled", cancelledInvoice)
    return true
end

---Returns `result`.
---@param session PhoneSession
---@param id any
---@return table
function BillingService.cancel(session, id)
    local invoice = BillingStore.get(tonumber(id) or 0)
    if not invoice or not BillingAuth.canCancel(session, invoice) then return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" } end
    local ok, err = BillingService.cancelInvoice(invoice, session.citizenid, tgiLib.getCharacterName(session.xPlayer))
    if not ok then return { ok = false, error = err or "UI_BILLING_MSG_NOT_CANCELLABLE" } end
    return { ok = true, message = "UI_BILLING_MSG_CANCELLED" }
end

---@param session PhoneSession
---@param id any
---@return BillingInvoice?
function BillingService.visible(session, id)
    local invoice = BillingStore.get(tonumber(id) or 0)
    if not invoice then return nil end
    if BillingAuth.canView(session, invoice) then return invoice end
    return nil
end

AddEventHandler("playerDropped", function()
    loaded[source] = nil
end)

AddEventHandler("tgiann-food-jobs:workerCutChanged",
    ---@param job string
    function(job)
        if type(job) ~= "string" then return end
        BillingService.pushBusinessSenders("ownable", "food_job_" .. job)
    end)

AddEventHandler("tgiLib:server:jobStateChanged",
    ---@param src integer
    function(src)
        if not loaded[src] then return end
        local session = BillingService.readySession(src)
        if not session then return end
        sendSenders(src, session)
        TriggerClientEvent("tgiann-phone:billingDelta", src, { type = "limits", patch = { disputeResolver = BillingAuth.isResolver(session), cityOfficial = BillingAuth.isOfficial(session) } })
    end)
