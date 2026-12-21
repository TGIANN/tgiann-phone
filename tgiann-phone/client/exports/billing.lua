---Read-only billing data about the local player. Nothing here creates, pays or changes an invoice.

---@return boolean
local function hasUnpaidInvoices()
    if not PhoneApps.isEnabled("billing") then return false end
    return lib.callback.await("tgiann-phone:billingReadHasUnpaidInvoices", false) == true
end

---`amount`: compared with what the player still owes on unpaid invoices, invalid or negative counts as 0.
---@param amount number
---@return boolean
local function hasUnpaidInvoicesOver(amount)
    if not PhoneApps.isEnabled("billing") then return false end
    local limit = tonumber(amount) or 0
    if limit ~= limit or limit < 0 then limit = 0 end
    return lib.callback.await("tgiann-phone:billingReadHasUnpaidInvoicesOver", false, limit) == true
end

---@return BillingOpenInvoice[]
local function getUnpaidInvoices()
    if not PhoneApps.isEnabled("billing") then return {} end
    ---@type BillingOpenInvoice[]?
    local list = lib.callback.await("tgiann-phone:billingReadUnpaidInvoices", false)
    return type(list) == "table" and list or {}
end

---Returns `invoices` (open ones first, then the rest newest first), `hasMore`.
---@param options? BillingReceivedOptions
---@return BillingInvoice[], boolean
local function getReceivedInvoices(options)
    if not PhoneApps.isEnabled("billing") then return {}, false end
    local offset = type(options) == "table" and tonumber(options.offset) or 0
    ---@type BillingInvoice[]?, boolean?
    local list, hasMore = lib.callback.await("tgiann-phone:billingReadReceivedInvoices", false, math.max(0, math.floor(offset or 0)))
    return type(list) == "table" and list or {}, hasMore == true
end

---`id`: invoice id or ref ("INV-...").
---Returns `invoice` (nil when it does not exist or the player may not see it).
---@param id number|string
---@return BillingInvoice?
local function getInvoice(id)
    if not PhoneApps.isEnabled("billing") then return nil end
    if type(id) ~= "number" and type(id) ~= "string" then return nil end
    ---@type BillingInvoice?
    local invoice = lib.callback.await("tgiann-phone:billingReadInvoice", false, id)
    return type(invoice) == "table" and invoice or nil
end

---@return BillingSummary
local function getBillingSummary()
    local summary = PhoneApps.isEnabled("billing") and lib.callback.await("tgiann-phone:billingReadSummary", false) or nil
    if type(summary) == "table" then return summary end
    return { unpaidCount = 0, unpaidTotal = 0, pendingCount = 0, overdueCount = 0, disputedCount = 0 }
end

Export("HasUnpaidInvoices", hasUnpaidInvoices)
Export("HasUnpaidInvoicesOver", hasUnpaidInvoicesOver)
Export("GetUnpaidInvoices", getUnpaidInvoices)
Export("GetReceivedInvoices", getReceivedInvoices)
Export("GetInvoice", getInvoice)
Export("GetBillingSummary", getBillingSummary)
