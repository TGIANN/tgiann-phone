local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/billing/pos'] = __tlua_m; ---POS terminal: business staff pick a nearby player to charge, the customer confirms on a phone banner.
---The invoice is created unpaid first, so a declined or ignored request still leaves it on the customer's phone.
local CleanText, ClipText = __tlua['tgiann-phone/server/phoneLib'].CleanText, __tlua['tgiann-phone/server/phoneLib'].ClipText;
local SetUseableItem = __tlua['tgiann-phone/server/utilty/useableItems'].SetUseableItem;
local FormatMoney = __tlua['tgiann-phone/shared/main'].FormatMoney;

local BillingService = __tlua['tgiann-phone/server/billing/service'].BillingService;
local BillingStore = __tlua['tgiann-phone/server/billing/store'].BillingStore;

local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;

local BillingAuth = __tlua['tgiann-phone/server/billing/auth'].BillingAuth;
local BillingMoney = __tlua['tgiann-phone/server/billing/money'].BillingMoney;
local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;
local AddPhoneNotification = __tlua['tgiann-phone/server/notification'].AddPhoneNotification;

---@class BillingPosRequest
---@field invoiceId number
---@field employee number
---@field target number
---@field banner? table notification sent again when the target reconnects

local pending = {}
local nextRequestId = 1000000

local function report(requestId, request, status, errorKey)
    TriggerClientEvent("tgiann-phone:removeNotification", request.target, -requestId)
    TriggerClientEvent("tgiann-phone:posResult", request.employee, { requestId = requestId, status = status, error = errorKey })
end

local function finish(requestId, status)
    local request = pending[requestId]
    if not request then return end
    pending[requestId] = nil
    report(requestId, request, status)
end

local function hasOpenRequest(employee)
    for _, request in pairs(pending) do
        if request.employee == employee then return true end
    end
    return false
end

