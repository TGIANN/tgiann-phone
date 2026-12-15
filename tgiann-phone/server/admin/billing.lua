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

---@return table<string, table> rows by that field
local function byKey(list, field)
    local map = {}
    for _, row in ipairs(list or {}) do
        if type(row[field]) == "string" and row[field] ~= "" then map[row[field]] = row end
    end
    return map
end

---config.billing from a settings record
---@param s table<string, any> the settings record
local function build(s)
    local limits, tax, c = s.limits, s.tax, s.collection
    local trustedCitizens = {}
    for citizenid, row in pairs(byKey(s.trusted, "citizenid")) do
        trustedCitizens[citizenid] = { noAccept = row.noAccept == true, vatRate = row.vatRate }
    end
    local jobs, jobLabels, jobAccept, jobVat, jobOverdue, jobCommissionMax = {}, {}, {}, {}, {}, {}
    for job, row in pairs(byKey(s.jobs, "job")) do
        jobs[job] = true
        if row.requireAccept then jobAccept[job] = true end
        if type(row.label) == "string" and row.label ~= "" then jobLabels[job] = row.label end
        jobVat[job], jobOverdue[job], jobCommissionMax[job] = row.vatRate, row.overdueMode, row.commissionMax
    end
    local ownables, ownableAccept, ownableVat, ownableOverdue = {}, {}, {}, {}
    for rule, row in pairs(byKey(s.ownables, "rule")) do
        ownables[rule] = true
        if row.requireAccept then ownableAccept[rule] = true end
        ownableVat[rule], ownableOverdue[rule] = row.vatRate, row.overdueMode
    end
    local resolvers = {}
    for job, row in pairs(byKey(s.resolvers, "job")) do resolvers[job] = { minGrade = row.minGrade } end
    local officials, cityTaxes = {}, {}
    for job, row in pairs(byKey(s.officials, "job")) do officials[job] = { minGrade = row.minGrade } end
    for id, row in pairs(byKey(s.cityTaxes, "id")) do
        cityTaxes[id] = { label = row.label, kind = row.kind, amount = row.amount, periodDays = row.periodDays, dueDays = row.dueDays, active = row.active == true }
    end
    return {
        maxAmount = limits.maxAmount,
        maxItems = limits.maxItems,
        maxQuantity = limits.maxQuantity,
        maxPhotos = limits.maxPhotos,
        nearbyDistance = limits.nearbyDistance + 0.0,
        createCooldown = limits.createCooldown,
        maxPriceItems = limits.maxPriceItems,
        frameworkPayment = s.frameworkPayment,
        brandApproval = s.brandApproval == true,
        refunds = { active = s.refunds.active == true, reasonMax = s.refunds.reasonMax },
        paperItem = { active = s.paperItem.active == true, itemName = s.paperItem.itemName, viewMinutes = s.paperItem.viewMinutes },
        pos = { active = s.pos.active == true, itemName = s.pos.itemName, range = s.pos.range + 0.0, timeout = s.pos.timeout },
        bridge = { esxBilling = s.esxBridge == true },
        personal = { active = s.personal.active ~= false, requireAccept = s.personal.requireAccept ~= false },
        trustedCitizens = trustedCitizens,
        jobBosses = s.jobBosses == true,
        jobs = jobs,
        jobLabels = jobLabels,
        jobAccept = jobAccept,
        jobVat = jobVat,
        jobOverdue = jobOverdue,
        jobCommissionMax = jobCommissionMax,
        ownables = ownables,
        ownableAccept = ownableAccept,
        ownableVat = ownableVat,
        ownableOverdue = ownableOverdue,
        tax = {
            vatActive = tax.vatActive == true,
            vatRate = tax.vatRate,
            vatPersonal = tax.vatPersonal == true,
            treasuryJob = tax.treasuryActive == true and tax.treasuryJob or nil,
        },
        collection = {
            defaultDueDays = c.defaultDueDays,
            maxDueDays = c.maxDueDays,
            overdueMode = c.overdueMode,
            penaltyMultiplier = c.penaltyMultiplier,
            installmentsMax = c.installmentsMax,
            installmentMinDays = c.installmentMinDays,
            signatures = c.signatures == true,
            sweepSeconds = 60,
        },
        disputes = { active = s.disputes.active == true, reasonMax = s.disputes.reasonMax, resolvers = resolvers },
        city = { label = s.cityLabel, officials = officials, taxes = cityTaxes },
    }
end

config.billing = build(PhoneAdmin.files.billing.defaults)

AdminPanel.OnApply("billing", function(_, record)
    if not record then return end
    config.billing = build(record)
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
