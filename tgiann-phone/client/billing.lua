---Billing app: NUI callbacks are thin proxies to the server, deltas are forwarded to the UI.
local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local CALLBACKS = {
    "billingData", "billingList", "billingInvoice", "billingSenders", "billingNearby",
    "billingPayOptions", "billingCreate", "billingRespond", "billingPay", "billingPayAllPreview", "billingPayAll", "billingCancel",
    "billingBusiness", "billingBusinessStats", "billingBusinessSave", "billingBusinessInvoices",
    "billingInventory", "billingRefund", "billingDispute", "billingResolve", "billingDisputes",
    "billingPrint", "billingCitizens", "billingCitizenDebts",
}

for _, name in ipairs(CALLBACKS) do
    RegisterNuiCallback(name, function(data, cb)
        cb(lib.callback.await("tgiann-phone:" .. name, false, data) or { ok = false })
    end)
end

RegisterNetEvent("tgiann-phone:billingDelta")
AddEventHandler("tgiann-phone:billingDelta", function(delta)
    UiUtility.sendNuiMessage("billingDelta", delta)
end)
-- built from billing.tlua by cfx-lua-ls
