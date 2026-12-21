---Billing app NUI callbacks. The snapshot is sent once per session, deltas keep it fresh.

---@param source number
---@param cb fun(session: PhoneSession):table
---@return table
local function withSession(source, cb)
    if not PhoneApps.isEnabled("billing") then return { ok = false, error = "UI_BILLING_UNAVAILABLE" } end
    local session = BillingService.readySession(source)
    if not session then return { ok = false, error = "UI_BILLING_UNAVAILABLE" } end
    return cb(session)
end

---Returns `invoices`, `hasMore`.
---@param session PhoneSession
---@param box "received"|"sent"
---@param offset number
---@return BillingInvoice[], boolean
local function listBox(session, box, offset)
    if box == "sent" then return BillingStore.listSent(session.citizenid, BillingAuth.senders(session), offset) end
    return BillingStore.listReceived(session.citizenid, offset)
end

lib.callback.register("tgiann-phone:billingData", function(source)
    return withSession(source, function(session)
        BillingService.loaded[source] = true
        BillingMoney.claimPayouts(session)
        local received, receivedMore = listBox(session, "received", 0)
        local sent, sentMore = listBox(session, "sent", 0)
        return {
            ok = true,
            citizenid = session.citizenid,
            senders = BillingService.sendersOf(session),
            summary = BillingStore.summary(session.citizenid),
            received = { invoices = received, hasMore = receivedMore },
            sent = { invoices = sent, hasMore = sentMore },
            limits = {
                maxAmount = config.billing.maxAmount,
                maxItems = config.billing.maxItems,
                maxQuantity = config.billing.maxQuantity,
                maxPhotos = config.billing.maxPhotos,
                defaultDueDays = BillingService.setting("defaultDueDays"),
                maxDueDays = BillingService.setting("maxDueDays"),
                installmentsMax = BillingService.setting("installmentsMax"),
                installmentMinDays = BillingService.setting("installmentMinDays"),
                signatures = BillingService.setting("signatures") == true,
                refunds = config.billing.refunds ~= nil and config.billing.refunds.active == true,
                disputes = config.billing.disputes ~= nil and config.billing.disputes.active == true,
                disputeResolver = BillingAuth.isResolver(session),
                cityOfficial = BillingAuth.isOfficial(session),
                paperItem = config.billing.paperItem ~= nil and config.billing.paperItem.active == true,
            },
        }
    end)
end)

lib.callback.register("tgiann-phone:billingList",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            local box = data.box == "sent" and "sent" or "received"
            local invoices, hasMore = listBox(session, box, math.max(0, math.floor(tonumber(data.offset) or 0)))
            return { ok = true, box = box, invoices = invoices, hasMore = hasMore }
        end)
    end)

lib.callback.register("tgiann-phone:billingInvoice",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            local invoice = type(data) == "table" and BillingService.visible(session, data.id) or nil
            if not invoice then return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" } end
            invoice.refunds = BillingRefunds.refundsOf(invoice.id)
            return { ok = true, invoice = invoice }
        end)
    end)

lib.callback.register("tgiann-phone:billingSenders", function(source)
    return withSession(source, function(session)
        return { ok = true, senders = BillingService.sendersOf(session) }
    end)
end)

lib.callback.register("tgiann-phone:billingNearby", function(source)
    return withSession(source, function()
        return { ok = true, players = BillingService.nearby(source) }
    end)
end)

lib.callback.register("tgiann-phone:billingPayOptions", function(source)
    return withSession(source, function(session)
        return { ok = true, options = BillingMoney.options(session), bank = BillingMoney.bankActive() }
    end)
end)

lib.callback.register("tgiann-phone:billingCreate",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            return BillingService.create(session, data)
        end)
    end)

lib.callback.register("tgiann-phone:billingRespond",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            return BillingService.respond(session, data.id, data.accept == true, type(data.signature) == "string" and data.signature or nil)
        end)
    end)

lib.callback.register("tgiann-phone:billingPay",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            return BillingService.pay(session, data.id, data.option, type(data.signature) == "string" and data.signature or nil)
        end)
    end)

lib.callback.register("tgiann-phone:billingPayAllPreview", function(source)
    return withSession(source, function(session)
        return BillingService.payAllPreview(session)
    end)
end)

lib.callback.register("tgiann-phone:billingPayAll",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            return BillingService.payAll(session, data.ids, data.option)
        end)
    end)

lib.callback.register("tgiann-phone:billingCancel",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            return BillingService.cancel(session, data.id)
        end)
    end)

