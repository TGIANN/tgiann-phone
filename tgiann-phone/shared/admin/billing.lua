-- Billing in the phone admin panel: who may send invoices, VAT, due dates and collection, disputes, city taxes,
-- invoice limits and the paper / POS items (data/billing.json, server only), and the business logos waiting for an
-- admin (database rows, billingLogos). server/admin/billing.lua turns the file into config.billing.
local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

local JOB = { type = "name", max = 40, pattern = "^[%w_%-]+$", err = "UI_ADMIN_BILLING_ERR_JOB" }
local VAT = { type = "number", min = 0, max = 100, optional = true }
local OVERDUE = { type = "enum", values = { "partial", "debt", "none" }, optional = true }
local GRADE = { type = "number", min = 0, max = 100, integer = true }

PhoneAdmin.files.billing = {
    kind = "settings",
    path = "data/billing.json",
    sync = "admin",
    defaults = {
        personal = { active = true, requireAccept = true },
        trusted = {},
        jobBosses = false,
        jobs = { { job = "police" }, { job = "ambulance" } },
        ownables = { { rule = "@tgiann-food-jobs", requireAccept = true }, { rule = "@tgiann-mechanic", requireAccept = true } },
        tax = { vatActive = true, vatRate = 5.0, vatPersonal = true, treasuryActive = false },
        collection = { defaultDueDays = 3, maxDueDays = 30, overdueMode = "partial", penaltyMultiplier = 2.0, installmentsMax = 10, installmentMinDays = 1, signatures = true },
        resolvers = { { job = "police", minGrade = 0 } },
        cityLabel = "City Hall",
        officials = { { job = "police", minGrade = 0 } },
        cityTaxes = {
            { id = "company", label = "company", kind = "custom", amount = 100, periodDays = 1, dueDays = 3, active = true },
            { id = "vehicle", label = "vehicle", kind = "vehicle", amount = 20, periodDays = 1, dueDays = 3, active = true },
        },
        limits = { maxAmount = 1000000, maxItems = 20, maxQuantity = 99, maxPhotos = 5, nearbyDistance = 5.0, createCooldown = 5, maxPriceItems = 60 },
        frameworkPayment = { "bank", "cash" },
        brandApproval = true,
        refunds = { active = true, reasonMax = 120 },
        disputes = { active = true, reasonMax = 200 },
        paperItem = { active = true, itemName = "invoice", viewMinutes = 10 },
        pos = { active = true, itemName = "pos_terminal", range = 3.0, timeout = 30 },
        esxBridge = true,
    },
    sections = {
        personal = { type = "object", fields = { active = { type = "bool" }, requireAccept = { type = "bool" } } },
        trusted = {
            type = "list", max = 200, unique = "citizenid",
            of = { type = "object", fields = {
                citizenid = { type = "name", max = 64, pattern = "^%S+$" },
                name = { type = "text", max = 64, optional = true },
                noAccept = { type = "bool", trueOnly = true, optional = true },
                vatRate = VAT,
            } },
        },
        jobBosses = { type = "bool" },
        jobs = {
            type = "list", max = 200, unique = "job",
            of = { type = "object", fields = {
                job = JOB,
                label = { type = "text", max = 64, optional = true },
                requireAccept = { type = "bool", trueOnly = true, optional = true },
                vatRate = VAT,
                overdueMode = OVERDUE,
                commissionMax = { type = "number", min = 0, max = 100, integer = true, optional = true },
            } },
        },
        ownables = {
            type = "list", max = 200, unique = "rule",
            of = { type = "object", fields = {
                rule = { type = "name", max = 60, pattern = "^@?[%w_%-]+%*?$", err = "UI_ADMIN_BILLING_ERR_OWNABLE" },
                requireAccept = { type = "bool", trueOnly = true, optional = true },
                vatRate = VAT,
                overdueMode = OVERDUE,
            } },
        },
        tax = { type = "object", fields = {
            vatActive = { type = "bool" },
            vatRate = { type = "number", min = 0, max = 100 },
            vatPersonal = { type = "bool" },
            treasuryActive = { type = "bool" },
            treasuryJob = { type = "name", max = 40, pattern = "^[%w_%-]+$", optional = true },
        } },
        collection = {
            type = "object",
            lte = { { "defaultDueDays", "maxDueDays", "UI_ADMIN_BILLING_ERR_DUE" } },
            fields = {
                defaultDueDays = { type = "number", min = 0, max = 365, integer = true },
                maxDueDays = { type = "number", min = 0, max = 365, integer = true },
                overdueMode = { type = "enum", values = { "partial", "debt", "none" } },
                penaltyMultiplier = { type = "number", min = 1, max = 10 },
                installmentsMax = { type = "number", min = 1, max = 24, integer = true },
                installmentMinDays = { type = "number", min = 1, max = 60, integer = true },
                signatures = { type = "bool" },
            },
        },
        resolvers = { type = "list", max = 50, unique = "job", of = { type = "object", fields = { job = JOB, minGrade = GRADE } } },
        cityLabel = { type = "text", min = 1, max = 40 },
        officials = { type = "list", max = 50, unique = "job", of = { type = "object", fields = { job = JOB, minGrade = GRADE } } },
        cityTaxes = {
            type = "list", max = 50, unique = "id",
            of = { type = "object", fields = {
                id = { type = "name", max = 40, pattern = "^[%w_%-]+$" },
                label = { type = "text", min = 1, max = 40 },
                kind = { type = "enum", values = { "vehicle", "house", "business", "custom" } },
                amount = { type = "number", min = 1, max = 10000000, integer = true },
                periodDays = { type = "number", min = 1, max = 365, integer = true },
                dueDays = { type = "number", min = 0, max = 365, integer = true },
                active = { type = "bool" },
            } },
        },
        limits = { type = "object", fields = {
            maxAmount = { type = "number", min = 1, max = 1000000000, integer = true },
            maxItems = { type = "number", min = 1, max = 100, integer = true },
            maxQuantity = { type = "number", min = 1, max = 9999, integer = true },
            maxPhotos = { type = "number", min = 0, max = 10, integer = true },
            nearbyDistance = { type = "number", min = 1, max = 50 },
            createCooldown = { type = "number", min = 0, max = 600, integer = true },
            maxPriceItems = { type = "number", min = 1, max = 200, integer = true },
        } },
        frameworkPayment = { type = "names", min = 1, max = 20 },
        brandApproval = { type = "bool" },
        refunds = { type = "object", fields = { active = { type = "bool" }, reasonMax = { type = "number", min = 20, max = 255, integer = true } } },
        disputes = { type = "object", fields = { active = { type = "bool" }, reasonMax = { type = "number", min = 20, max = 255, integer = true } } },
        paperItem = { type = "object", fields = { active = { type = "bool" }, itemName = { type = "name" }, viewMinutes = { type = "number", min = 1, max = 120, integer = true } } },
        pos = { type = "object", fields = { active = { type = "bool" }, itemName = { type = "name" }, range = { type = "number", min = 1, max = 20 }, timeout = { type = "number", min = 5, max = 300, integer = true } } },
        esxBridge = { type = "bool" },
    },
}

