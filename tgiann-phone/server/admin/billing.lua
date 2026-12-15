local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/admin/billing'] = __tlua_m; ---Billing settings of the phone admin panel (data/billing.json) turned into config.billing, which the billing code reads
---at every use. Built from the shipped defaults at load, so code running before the data file is read sees real values.
local OwnableBusinesses, PhoneLib = __tlua['tgiann-phone/server/phoneLib'].OwnableBusinesses, __tlua['tgiann-phone/server/phoneLib'].PhoneLib;

local FormatMoney = __tlua['tgiann-phone/shared/main'].FormatMoney;

;
local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

;
;
;
;

---@type PhoneBillingConfig
---@diagnostic disable-next-line: missing-fields
config.billing = {}

---@return table<string, table> rows by that field
local function byKey(list, field)
    local map = {}
    for _, row in ipairs(list or {}) do
        if type(row[field]) == "string" and row[field] ~= "" then map[row[field]] = row end
    end
    return map
end

---@param s table<string, any> the settings record
local function build(s)
    local b = config.billing
    local limits = s.limits
    b.maxAmount, b.maxItems, b.maxQuantity, b.maxPhotos = limits.maxAmount, limits.maxItems, limits.maxQuantity, limits.maxPhotos
    b.nearbyDistance, b.createCooldown, b.maxPriceItems = limits.nearbyDistance + 0.0, limits.createCooldown, limits.maxPriceItems
    b.frameworkPayment = s.frameworkPayment
    b.brandApproval = s.brandApproval == true
    b.refunds = { active = s.refunds.active == true, reasonMax = s.refunds.reasonMax }
    b.paperItem = { active = s.paperItem.active == true, itemName = s.paperItem.itemName, viewMinutes = s.paperItem.viewMinutes }
    b.pos = { active = s.pos.active == true, itemName = s.pos.itemName, range = s.pos.range + 0.0, timeout = s.pos.timeout }
    b.bridge = { esxBilling = s.esxBridge == true }

    b.personal = { active = s.personal.active ~= false, requireAccept = s.personal.requireAccept ~= false }
    b.trustedCitizens = {}
    for citizenid, row in pairs(byKey(s.trusted, "citizenid")) do
        b.trustedCitizens[citizenid] = { noAccept = row.noAccept == true, vatRate = row.vatRate }
    end
    b.jobBosses = s.jobBosses == true
    b.jobs, b.jobLabels, b.jobAccept, b.jobVat, b.jobOverdue, b.jobCommissionMax = {}, {}, {}, {}, {}, {}
    for job, row in pairs(byKey(s.jobs, "job")) do
        b.jobs[job] = true
        if row.requireAccept then b.jobAccept[job] = true end
        if type(row.label) == "string" and row.label ~= "" then b.jobLabels[job] = row.label end
        b.jobVat[job], b.jobOverdue[job], b.jobCommissionMax[job] = row.vatRate, row.overdueMode, row.commissionMax
    end
    b.ownables, b.ownableAccept, b.ownableVat, b.ownableOverdue = {}, {}, {}, {}
    for rule, row in pairs(byKey(s.ownables, "rule")) do
        b.ownables[rule] = true
        if row.requireAccept then b.ownableAccept[rule] = true end
        b.ownableVat[rule], b.ownableOverdue[rule] = row.vatRate, row.overdueMode
    end
    local tax = s.tax
    b.tax = {
        vatActive = tax.vatActive == true,
        vatRate = tax.vatRate,
        vatPersonal = tax.vatPersonal == true,
        treasuryJob = tax.treasuryActive == true and tax.treasuryJob or nil,
    }
    local c = s.collection
    b.collection = {
        defaultDueDays = c.defaultDueDays,
        maxDueDays = c.maxDueDays,
        overdueMode = c.overdueMode,
        penaltyMultiplier = c.penaltyMultiplier,
        installmentsMax = c.installmentsMax,
        installmentMinDays = c.installmentMinDays,
        signatures = c.signatures == true,
        sweepSeconds = 60,
    }
    b.disputes = { active = s.disputes.active == true, reasonMax = s.disputes.reasonMax, resolvers = {} }
    for job, row in pairs(byKey(s.resolvers, "job")) do b.disputes.resolvers[job] = { minGrade = row.minGrade } end
    b.city = { label = s.cityLabel, officials = {}, taxes = {} }
    for job, row in pairs(byKey(s.officials, "job")) do b.city.officials[job] = { minGrade = row.minGrade } end
    for id, row in pairs(byKey(s.cityTaxes, "id")) do
        b.city.taxes[id] = { label = row.label, kind = row.kind, amount = row.amount, periodDays = row.periodDays, dueDays = row.dueDays, active = row.active == true }
    end
end

build(PhoneAdmin.files.billing.defaults)

AdminPanel.OnApply("billing", function(_, record)
    if not record then return end
    build(record)
    -- the item names can change: the useable items follow (server/billing/items.lua, pos.lua)
    if __tlua['tgiann-phone/server/billing/items'].BillingItems and __tlua['tgiann-phone/server/billing/items'].BillingItems.bind then __tlua['tgiann-phone/server/billing/items'].BillingItems.bind() end
    if __tlua['tgiann-phone/server/billing/pos'].BillingPos and __tlua['tgiann-phone/server/billing/pos'].BillingPos.bind then __tlua['tgiann-phone/server/billing/pos'].BillingPos.bind() end
end)

-- The treasury and what left the economy, shown in the Treasury card
local function moneyText(money)
    return FormatMoney and FormatMoney(money) or tostring(money)
end