local function posSenders(session)
    local list = {}
    for _, sender in ipairs(BillingAuth.senders(session)) do
        if sender.type ~= "player" and sender.role.create and not sender.listOnly then list[#list + 1] = BillingService.senderPayload(sender) end
    end
    return list
end

---Main bank account when it covers the total, else the first source that does, else the main or the first one.
local function pickOption(session, total)
    local options = BillingMoney.options(session)
    local main
    for i = 1, #options do
        if options[i].kind == "player_main" then
            main = options[i]
            break
        end
    end
    if main and (main.balance == nil or main.balance >= total) then return main.id end
    for i = 1, #options do
        if options[i].balance and options[i].balance >= total then return options[i].id end
    end
    local fallback = main or options[1]
    return fallback and fallback.id or nil
end

lib.callback.register("tgiann-phone:posNearby", function(source)
    if not PhoneApps.isEnabled("billing") or not config.billing.pos.active then return {} end
    if not Sessions.getOrCreate(source) then return {} end
    return BillingService.nearby(source, config.billing.pos.range)
end)

lib.callback.register("tgiann-phone:posCharge", function(source, data)
    if not PhoneApps.isEnabled("billing") or not config.billing.pos.active or type(data) ~= "table" then return { ok = false, error = "UI_BILLING_UNAVAILABLE" } end
    local session = Sessions.getOrCreate(source)
    if not session then return { ok = false, error = "UI_BILLING_UNAVAILABLE" } end
    if hasOpenRequest(source) then return { ok = false, error = "UI_BILLING_MSG_COOLDOWN" } end
    local amount = tonumber(data.amount)
    if not amount or amount ~= math.floor(amount) or amount < 1 or amount > config.billing.maxAmount then return { ok = false, error = "UI_BILLING_MSG_INVALID" } end
    local sender = data.senderType ~= "player" and BillingAuth.resolve(session, data.senderType, data.senderId) or nil
    if not sender or not sender.role.create or sender.listOnly then return { ok = false, error = "UI_BILLING_MSG_NOT_ALLOWED" } end
    local label = CleanText(data.label, 40)
    if label == "" then label = ClipText(sender.label, 40) end
    local target = tonumber(data.target)
    if not target then return { ok = false, error = "UI_BILLING_MSG_NO_TARGET" } end
    if target == source then return { ok = false, error = "UI_BILLING_MSG_SELF" } end
    local xTarget = tgiLib.getPlayer(target)
    if not xTarget then return { ok = false, error = "UI_BILLING_MSG_NO_TARGET" } end
    if not BillingService.withinReach(source, target, config.billing.pos.range + 2.0) then return { ok = false, error = "UI_BILLING_MSG_TOO_FAR" } end
    local receiverCid = tostring(xTarget:getCid())
    if receiverCid == session.citizenid then return { ok = false, error = "UI_BILLING_MSG_SELF" } end
    local vatRate, commission = BillingService.senderMoney(sender, amount)
    if amount + BillingService.vatOf(amount, vatRate) > config.billing.maxAmount then return { ok = false, error = "UI_BILLING_MSG_INVALID" } end
    local targetSession = Sessions.get(target)
    local invoice = BillingService.insert({
        sender = sender,
        issuerCitizenid = session.citizenid,
        issuerName = tgiLib.getCharacterName(session.xPlayer),
        receiver = { citizenid = receiverCid, name = xTarget:getCharacterName(), number = targetSession and targetSession:getNumber() or nil },
        items = { { label = label, price = amount, quantity = 1 } },
        subtotal = amount,
        vatRate = vatRate,
        commission = commission,
        note = t("BILLING_POS_NOTE"),
        pending = false,
    })

    nextRequestId += 1
    local requestId = nextRequestId
    local money = FormatMoney(invoice.total)
    pending[requestId] = { invoiceId = invoice.id, employee = source, target = target }
    pending[requestId].banner = {
        id = -requestId,
        app = "billing",
        title = t("BILLING_POS_TITLE"),
        message = t("BILLING_POS_MSG", invoice.senderLabel, money),
        actions = true,
        detail = { title = invoice.senderLabel, subtitle = money },
        clickData = { type = "pos", requestId = requestId },
    }
    TriggerClientEvent("tgiann-phone:addNotification", target, pending[requestId].banner)
    SetTimeout(config.billing.pos.timeout * 1000, function()
        finish(requestId, "expired")
    end)
    return { ok = true, requestId = requestId, invoiceId = invoice.id, ref = invoice.ref }
end)

---Shows the open payment request again on a phone that was just opened.
local function BillingPosResend(source)
    for _, request in pairs(pending) do
        if request.target == source and request.banner then TriggerClientEvent("tgiann-phone:addNotification", source, request.banner) end
    end
end __tlua_m.BillingPosResend = BillingPosResend;

lib.callback.register("tgiann-phone:posRespond", function(source, data)
    if type(data) ~= "table" then return { ok = false } end
    local requestId = tonumber(data.requestId)
    local request = requestId and pending[requestId]
    if not request or request.target ~= source then return { ok = false } end
    if data.accept ~= true then
        finish(requestId, "declined")
        return { ok = true }
    end
    pending[requestId] = nil
    local session = Sessions.getOrCreate(source)
    local invoice = BillingStore.get(request.invoiceId)
    if not session or not invoice then
        report(requestId, request, "failed", "UI_BILLING_MSG_NOT_FOUND")
        return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" }
    end
    local result = BillingService.pay(session, invoice.id, pickOption(session, invoice.amountDue))
    report(requestId, request, result.ok and "paid" or "failed", not result.ok and result.error or nil)
    return result
end)

local BillingPos = {} __tlua_m.BillingPos = BillingPos;

---The POS terminal item follows the panel (server/admin/billing.lua calls this after every billing edit).
function BillingPos.bind()
    local pos = config.billing.pos
    SetUseableItem("billingPos", pos.active and pos.itemName or false, function(source)
        if not PhoneApps.isEnabled("billing") or not config.billing.pos.active then return end
        local session = Sessions.getOrCreate(source)
        if not session then return end
        local senders = posSenders(session)
        if #senders == 0 then
            AddPhoneNotification(source, { app = "billing", title = t("BILLING_NOTIF_TITLE"), message = t("BILLING_POS_NO_BUSINESS") })
            return
        end
        TriggerClientEvent("tgiann-phone:posOpen", source, { senders = senders, timeout = config.billing.pos.timeout })
    end)
end
-- built from pos.tlua by cfx-lua-ls