-- Business logos waiting for an admin: database rows the server keeps here while panels are open
PhoneAdmin.files.billingLogos = {
    store = "script",
    keyMax = 128,
    keyPattern = "^%a+:.+$",
    sections = {
        label = { type = "text", max = 120 },
        url = { type = "text", max = 500 },
    },
}

-- a job / business row of the billing rules: own VAT, own overdue rule
local function entryCards(extra)
    local fields = {
        { widget = "switch", path = "requireAccept", label = "UI_ADMIN_BILLING_JOB_ACCEPT", hint = "UI_ADMIN_BILLING_JOB_ACCEPT_HINT" },
        { widget = "switch", path = "vatRate", on = 10, clear = true, label = "UI_ADMIN_BILLING_ENTRY_VAT_CUSTOM", hint = "UI_ADMIN_BILLING_ENTRY_VAT_HINT" },
        { widget = "number", path = "vatRate", min = 0, max = 100, step = 0.5, decimals = 2, label = "UI_ADMIN_BILLING_ENTRY_VAT", hint = "UI_ADMIN_BILLING_ENTRY_VAT_RATE_HINT", showIf = { path = "vatRate" } },
        { widget = "select", path = "overdueMode", none = "UI_ADMIN_BILLING_OVERDUE_DEFAULT", options = PhoneAdmin.OVERDUE_OPTIONS, label = "UI_ADMIN_BILLING_ENTRY_OVERDUE_LABEL", hint = "UI_ADMIN_BILLING_OVERDUE_DEFAULT_DESC" },
    }
    for _, field in ipairs(extra or {}) do fields[#fields + 1] = field end
    return fields
end

PhoneAdmin.tab(10, {
    id = "billing",
    file = "billing",
    icon = "file-invoice-dollar",
    label = "UI_ADMIN_MODULE_BILLING",
    desc = "UI_ADMIN_MODULE_BILLING_DESC",
    groups = {
        { id = "rules", icon = "users", label = "UI_ADMIN_BILLING_GROUP_RULES" },
        { id = "tax", icon = "percent", label = "UI_ADMIN_BILLING_TAX" },
        { id = "collection", icon = "calendar", label = "UI_ADMIN_BILLING_COLLECTION" },
        { id = "city", icon = "building", label = "UI_ADMIN_BILLING_CITY" },
        { id = "invoices", icon = "file-invoice", label = "UI_ADMIN_BILLING_GROUP_INVOICES" },
    },
    cards = {
        { group = "rules", icon = "user", title = "UI_ADMIN_BILLING_PERSONAL", desc = "UI_ADMIN_BILLING_PERSONAL_DESC", fields = {
            { widget = "switch", path = "personal.active", label = "UI_ADMIN_BILLING_PERSONAL_ACTIVE", hint = "UI_ADMIN_BILLING_PERSONAL_ACTIVE_HINT" },
            { widget = "switch", path = "personal.requireAccept", label = "UI_ADMIN_BILLING_REQUIRE_ACCEPT", hint = "UI_ADMIN_BILLING_REQUIRE_ACCEPT_HINT" },
        } },
        { group = "rules", icon = "user-shield", title = "UI_ADMIN_BILLING_TRUSTED", desc = "UI_ADMIN_BILLING_TRUSTED_DESC", fields = {
            { widget = "list", path = "trusted", addLabel = "UI_ADMIN_BILLING_TRUSTED_ADD", newRow = {}, firstPlayer = { path = "citizenid", namePath = "name" }, max = 200, search = true,
              rows = { { widget = "text", path = "name" } }, rowTitle = "{name}", rowSub = "{citizenid}",
              detail = { title = "{name}", cards = {
                  { icon = "user", title = "UI_ADMIN_BILLING_TRUSTED_WHO", fields = {
                      { widget = "facts", path = "", rows = { { label = "UI_ADMIN_PEOPLE_CITIZENID", path = "citizenid", mono = true } } },
                      { widget = "text", path = "name", max = 64, label = "UI_ADMIN_PEOPLE_NAME" },
                      { widget = "switch", path = "noAccept", label = "UI_ADMIN_BILLING_TRUSTED_NO_ACCEPT", hint = "UI_ADMIN_BILLING_TRUSTED_NO_ACCEPT_HINT" },
                      { widget = "switch", path = "vatRate", on = 10, clear = true, label = "UI_ADMIN_BILLING_ENTRY_VAT_CUSTOM", hint = "UI_ADMIN_BILLING_ENTRY_VAT_HINT" },
                      { widget = "number", path = "vatRate", min = 0, max = 100, step = 0.5, decimals = 2, label = "UI_ADMIN_BILLING_ENTRY_VAT", hint = "UI_ADMIN_BILLING_ENTRY_VAT_RATE_HINT", showIf = { path = "vatRate" } },
                  } },
              } } },
        } },
        { group = "rules", icon = "briefcase", title = "UI_ADMIN_BILLING_JOBS", desc = "UI_ADMIN_BILLING_JOBS_DESC", fields = {
            { widget = "switch", path = "jobBosses", label = "UI_ADMIN_BILLING_BOSSES", hint = "UI_ADMIN_BILLING_BOSSES_HINT" },
            { widget = "list", path = "jobs", addLabel = "UI_ADMIN_BILLING_JOB_ADD", newRow = {}, max = 200, firstSelect = "job",
              rows = { { widget = "select", path = "job", source = "jobs", label = "UI_ADMIN_BILLING_JOB" } }, rowTitle = "{job}", rowSub = "{label}",
              detail = { title = "{job}", cards = {
                  { icon = "briefcase", title = "UI_ADMIN_BILLING_JOB", fields = entryCards({
                      { widget = "select", path = "job", source = "jobs", label = "UI_ADMIN_BILLING_JOB" },
                      { widget = "text", path = "label", max = 64, label = "UI_ADMIN_BILLING_JOB_LABEL" },
                      { widget = "switch", path = "commissionMax", on = 20, clear = true, label = "UI_ADMIN_BILLING_ENTRY_COMMISSION_MAX", hint = "UI_ADMIN_BILLING_ENTRY_COMMISSION_MAX_HINT" },
                      { widget = "number", path = "commissionMax", min = 0, max = 100, integer = true, label = "UI_ADMIN_BILLING_ENTRY_COMMISSION_MAX_VALUE", hint = "UI_ADMIN_BILLING_ENTRY_COMMISSION_MAX_VALUE_HINT", showIf = { path = "commissionMax" } },
                  }) },
              } } },
        } },
        { group = "rules", icon = "store", title = "UI_ADMIN_BILLING_OWNABLES", desc = "UI_ADMIN_BILLING_OWNABLES_DESC", fields = {
            { widget = "list", path = "ownables", addLabel = "UI_ADMIN_BILLING_OWNABLE_ADD", newRow = {}, max = 200, firstSelect = "rule",
              rows = { { widget = "select", path = "rule", source = "lookup:billingOwnables", custom = true, label = "UI_ADMIN_BILLING_OWNABLE", hint = "UI_ADMIN_BILLING_OWNABLE_HINT" } },
              rowTitle = "{rule}",
              detail = { title = "{rule}", cards = {
                  { icon = "store", title = "UI_ADMIN_BILLING_OWNABLE", fields = entryCards({
                      { widget = "select", path = "rule", source = "lookup:billingOwnables", custom = true, label = "UI_ADMIN_BILLING_OWNABLE", hint = "UI_ADMIN_BILLING_OWNABLE_HINT" },
                  }) },
              } } },
        } },

        { group = "tax", icon = "percent", title = "UI_ADMIN_BILLING_TAX", desc = "UI_ADMIN_BILLING_TAX_DESC", fields = {
            { widget = "switch", path = "tax.vatActive", label = "UI_ADMIN_BILLING_VAT_ACTIVE", hint = "UI_ADMIN_BILLING_VAT_ACTIVE_HINT" },
            { widget = "number", path = "tax.vatRate", min = 0, max = 100, step = 0.5, decimals = 2, label = "UI_ADMIN_BILLING_VAT_RATE", hint = "UI_ADMIN_BILLING_VAT_RATE_HINT", showIf = { path = "tax.vatActive", equals = true } },
            { widget = "switch", path = "tax.vatPersonal", label = "UI_ADMIN_BILLING_VAT_PERSONAL", hint = "UI_ADMIN_BILLING_VAT_PERSONAL_HINT", showIf = { path = "tax.vatActive", equals = true } },
        } },
        { group = "tax", icon = "building-columns", title = "UI_ADMIN_BILLING_TREASURY_CARD", desc = "UI_ADMIN_BILLING_TREASURY_CARD_DESC", fields = {
            { widget = "notice", path = "", lookup = "billingTreasury", key = "balance" },
            { widget = "notice", path = "", lookup = "billingTreasury", key = "vat" },
            { widget = "notice", path = "", lookup = "billingTreasury", key = "tax" },
            { widget = "notice", path = "", lookup = "billingTreasury", key = "commission" },
            { widget = "switch", path = "tax.treasuryActive", label = "UI_ADMIN_BILLING_TREASURY_ACTIVE", hint = "UI_ADMIN_BILLING_TREASURY_ACTIVE_HINT2" },
            { widget = "select", path = "tax.treasuryJob", source = "jobs", label = "UI_ADMIN_BILLING_TREASURY_JOB", hint = "UI_ADMIN_BILLING_TREASURY_JOB_HINT", showIf = { path = "tax.treasuryActive", equals = true } },
        } },

        { group = "collection", icon = "calendar", title = "UI_ADMIN_BILLING_COLLECTION", desc = "UI_ADMIN_BILLING_COLLECTION_DESC", fields = {
            { widget = "number", path = "collection.maxDueDays", min = 0, max = 365, integer = true, label = "UI_ADMIN_BILLING_MAX_DUE", hint = "UI_ADMIN_BILLING_MAX_DUE_HINT" },
            { widget = "number", path = "collection.defaultDueDays", min = 0, max = 365, integer = true, label = "UI_ADMIN_BILLING_DEFAULT_DUE", hint = "UI_ADMIN_BILLING_DEFAULT_DUE_HINT", showIf = { path = "collection.maxDueDays", notEquals = 0 } },
            { widget = "select", path = "collection.overdueMode", options = PhoneAdmin.OVERDUE_OPTIONS, label = "UI_ADMIN_BILLING_OVERDUE_MODE", hint = "UI_ADMIN_BILLING_OVERDUE_MODE_HINT" },
            { widget = "number", path = "collection.penaltyMultiplier", min = 1, max = 10, step = 0.1, decimals = 2, unit = "x", label = "UI_ADMIN_BILLING_PENALTY", hint = "UI_ADMIN_BILLING_PENALTY_HINT", showIf = { path = "collection.overdueMode", notEquals = "none" } },
            -- one installment = installments off
            { widget = "switch", path = "collection.installmentsMax", on = 10, off = 1, label = "UI_ADMIN_BILLING_INSTALLMENTS_ACTIVE", hint = "UI_ADMIN_BILLING_INSTALLMENTS_ACTIVE_HINT" },
            { widget = "number", path = "collection.installmentsMax", min = 2, max = 24, integer = true, label = "UI_ADMIN_BILLING_INSTALLMENTS_MAX", hint = "UI_ADMIN_BILLING_INSTALLMENTS_MAX_HINT", showIf = { path = "collection.installmentsMax", notEquals = 1 } },
            { widget = "number", path = "collection.installmentMinDays", min = 1, max = 60, integer = true, label = "UI_ADMIN_BILLING_INSTALLMENT_MIN_DAYS", hint = "UI_ADMIN_BILLING_INSTALLMENT_MIN_DAYS_HINT", showIf = { path = "collection.installmentsMax", notEquals = 1 } },
            { widget = "switch", path = "collection.signatures", label = "UI_ADMIN_BILLING_SIGNATURES", hint = "UI_ADMIN_BILLING_SIGNATURES_HINT" },
        } },
        { group = "collection", icon = "scale-balanced", title = "UI_ADMIN_BILLING_DISPUTES", desc = "UI_ADMIN_BILLING_DISPUTES_DESC", fields = {
            { widget = "switch", path = "disputes.active", label = "UI_ADMIN_BILLING_DISPUTES_ACTIVE", hint = "UI_ADMIN_BILLING_DISPUTES_ACTIVE_HINT" },
            { widget = "number", path = "disputes.reasonMax", min = 20, max = 255, integer = true, label = "UI_ADMIN_BILLING_REASON_MAX", hint = "UI_ADMIN_BILLING_REASON_MAX_HINT", showIf = { path = "disputes.active", equals = true } },
            { widget = "list", path = "resolvers", addLabel = "UI_ADMIN_BILLING_JOB_ADD", newRow = { minGrade = 0 }, max = 50, firstSelect = "job", label = "UI_ADMIN_BILLING_DISPUTE_RESOLVERS",
              rows = {
                  { widget = "select", path = "job", source = "jobs", label = "UI_ADMIN_BILLING_JOB" },
                  { widget = "number", path = "minGrade", min = 0, max = 100, integer = true, label = "UI_ADMIN_BILLING_DISPUTE_MIN_GRADE", hint = "UI_ADMIN_BILLING_DISPUTE_MIN_GRADE_HINT" },
              } },
        } },
        { group = "collection", icon = "rotate-left", title = "UI_ADMIN_BILLING_REFUNDS", desc = "UI_ADMIN_BILLING_REFUNDS_DESC", fields = {
            { widget = "switch", path = "refunds.active", label = "UI_ADMIN_BILLING_REFUNDS_ACTIVE" },
            { widget = "number", path = "refunds.reasonMax", min = 20, max = 255, integer = true, label = "UI_ADMIN_BILLING_REASON_MAX", hint = "UI_ADMIN_BILLING_REASON_MAX_HINT", showIf = { path = "refunds.active", equals = true } },
        } },

        { group = "city", icon = "building", title = "UI_ADMIN_BILLING_CITY", desc = "UI_ADMIN_BILLING_CITY_DESC", fields = {
            { widget = "text", path = "cityLabel", max = 40, label = "UI_ADMIN_BILLING_CITY_LABEL" },
            { widget = "list", path = "officials", addLabel = "UI_ADMIN_BILLING_JOB_ADD", newRow = { minGrade = 0 }, max = 50, firstSelect = "job", label = "UI_ADMIN_BILLING_CITY_OFFICIALS",
              rows = {
                  { widget = "select", path = "job", source = "jobs", label = "UI_ADMIN_BILLING_JOB" },
                  { widget = "number", path = "minGrade", min = 0, max = 100, integer = true, label = "UI_ADMIN_BILLING_DISPUTE_MIN_GRADE", hint = "UI_ADMIN_BILLING_DISPUTE_MIN_GRADE_HINT" },
              } },
        } },
        { group = "city", icon = "receipt", title = "UI_ADMIN_BILLING_TAXES", desc = "UI_ADMIN_BILLING_TAXES_DESC", fields = {
            { widget = "list", path = "cityTaxes", addLabel = "UI_ADMIN_BILLING_TAX_ADD", firstText = "id", max = 50,
              newRow = { id = "", label = "Tax", kind = "custom", amount = 100, periodDays = 7, dueDays = 3, active = true },
              rows = { { widget = "text", path = "label" } }, rowTitle = "{label}", rowSub = "{id}",
              detail = { title = "{label}", cards = {
                  { icon = "receipt", title = "UI_ADMIN_BILLING_TAX_ONE", fields = {
                      { widget = "switch", path = "active", label = "UI_ADMIN_BILLING_TAX_ACTIVE" },
                      { widget = "text", path = "label", max = 40, label = "UI_ADMIN_BILLING_TAX_LABEL" },
                      { widget = "select", path = "kind", label = "UI_ADMIN_BILLING_TAX_KIND", options = {
                          { value = "vehicle", label = "UI_ADMIN_BILLING_TAX_KIND_VEHICLE" },
                          { value = "house", label = "UI_ADMIN_BILLING_TAX_KIND_HOUSE" },
                          { value = "business", label = "UI_ADMIN_BILLING_TAX_KIND_BUSINESS" },
                          { value = "custom", label = "UI_ADMIN_BILLING_TAX_KIND_CUSTOM" },
                      } },
                      { widget = "number", path = "amount", min = 1, max = 10000000, integer = true, label = "UI_ADMIN_BILLING_TAX_AMOUNT", hint = "UI_ADMIN_BILLING_TAX_AMOUNT_HINT" },
                      { widget = "number", path = "periodDays", min = 1, max = 365, integer = true, label = "UI_ADMIN_BILLING_TAX_PERIOD", hint = "UI_ADMIN_BILLING_TAX_PERIOD_HINT" },
                      { widget = "number", path = "dueDays", min = 0, max = 365, integer = true, label = "UI_ADMIN_BILLING_TAX_DUE", hint = "UI_ADMIN_BILLING_TAX_DUE_HINT" },
                  } },
              } } },
            { widget = "action", path = "", action = "billingRunTaxes", button = "UI_ADMIN_BILLING_TAX_RUN", icon = "play", confirm = "UI_ADMIN_BILLING_TAX_RUN_CONFIRM" },
        } },

        { group = "invoices", icon = "file-invoice", title = "UI_ADMIN_BILLING_LIMITS", desc = "UI_ADMIN_BILLING_LIMITS_DESC", fields = {
            { widget = "number", path = "limits.maxAmount", min = 1, max = 1000000000, integer = true, label = "UI_ADMIN_BILLING_MAX_AMOUNT", hint = "UI_ADMIN_BILLING_MAX_AMOUNT_HINT" },
            { widget = "number", path = "limits.maxItems", min = 1, max = 100, integer = true, label = "UI_ADMIN_BILLING_MAX_ITEMS", hint = "UI_ADMIN_BILLING_MAX_ITEMS_HINT" },
            { widget = "number", path = "limits.maxQuantity", min = 1, max = 9999, integer = true, label = "UI_ADMIN_BILLING_MAX_QUANTITY", hint = "UI_ADMIN_BILLING_MAX_QUANTITY_HINT" },
            { widget = "number", path = "limits.maxPhotos", min = 0, max = 10, integer = true, label = "UI_ADMIN_BILLING_MAX_PHOTOS", hint = "UI_ADMIN_BILLING_MAX_PHOTOS_HINT" },
            { widget = "number", path = "limits.maxPriceItems", min = 1, max = 200, integer = true, label = "UI_ADMIN_BILLING_MAX_PRICE_ITEMS", hint = "UI_ADMIN_BILLING_MAX_PRICE_ITEMS_HINT" },
            { widget = "number", path = "limits.nearbyDistance", min = 1, max = 50, step = 0.5, decimals = 1, unit = "m", label = "UI_ADMIN_BILLING_NEARBY", hint = "UI_ADMIN_BILLING_NEARBY_HINT" },
            { widget = "number", path = "limits.createCooldown", min = 0, max = 600, integer = true, unit = "UI_ADMIN_UNIT_SECONDS", label = "UI_ADMIN_BILLING_COOLDOWN", hint = "UI_ADMIN_BILLING_COOLDOWN_HINT" },
        } },
        { group = "invoices", icon = "wallet", title = "UI_ADMIN_BILLING_PAYMENT", desc = "UI_ADMIN_BILLING_PAYMENT_DESC", fields = {
            { widget = "checklist", path = "frameworkPayment", source = "accounts" },
            { widget = "switch", path = "brandApproval", label = "UI_ADMIN_BILLING_BRAND_APPROVAL", hint = "UI_ADMIN_BILLING_BRAND_APPROVAL_HINT" },
            { widget = "switch", path = "esxBridge", label = "UI_ADMIN_BILLING_ESX_BRIDGE", hint = "UI_ADMIN_BILLING_ESX_BRIDGE_HINT" },
        } },
        { group = "invoices", icon = "print", title = "UI_ADMIN_BILLING_PAPER", desc = "UI_ADMIN_BILLING_PAPER_DESC", fields = {
            { widget = "switch", path = "paperItem.active", label = "UI_ADMIN_BILLING_PAPER_ACTIVE" },
            { widget = "item", path = "paperItem.itemName", label = "UI_ADMIN_BILLING_ITEM", hint = "UI_ADMIN_BILLING_PAPER_ITEM_HINT", showIf = { path = "paperItem.active", equals = true } },
            { widget = "number", path = "paperItem.viewMinutes", min = 1, max = 120, integer = true, unit = "UI_ADMIN_UNIT_MINUTES", label = "UI_ADMIN_BILLING_PAPER_VIEW", hint = "UI_ADMIN_BILLING_PAPER_VIEW_HINT", showIf = { path = "paperItem.active", equals = true } },
        } },
        { group = "invoices", icon = "cash-register", title = "UI_ADMIN_BILLING_POS", desc = "UI_ADMIN_BILLING_POS_DESC", fields = {
            { widget = "switch", path = "pos.active", label = "UI_ADMIN_BILLING_POS_ACTIVE" },
            { widget = "item", path = "pos.itemName", label = "UI_ADMIN_BILLING_ITEM", hint = "UI_ADMIN_BILLING_POS_ITEM_HINT", showIf = { path = "pos.active", equals = true } },
            { widget = "number", path = "pos.range", min = 1, max = 20, step = 0.5, decimals = 1, unit = "m", label = "UI_ADMIN_BILLING_POS_RANGE", hint = "UI_ADMIN_BILLING_POS_RANGE_HINT", showIf = { path = "pos.active", equals = true } },
            { widget = "number", path = "pos.timeout", min = 5, max = 300, integer = true, unit = "UI_ADMIN_UNIT_SECONDS", label = "UI_ADMIN_BILLING_POS_TIMEOUT", hint = "UI_ADMIN_BILLING_POS_TIMEOUT_HINT", showIf = { path = "pos.active", equals = true } },
        } },
    },
})

PhoneAdmin.tab(11, {
    id = "billingLogos",
    file = "billingLogos",
    icon = "image",
    label = "UI_ADMIN_BILLING_LOGOS",
    desc = "UI_ADMIN_BILLING_LOGOS_DESC2",
    emptyText = "UI_ADMIN_BILLING_LOGOS_EMPTY",
    badge = { lookup = "phoneBadges" },
    noDelete = true,
    list = { image = { lookup = "billingLogoImages", icon = "image" } },
    cards = {
        { icon = "image", title = "UI_ADMIN_BILLING_LOGO_ONE", fields = {
            { widget = "image", path = "url", lookup = "billingLogoImages" },
            { widget = "facts", path = "", rows = { { label = "UI_ADMIN_BILLING_LOGO_FROM", path = "label" } } },
            { widget = "action", path = "label", action = "billingLogoApprove", button = "UI_ADMIN_BILLING_LOGO_APPROVE", icon = "check" },
            { widget = "action", path = "url", action = "billingLogoReject", button = "UI_ADMIN_BILLING_LOGO_REJECT", icon = "xmark", tone = "danger" },
        } },
    },
})
-- built from billing.tlua by cfx-lua-ls
