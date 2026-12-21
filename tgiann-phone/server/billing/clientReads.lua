---Read-only billing data about the calling player for the client exports. The identity always comes from the source.
---Over the call limit a read answers from the player's last real result for the same arguments, or waits for the next window.

local MAX_CALLS_PER_SECOND = 10
local MAX_WAIT_MS = 1000
local CACHE_SIZE = 20
local INVOICE_CALLBACK = "tgiann-phone:billingReadInvoice"

---@type table<number, { count: number, resetAt: number }>
local windows = {}

---@type table<number, BillingReadCache>
local caches = {}

---@param source number
---@return boolean
local function admit(source)
    local now = GetGameTimer()
    local window = windows[source]
    if not window or now >= window.resetAt then
        window = { count = 0, resetAt = now + 1000 }
        windows[source] = window
    end
    if window.count >= MAX_CALLS_PER_SECOND then return false end
    window.count = window.count + 1
    return true
end

---Holds the call until the window has room again, at most MAX_WAIT_MS.
---@param source number
local function waitForSlot(source)
    local deadline = GetGameTimer() + MAX_WAIT_MS
    while not admit(source) do
        local now = GetGameTimer()
        if now >= deadline then return end
        Wait(math.max(1, math.min(windows[source].resetAt, deadline) - now))
    end
end

---@param source number
---@return BillingViewer?
local function viewerOf(source)
    local xPlayer = tgiLib.getPlayer(source)
    if not xPlayer then return nil end
    local citizenid = tostring(tgiLib.getCid(xPlayer))
    if type(citizenid) ~= "string" or citizenid == "" then return nil end
    return { citizenid = citizenid, xPlayer = xPlayer }
end

---@param source number
---@param citizenid string
---@return BillingReadCache
local function cacheOf(source, citizenid)
    local cache = caches[source]
    if not cache or cache.citizenid ~= citizenid then
        cache = { citizenid = citizenid, keys = {}, values = {} }
        caches[source] = cache
    end
    return cache
end

---@param cache BillingReadCache
---@param key string
local function forget(cache, key)
    if cache.values[key] == nil then return end
    cache.values[key] = nil
    for i = 1, #cache.keys do
        if cache.keys[i] == key then
            table.remove(cache.keys, i)
            return
        end
    end
end

---`result`: packed return values.
---@param cache BillingReadCache
---@param key string
---@param result table
local function remember(cache, key, result)
    forget(cache, key)
    cache.values[key] = result
    cache.keys[#cache.keys + 1] = key
    if #cache.keys > CACHE_SIZE then cache.values[table.remove(cache.keys, 1)] = nil end
end

BillingReads = {}

---Drops what the reads remember about an invoice: every read of its receiver, and the invoice itself for everyone else.
---@param invoice BillingInvoice
function BillingReads.dropReadCache(invoice)
    local byId, byRef = INVOICE_CALLBACK .. "|" .. tostring(invoice.id), INVOICE_CALLBACK .. "|" .. tostring(invoice.ref)
    for source, cache in pairs(caches) do
        if cache.citizenid == invoice.receiverCitizenid then
            caches[source] = nil
        else
            forget(cache, byId)
            forget(cache, byRef)
        end
    end
end

---`fallback`: what the caller gets when billing is off or the player is unknown.
---`normalize`: the one argument the handler gets, also the cache key.
---@param name string
---@param fallback fun():...unknown
---@param normalize fun(...any):any
---@param handler fun(viewer: BillingViewer, arg: any):...unknown
local function register(name, fallback, normalize, handler)
    lib.callback.register(name,
        ---@param ... any
        function(source, ...)
            if not PhoneApps.isEnabled("billing") then return fallback() end
            local viewer = viewerOf(source)
            if not viewer then return fallback() end
            local arg = normalize(...)
            local key = name .. "|" .. tostring(arg)
            if not admit(source) then
                local cached = cacheOf(source, viewer.citizenid).values[key]
                if cached then return table.unpack(cached, 1, cached.n) end
                waitForSlot(source)
            end
            local result = table.pack(handler(viewer, arg))
            remember(cacheOf(source, viewer.citizenid), key, result)
            return table.unpack(result, 1, result.n)
        end)
end

---@return boolean
local function none() return false end
---@return BillingInvoice[], boolean
local function emptyList() return {}, false end
---@return BillingSummary
local function emptySummary() return { unpaidCount = 0, unpaidTotal = 0, pendingCount = 0, overdueCount = 0, disputedCount = 0 } end
---@return nil
local function nothing() return nil end
---@return string
local function noArg() return "" end

---@param amount any
---@return number
local function cleanAmount(amount)
    local limit = tonumber(amount) or 0
    if limit ~= limit or limit < 0 then return 0.0 end
    return limit + 0.0
end

---@param offset any
---@return integer
local function cleanOffset(offset)
    local value = tonumber(offset) or 0
    if value ~= value or value < 0 or value == math.huge then return 0 end
    return math.floor(value)
end

---@param id any
---@return number|string|false
local function cleanId(id)
    if type(id) == "string" then return #id <= 32 and id or false end
    if type(id) ~= "number" or id <= 0 or id % 1 ~= 0 then return false end
    return math.floor(id)
end

register("tgiann-phone:billingReadHasUnpaidInvoices", none, noArg, function(viewer)
    return BillingStore.summary(viewer.citizenid).unpaidCount > 0
end)

register("tgiann-phone:billingReadHasUnpaidInvoicesOver", none, cleanAmount, function(viewer, amount)
    return BillingApi.unpaidTotalOver(viewer.citizenid, amount)
end)

register("tgiann-phone:billingReadUnpaidInvoices", emptyList, noArg, function(viewer)
    return BillingApi.unpaidInvoices(viewer.citizenid)
end)

register("tgiann-phone:billingReadReceivedInvoices", emptyList, cleanOffset, function(viewer, offset)
    return BillingStore.listReceived(viewer.citizenid, offset)
end)

register("tgiann-phone:billingReadSummary", emptySummary, noArg, function(viewer)
    return BillingStore.summary(viewer.citizenid)
end)

register(INVOICE_CALLBACK, nothing, cleanId, function(viewer, id)
    if not id then return nil end
    local invoice = BillingApi.findInvoice(id)
    if not invoice or not BillingAuth.canView(viewer --[[@as PhoneSession]], invoice) then return nil end
    return invoice
end)

AddEventHandler("playerDropped", function()
    windows[source] = nil
    caches[source] = nil
end)
