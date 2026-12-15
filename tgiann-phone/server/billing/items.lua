local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/billing/items'] = __tlua_m; ---Printed invoices: issuers hand out a paper item, whoever uses it may open the invoice on the phone for a while.
local SetUseableItem = __tlua['tgiann-phone/server/utilty/useableItems'].SetUseableItem;
local FormatMoney = __tlua['tgiann-phone/shared/main'].FormatMoney;

local BillingStore = __tlua['tgiann-phone/server/billing/store'].BillingStore;

local BillingAuth = __tlua['tgiann-phone/server/billing/auth'].BillingAuth;
local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;
;
local AddPhoneNotification = __tlua['tgiann-phone/server/notification'].AddPhoneNotification;

local BillingItems = {} __tlua_m.BillingItems = BillingItems;

---@type table<string, table<number, number>> citizenid -> invoice id -> GetGameTimer when the view ends
local views = {}

function BillingItems.grantView(citizenid, invoiceId, minutes)
    views[citizenid] = views[citizenid] or {}
    views[citizenid][invoiceId] = GetGameTimer() + math.max(1, minutes) * 60000
end

function BillingItems.viewGranted(citizenid, invoiceId)
    local list = views[citizenid]
    local expiresAt = list and list[invoiceId]
    if not expiresAt then return false end
    if GetGameTimer() < expiresAt then return true end
    list[invoiceId] = nil
    if next(list) == nil then views[citizenid] = nil end
    return false
end

---@return table result
function BillingItems.print(session, id)
    local paper = config.billing.paperItem
    if not paper or not paper.active then return { ok = false, error = "UI_BILLING_MSG_NOT_ALLOWED" } end
    local invoice = BillingStore.get(tonumber(id) or 0)
    if not invoice or not BillingAuth.isStaff(session, invoice) then return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" } end
    if invoice.status ~= "pending" and invoice.status ~= "unpaid" then return { ok = false, error = "UI_BILLING_MSG_NOT_PRINTABLE" } end
    local metadata = {
        invoiceId = invoice.id,
        ref = invoice.ref,
        label = t("BILLING_PAPER_LABEL", invoice.ref),
        description = t("BILLING_PAPER_DESC", invoice.senderLabel, FormatMoney(invoice.total), invoice.receiverName),
    }
    if tgiLib.addItem(session.xPlayer, paper.itemName, 1, nil, metadata) == false then
        return { ok = false, error = "UI_BILLING_MSG_INVENTORY_FULL" }
    end
    BillingStore.addEvent(invoice.id, "printed", session.citizenid)
    return { ok = true, message = "UI_BILLING_MSG_PRINTED", params = { invoice.ref } }
end

---The printed invoice item follows the panel (server/admin/billing.lua calls this after every billing edit).
function BillingItems.bind()
    local paper = config.billing.paperItem
    SetUseableItem("billingPaper", paper.active and paper.itemName or false, function(source, itemData)
        if not PhoneApps.isEnabled("billing") or not config.billing.paperItem.active then return end
        local info = type(itemData) == "table" and (itemData.info or itemData.metadata) or nil
        local invoiceId = type(info) == "table" and tonumber(info.invoiceId) or nil
        if not invoiceId then return end
        local xPlayer = tgiLib.getPlayer(source)
        if not xPlayer then return end
        if not BillingStore.get(invoiceId) then
            AddPhoneNotification(source, { app = "billing", title = t("BILLING_NOTIF_TITLE"), message = t("BILLING_PAPER_GONE") })
            return
        end
        BillingItems.grantView(tostring(xPlayer:getCid()), invoiceId, tonumber(config.billing.paperItem.viewMinutes) or 10)
        local invoice = BillingStore.get(invoiceId)
        if not invoice then return end
        invoice.refunds = __tlua['tgiann-phone/server/billing/refunds'].BillingRefunds.refundsOf and __tlua['tgiann-phone/server/billing/refunds'].BillingRefunds.refundsOf(invoiceId) or {}
        TriggerClientEvent("tgiann-phone:showPaper", source, invoice, invoice.receiverCitizenid == tostring(xPlayer:getCid()))
    end)
end
-- built from items.tlua by cfx-lua-ls