lib.callback.register("tgiann-phone:billingPrint",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            return BillingItems.print(session, data.id)
        end)
    end)

lib.callback.register("tgiann-phone:billingBusiness", function(source)
    return withSession(source, function(session)
        ---@type table<integer, BillingBusinessOverview>
        local list = {}
        for i, sender in ipairs(BillingAuth.managed(session)) do list[i] = BillingBusiness.overview(sender) end
        return { ok = true, businesses = list }
    end)
end)

lib.callback.register("tgiann-phone:billingBusinessStats",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            local sender = BillingAuth.resolveManaged(session, data.type, data.id)
            if not sender then return { ok = false, error = "UI_BILLING_MSG_NOT_ALLOWED" } end
            return { ok = true, stats = BillingBusiness.stats(sender, data.period) }
        end)
    end)

lib.callback.register("tgiann-phone:billingBusinessSave",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            local sender = BillingAuth.resolveManaged(session, data.type, data.id)
            if not sender then return { ok = false, error = "UI_BILLING_MSG_NOT_ALLOWED" } end
            local ok, err, limit = BillingBusiness.save(sender.type, sender.id, data.section, data.value)
            if not ok then return { ok = false, error = err, params = limit and { limit } or nil, business = BillingBusiness.overview(sender) } end
            BillingService.pushBusinessSenders(sender.type, sender.id)
            local business = BillingBusiness.overview(sender)
            local message = data.section == "brand" and business.logoPending and "UI_BILLING_MSG_LOGO_PENDING" or "UI_BILLING_MSG_SAVED"
            return { ok = true, message = message, business = business }
        end)
    end)

lib.callback.register("tgiann-phone:billingBusinessInvoices",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            local sender = BillingAuth.resolve(session, data.type, data.id)
            if not sender or sender.type == "player" or not sender.role.viewAll then return { ok = false, error = "UI_BILLING_MSG_NOT_ALLOWED" } end
            local filter = (data.filter == "open" or data.filter == "paid" or data.filter == "closed") and data.filter or "all"
            local query = type(data.query) == "string" and data.query:gsub("[%%_\\]", ""):sub(1, 30) or ""
            local invoices, hasMore, counts = BillingStore.listBusiness(sender.type, sender.id, filter, query, math.max(0, math.floor(tonumber(data.offset) or 0)))
            return { ok = true, invoices = invoices, hasMore = hasMore, counts = counts }
        end)
    end)

lib.callback.register("tgiann-phone:billingRefund",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            return BillingRefunds.refund(session, data.id, data.amount, data.reason)
        end)
    end)

lib.callback.register("tgiann-phone:billingDispute",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            return BillingDisputes.dispute(session, data.id, data.reason)
        end)
    end)

lib.callback.register("tgiann-phone:billingResolve",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" then return { ok = false } end
            return BillingDisputes.resolveDispute(session, data.id, data.resolution, data.note, data.newTotal)
        end)
    end)

lib.callback.register("tgiann-phone:billingDisputes", function(source)
    return withSession(source, function(session)
        return BillingDisputes.disputes(session)
    end)
end)

lib.callback.register("tgiann-phone:billingCitizens",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if not BillingAuth.isOfficial(session) then return { ok = false, error = "UI_BILLING_MSG_NOT_ALLOWED" } end
            local query = type(data) == "table" and type(data.query) == "string" and CleanText((data.query:gsub("[%%_\\]", "")), 40) or ""
            if #query < 2 then return { ok = true, citizens = {} } end
            local rows, citizens = SearchCharacters(query), {}
            for i = 1, math.min(#rows, 25) do citizens[i] = { id = rows[i].id, name = rows[i].name } end
            return { ok = true, citizens = citizens }
        end)
    end)

lib.callback.register("tgiann-phone:billingCitizenDebts",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if not BillingAuth.isOfficial(session) then return { ok = false, error = "UI_BILLING_MSG_NOT_ALLOWED" } end
            local citizenid = type(data) == "table" and type(data.citizenid) == "string" and data.citizenid:sub(1, 64) or ""
            if citizenid == "" then return { ok = false, error = "UI_BILLING_MSG_NOT_FOUND" } end
            local invoices = BillingStore.listOpen(citizenid, 50)
            for i = 1, #invoices do BillingItems.grantView(session.citizenid, invoices[i].id, 10) end
            return { ok = true, summary = BillingStore.summary(citizenid), invoices = invoices }
        end)
    end)