---@return table<string, table> notice lines of the Treasury card
local function treasuryNotices()
    local totals = __tlua['tgiann-phone/server/billing/store'].BillingStore.ledgerTotals()
    return {
        balance = { text = "UI_ADMIN_BILLING_TREASURY_BALANCE", args = { moneyText(__tlua['tgiann-phone/server/billing/store'].BillingStore.treasuryBalance()) }, tone = "info" },
        vat = { text = "UI_ADMIN_BILLING_TREASURY_VAT_LINE", args = { moneyText(totals.vat) }, tone = "info" },
        tax = { text = "UI_ADMIN_BILLING_TREASURY_TAX_LINE", args = { moneyText(totals.tax) }, tone = "info" },
        commission = { text = "UI_ADMIN_BILLING_TREASURY_COMMISSION_LINE", args = { moneyText(totals.commission) }, tone = "info" },
    }
end

AdminPanel.Lookup("billingTreasury", treasuryNotices)

-- Player owned businesses for the business rule picker (a typed rule such as "@tgiann-food-jobs" works too)
AdminPanel.Lookup("billingOwnables", function()
    local list = {}
    -- one business by its key, or every business of a resource ("@resource")
    for _, business in ipairs(OwnableBusinesses() or {}) do
        list[business.keyName] = ("%s (%s)"):format(business.label, business.keyName)
        if business.resource then list["@" .. business.resource] = "@" .. business.resource end
    end
    return list
end)

-- Logo requests: one record per business waiting, key "<sender type>:<sender id>"
local function logoRecords()
    local records = {}
    for _, row in ipairs(__tlua['tgiann-phone/server/billing/business'].BillingBusiness.pendingLogos()) do
        records[("%s:%s"):format(row.type, row.id)] = { label = row.label, url = row.url }
    end
    return records
end

local function logoLookups(records)
    local count, images = 0, {}
    for key, record in pairs(records) do
        count = count + 1
        images[key] = record.url
    end
    return count, images
end

AdminPanel.Lookup("billingLogoImages", function()
    local _, images = logoLookups(AdminPanel.All("billingLogos"))
    return images
end)

-- Waiting work counts on the sidebar buttons (tab id -> count); other tabs add theirs in PhoneAdminBadges
---@type table<string, fun(): number>
local PhoneAdminBadges = {
    billingLogos = function()
        local count = logoLookups(AdminPanel.All("billingLogos"))
        return count
    end,
}

-- waiting logo requests also go into the notice admins get after loading in (tgiann-phone-lib), again when the lib restarts
local function registerPending()
    PhoneLib:RegisterAdminPending("billingLogos", t("UI_ADMIN_BILLING_LOGOS"), PhoneAdminBadges.billingLogos)
end
AdminPanel.OnReady(registerPending)
AddEventHandler("onResourceStart", function(resource)
    if resource == "tgiann-phone-lib" and AdminPanel.ready then registerPending() end
end)

AdminPanel.Lookup("phoneBadges", function()
    local counts = {}
    for tab, count in pairs(PhoneAdminBadges) do counts[tab] = count() end
    return counts
end)

---A logo request came in or was answered: open panels see the list and the count change.
local function BillingAdminLogosChanged()
    if not AdminPanel.ready then return end
    local now, old = logoRecords(), AdminPanel.All("billingLogos")
    for key in pairs(old) do
        if not now[key] then
            AdminPanel.Commit({ file = "billingLogos", action = "delete", key = key })
            AdminPanel.SetLookup("billingLogoImages", key, nil)
        end
    end
    for key, record in pairs(now) do
        if not old[key] or old[key].url ~= record.url then
            AdminPanel.Commit({ file = "billingLogos", action = "create", key = key, value = record })
            AdminPanel.SetLookup("billingLogoImages", key, record.url)
        end
    end
    AdminPanel.SetLookup("phoneBadges", "billingLogos", PhoneAdminBadges.billingLogos())
end __tlua_m.BillingAdminLogosChanged = BillingAdminLogosChanged;

AdminPanel.OnReady(function()
    AdminPanel.Load("billingLogos", logoRecords())
end)

-- the panel only answers logo requests, it never edits them
AdminPanel.Rule("billingLogos", function()
    return false, "ADMIN_ERR_INVALID", "logo requests are answered with the approve / reject buttons"
end)

---@return table result
local function reviewLogo(src, key, approve)
    if not AdminPanel.IsAdmin(src) then return { ok = false, errKey = "ADMIN_ERR_NO_PERM" } end
    if type(key) ~= "string" then return { ok = false, errKey = "ADMIN_ERR_INVALID" } end
    local senderType, senderId = key:match("^(%a+):(.+)$")
    if not senderType or not __tlua['tgiann-phone/server/billing/business'].BillingBusiness.reviewLogo(senderType, senderId, approve) then return { ok = false, errKey = "UI_ADMIN_BILLING_LOGO_GONE" } end
    BillingAdminLogosChanged()
    return { ok = true, msgKey = approve and "UI_ADMIN_BILLING_LOGO_APPROVED" or "UI_ADMIN_BILLING_LOGO_REJECTED" }
end

lib.callback.register("tgiann-phone:admin:billingLogo", function(source, key, approve)
    return reviewLogo(source, key, approve == true)
end)

lib.callback.register("tgiann-phone:admin:billingRunTaxes", function(source)
    if not AdminPanel.IsAdmin(source) then return { ok = false, errKey = "ADMIN_ERR_NO_PERM" } end
    local sent = __tlua['tgiann-phone/server/billing/taxes'].BillingTaxes.run()
    -- the Treasury card of open panels shows the new totals
    for key, notice in pairs(treasuryNotices()) do AdminPanel.SetLookup("billingTreasury", key, notice) end
    return { ok = true, msgKey = "UI_ADMIN_BILLING_TAX_RUN_DONE", msgArgs = { sent } }
end)
-- built from billing.tlua by cfx-lua-ls
