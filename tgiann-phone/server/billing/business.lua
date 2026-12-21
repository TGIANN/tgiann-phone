---Business side of billing for jobs and ownable businesses: brand, price list, employee roles, VAT and stats.

BillingBusiness = {}

local MAX_ROLES = 100
---@type table<string, number>
local PERIODS = { day = 86400, week = 604800, month = 2592000, all = 0 }

---@type table<string, BillingBusinessSettings>
local settingsCache = {}
---@type table<string, BillingPriceItem[]>
local priceCache = {}

---@param senderType string
---@param senderId string
---@return string
local function cacheKey(senderType, senderId)
    return senderType .. ":" .. senderId
end

---@param senderType string
---@param senderId string
---@return BillingBusinessSettings
function BillingBusiness.settings(senderType, senderId)
    if senderType == "city" then return { logoRejected = false, listOnly = false, customPrices = false, commission = 0, roles = {} } end
    local key = cacheKey(senderType, senderId)
    if settingsCache[key] then return settingsCache[key] end
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_billing_business WHERE sender_type = ? AND sender_id = ?", { senderType, senderId })
    local roles = row and row.roles and json.decode(row.roles)
    local settings = {
        color = row and row.color or nil,
        logo = row and row.logo or nil,
        logoPending = row and row.logo_pending or nil,
        logoRejected = row ~= nil and row.logo_rejected == 1,
        listOnly = row ~= nil and row.list_only == 1,
        customPrices = row ~= nil and row.custom_prices == 1,
        commission = row and tonumber(row.commission) or nil,
        roles = type(roles) == "table" and roles or {},
    }
    settingsCache[key] = settings
    return settings
end

---@param senderType string
---@param senderId string
---@param settings BillingBusinessSettings
local function persist(senderType, senderId, settings)
    MySQL.query.await([[
        INSERT INTO tgiann_phone_billing_business (sender_type, sender_id, color, logo, logo_pending, logo_rejected, list_only, custom_prices, commission, roles, updated_at)
        VALUES (?, ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE color = VALUES(color), logo = VALUES(logo), logo_pending = VALUES(logo_pending), logo_rejected = VALUES(logo_rejected),
            list_only = VALUES(list_only), custom_prices = VALUES(custom_prices), commission = VALUES(commission), roles = VALUES(roles), updated_at = VALUES(updated_at)
    ]], {
        senderType, senderId, settings.color or "", settings.logo or "", settings.logoPending or "",
        settings.logoRejected and 1 or 0, settings.listOnly and 1 or 0, settings.customPrices and 1 or 0,
        settings.commission or 0, json.encode(settings.roles), BillingStore.now(),
    })
end

---tgiann-food-jobs location key of a sender: the job name itself, or the "food_job_<key>" business.
---@param senderType string
---@param senderId string
---@return string?
local function menuKey(senderType, senderId)
    if senderType == "ownable" then return senderId:match("^food_job_(.+)$") end
    if senderType == "job" then return senderId end
    return nil
end

---Full tgiann-food-jobs menu of a sender (switched off items too), nil when it is not a food business.
---@param senderType string
---@param senderId string
---@return BillingMenuItem[]?
local function foodMenu(senderType, senderId)
    local key = menuKey(senderType, senderId)
    if not key or not IsResourceStarted("tgiann-food-jobs") then return nil end
    local menu = exports["tgiann-food-jobs"]:GetMenuPrices(key, true)
    if type(menu) ~= "table" or #menu == 0 then return nil end
    return menu
end

---The business price list. A tgiann-food-jobs business always bills its active menu items at the menu prices.
---Returns `prices`, `fromMenu`.
---@param senderType string
---@param senderId string
---@return BillingPriceItem[], boolean
function BillingBusiness.prices(senderType, senderId)
    local menu = foodMenu(senderType, senderId)
    if menu then
        local list = {}
        for i = 1, #menu do
            local entry = menu[i]
            if entry.active then
                list[#list + 1] = {
                    label = tostring(entry.label or entry.name):sub(1, 40),
                    price = math.floor(tonumber(entry.price) or 0),
                    name = entry.name,
                    image = entry.name and GetItemImage(entry.name) or nil,
                }
            end
        end
        return list, true
    end
    local key = cacheKey(senderType, senderId)
    if not priceCache[key] then
        priceCache[key] = MySQL.query.await("SELECT label, price FROM tgiann_phone_billing_prices WHERE sender_type = ? AND sender_id = ? ORDER BY sort, id", { senderType, senderId }) or {}
    end
    return priceCache[key], false
end

---@param items BillingItemInput[]
---@param prices BillingPriceItem[]
---@return boolean
function BillingBusiness.itemsFromList(items, prices)
    for i = 1, #items do
        local found = false
        for j = 1, #prices do
            if prices[j].label == items[i].label and prices[j].price == items[i].price then
                found = true
                break
            end
        end
        if not found then return false end
    end
    return true
end

---@param rules table<string, number>
---@param keyName string
---@return number?
local function ownableRuleValue(rules, keyName)
    if rules[keyName] then return rules[keyName] end
    local panel = exports["tgiann-lib"]:GetControlPanelData(keyName)
    for rule, value in pairs(rules) do
        if OwnableRuleMatches(rule, keyName, panel and panel.ownerResource) then return value end
    end
    return nil
end

---VAT percent added on top of invoices sent in this name.
---@param sender BillingSender
---@return number
function BillingBusiness.vatRate(sender)
    if sender.type == "city" then return 0 end
    local tax = config.billing.tax
    if not tax.vatActive then return 0 end
    if sender.type == "player" then
        local trusted = config.billing.trustedCitizens[sender.id]
        if trusted and trusted.vatRate then return trusted.vatRate end
        return tax.vatPersonal and tax.vatRate or 0
    end
    if sender.type == "job" then return config.billing.jobVat[sender.id] or tax.vatRate end
    if sender.type == "ownable" then return ownableRuleValue(config.billing.ownableVat, sender.id) or tax.vatRate end
    return 0
end

---Highest commission percent the business may pay: the admin cap of a job, 100 otherwise.
---@param sender? { type: string, id: string }
---@return number
local function commissionMax(sender)
    local cap = sender and sender.type == "job" and config.billing.jobCommissionMax[sender.id]
    return cap or 100
end

---@param percent number
---@param sender? { type: string, id: string }
---@return number
local function clampCommission(percent, sender)
    return math.floor(math.max(0, math.min(tonumber(percent) or 0, commissionMax(sender))) + 0.5)
end

---tgiann-food-jobs job of a business that shares its commission with the food-jobs worker cut.
---@param sender { type: string, id: string }
---@return string?
local function sharedCommissionJob(sender)
    if sender.type ~= "ownable" then return nil end
    local job = sender.id:match("^food_job_(.+)$")
    if not job or not IsResourceStarted("tgiann-food-jobs") then return nil end
    local panel = exports["tgiann-lib"]:GetControlPanelData(sender.id)
    if not panel or panel.ownerResource ~= "tgiann-food-jobs" then return nil end
    return job
end

---Business-wide commission percent paid to the issuing staff member.
---Returns `rate`, `shared` (the value is the tgiann-food-jobs worker cut).
---@param sender { type: string, id: string }
---@return number, boolean
function BillingBusiness.commissionRate(sender)
    if sender.type == "city" then return 0, false end
    local job = sharedCommissionJob(sender)
    if job then return clampCommission(exports["tgiann-food-jobs"]:GetWorkerCut(job), sender), true end
    return clampCommission(BillingBusiness.settings(sender.type, sender.id).commission, sender), false
end

---@param entry BillingRoleEntry
---@param sender BillingSender
---@return number
local function memberCommission(entry, sender)
    if entry.customCommission == true and entry.commission then return clampCommission(entry.commission, sender) end
    return (BillingBusiness.commissionRate(sender))
end

---Permissions of the player inside a business. Bosses and owners can do everything.
---Job grades without a saved role may bill; business employees need the owner's approval first.
---`grade`: job grade.
---@param sender BillingSender
---@param session PhoneSession
---@param grade? number
---@return BillingRole
function BillingBusiness.role(sender, session, grade)
    local roles = BillingBusiness.settings(sender.type, sender.id).roles
    if sender.type == "job" then
        local entry = roles[tostring(grade or 0)] or {}
        local commission = memberCommission(entry, sender)
        if sender.manager then return { create = true, cancelAny = true, viewAll = true, commission = commission } end
        return { create = entry.create ~= false, cancelAny = entry.cancelAny == true, viewAll = entry.viewAll == true, commission = commission }
    end
    if sender.manager then return { create = true, cancelAny = true, viewAll = true, commission = 0 } end
    local entry = roles[session.citizenid] or {}
    return { create = entry.create == true, cancelAny = entry.cancelAny == true, viewAll = entry.viewAll == true, commission = memberCommission(entry, sender) }
end

---Brand printed on new invoices: the color and the approved logo.
---Returns `color`, `logo`.
---@param sender BillingSender
---@return string?, string?
function BillingBusiness.brand(sender)
    if sender.type == "player" or sender.type == "city" then return nil, nil end
    local settings = BillingBusiness.settings(sender.type, sender.id)
    return settings.color, settings.logo
end

---Job grades or business employees the boss sets permissions for.
---@param sender BillingSender
---@return { key: string, label: string }[]
function BillingBusiness.members(sender)
    local list = {}
    if sender.type == "job" then
        local grades = Editable.getJobGrades(sender.id)
        for i = 1, #grades do list[i] = { key = tostring(grades[i].grade), label = grades[i].label } end
    elseif sender.type == "ownable" then
        local panel = exports["tgiann-lib"]:GetControlPanelData(sender.id)
        local employees = panel and panel.employeeList or {}
        for i = 1, #employees do list[i] = { key = employees[i].citizenId, label = employees[i].name or employees[i].citizenId } end
    end
    return list
end

---@param value any
---@return boolean
local function isOptionalBool(value)
    return value == nil or type(value) == "boolean"
end

---Whole percent 0..100, nil when the value is not a valid percent.
---@param value any
---@return number?
local function roundPercent(value)
    local percent = tonumber(value)
    if not percent or percent ~= percent or percent < 0 or percent > 100 then return nil end
    return math.floor(percent + 0.5)
end

---@type table<BillingBusinessSection, fun(senderType: string, senderId: string, value: any):boolean, string?, number?>
local savers = {}

---Food businesses: one menu item's price (inside its min / max) or visibility, written to tgiann-food-jobs.
---Returns `ok`, `errorKey`, `limit`.
---@param senderType string
---@param senderId string
---@param value any
---@return boolean, string?, number?
function savers.menu(senderType, senderId, value)
    local key = menuKey(senderType, senderId)
    if not key or not foodMenu(senderType, senderId) or type(value) ~= "table" or type(value.name) ~= "string" then return false, "UI_BILLING_MSG_INVALID" end
    if value.price ~= nil then
        local ok, err, limit = exports["tgiann-food-jobs"]:SetMenuPrice(key, value.name, value.price)
        if not ok then
            local errorKey = err == "PRICE_TOO_HIGH" and "UI_BILLING_MSG_PRICE_TOO_HIGH" or err == "PRICE_TOO_LOW" and "UI_BILLING_MSG_PRICE_TOO_LOW" or "UI_BILLING_MSG_INVALID"
            return false, errorKey, limit
        end
    end
    if value.active ~= nil and not exports["tgiann-food-jobs"]:SetMenuItemActive(key, value.name, value.active == true) then return false, "UI_BILLING_MSG_INVALID" end
    return true
end

---Returns `ok`, `errorKey`.
---@param senderType string
---@param senderId string
---@param value any
---@return boolean, string?
function savers.prices(senderType, senderId, value)
    if foodMenu(senderType, senderId) then return false, "UI_BILLING_MSG_INVALID" end
    if type(value) ~= "table" or #value > config.billing.maxPriceItems then return false, "UI_BILLING_MSG_INVALID" end
    ---@type any[]
    local rows = value
    local list = {}
    for i = 1, #rows do
        local item = rows[i]
        local label = type(item) == "table" and CleanText(tostring(item.label or ""), 40) or ""
        local price = type(item) == "table" and math.floor(tonumber(item.price) or 0) or 0
        if label == "" or price < 1 or price > config.billing.maxAmount then return false, "UI_BILLING_MSG_INVALID" end
        list[i] = { label = label, price = price }
    end
    MySQL.query.await("DELETE FROM tgiann_phone_billing_prices WHERE sender_type = ? AND sender_id = ?", { senderType, senderId })
    if #list > 0 then
        ---@type table<integer, string>
        local values, params = {}, {}
        for i = 1, #list do
            values[i] = "(?, ?, ?, ?, ?)"
            local n = (i - 1) * 5
            params[n + 1], params[n + 2], params[n + 3], params[n + 4], params[n + 5] = senderType, senderId, list[i].label, list[i].price, i
        end
        MySQL.insert.await("INSERT INTO tgiann_phone_billing_prices (sender_type, sender_id, label, price, sort) VALUES " .. table.concat(values, ", "), params)
    end
    priceCache[cacheKey(senderType, senderId)] = list
    local settings = BillingBusiness.settings(senderType, senderId)
    settings.customPrices = true
    persist(senderType, senderId, settings)
    return true
end

---Returns `ok`, `errorKey`.
---@param senderType string
---@param senderId string
---@param value any
---@return boolean, string?
function savers.listOnly(senderType, senderId, value)
    if type(value) ~= "boolean" then return false, "UI_BILLING_MSG_INVALID" end
    local settings = BillingBusiness.settings(senderType, senderId)
    settings.listOnly = value
    persist(senderType, senderId, settings)
    return true
end

---Returns `ok`, `errorKey`.
---@param senderType string
---@param senderId string
---@param value any
---@return boolean, string?
function savers.roles(senderType, senderId, value)
    if type(value) ~= "table" then return false, "UI_BILLING_MSG_INVALID" end
    ---@type table<any, any>
    local entries = value
    ---@type table<string, BillingRoleEntry>
    local roles, count = {}, 0
    for key, entry in pairs(entries) do
        count = count + 1
        if count > MAX_ROLES or type(key) ~= "string" or #key == 0 or #key > 64 or type(entry) ~= "table" then return false, "UI_BILLING_MSG_INVALID" end
        if not isOptionalBool(entry.create) or not isOptionalBool(entry.cancelAny) or not isOptionalBool(entry.viewAll) or not isOptionalBool(entry.customCommission) then return false, "UI_BILLING_MSG_INVALID" end
        local custom = entry.customCommission == true
        local commission = nil
        if custom then
            commission = roundPercent(entry.commission)
            if not commission then return false, "UI_BILLING_MSG_INVALID" end
            commission = clampCommission(commission, { type = senderType, id = senderId })
        end
        roles[key] = { create = entry.create, cancelAny = entry.cancelAny, viewAll = entry.viewAll, customCommission = custom or nil, commission = commission }
    end
    local settings = BillingBusiness.settings(senderType, senderId)
    settings.roles = roles
    persist(senderType, senderId, settings)
    return true
end

---Business-wide commission. Food businesses write it to the tgiann-food-jobs worker cut instead.
---Returns `ok`, `errorKey`.
---@param senderType string
---@param senderId string
---@param value any
---@return boolean, string?
function savers.commission(senderType, senderId, value)
    local percent = roundPercent(value)
    if not percent then return false, "UI_BILLING_MSG_INVALID" end
    local sender = { type = senderType, id = senderId }
    percent = clampCommission(percent, sender)
    local job = sharedCommissionJob(sender)
    if job then
        if type(exports["tgiann-food-jobs"]:SetWorkerCut(job, math.floor(percent + 0.5))) ~= "number" then return false, "UI_BILLING_MSG_INVALID" end
        return true
    end
    local settings = BillingBusiness.settings(senderType, senderId)
    settings.commission = percent
    persist(senderType, senderId, settings)
    return true
end

---Returns `ok`, `errorKey`.
---@param senderType string
---@param senderId string
---@param value any
---@return boolean, string?
function savers.brand(senderType, senderId, value)
    if type(value) ~= "table" then return false, "UI_BILLING_MSG_INVALID" end
    ---@type table<string, any>
    local brand = value
    local color = brand.color
    if color ~= nil and color ~= "" and (type(color) ~= "string" or not color:match("^#%x%x%x%x%x%x$")) then return false, "UI_BILLING_MSG_INVALID" end
    local settings = BillingBusiness.settings(senderType, senderId)
    settings.color = color ~= "" and color or nil
    local logo = brand.logo
    if logo == "" then
        settings.logo, settings.logoPending, settings.logoRejected = nil, nil, false
    elseif logo ~= nil and logo ~= settings.logo and logo ~= settings.logoPending then
        local url = IsImageUrlAllowed(logo)
        if not url or url == "" then return false, "UI_BILLING_MSG_LOGO_BLOCKED" end
        settings.logoRejected = false
        if config.billing.brandApproval then
            settings.logoPending = url
        else
            settings.logo, settings.logoPending = url, nil
        end
    end
    persist(senderType, senderId, settings)
    -- open admin panels see the logo request list and its count change
    BillingAdminLogosChanged()
    return true
end

---Returns `ok`, `errorKey`, `limit` (broken min / max of a food menu price).
---@param senderType string
---@param senderId string
---@param section BillingBusinessSection
---@param value any
---@return boolean, string?, number?
function BillingBusiness.save(senderType, senderId, section, value)
    local saver = savers[section]
    if not saver then return false, "UI_BILLING_MSG_INVALID" end
    return saver(senderType, senderId, value)
end

---Everything the Business tab shows for one business the player manages.
---@param sender BillingSender
---@return BillingBusinessOverview
function BillingBusiness.overview(sender)
    local settings = BillingBusiness.settings(sender.type, sender.id)
    local prices, fromMenu = BillingBusiness.prices(sender.type, sender.id)
    local commission, commissionShared = BillingBusiness.commissionRate(sender)
    return {
        type = sender.type,
        id = sender.id,
        label = sender.label,
        color = settings.color,
        logo = settings.logo,
        logoPending = settings.logoPending,
        logoRejected = settings.logoRejected,
        listOnly = settings.listOnly,
        prices = prices,
        fromMenu = fromMenu,
        menu = fromMenu and foodMenu(sender.type, sender.id) or nil,
        roles = settings.roles,
        members = BillingBusiness.members(sender),
        vatRate = BillingBusiness.vatRate(sender),
        commission = commission,
        commissionShared = commissionShared,
        commissionMax = commissionMax(sender),
        brandApproval = config.billing.brandApproval,
    }
end

---@param sender BillingSender
---@param period string
---@return table
function BillingBusiness.stats(sender, period)
    local since = PERIODS[period] or PERIODS.week
    local from = since > 0 and (os.time() - since) * 1000 or 0
    local params = { sender.type, sender.id, from }
    local totals = MySQL.single.await([[
        SELECT
            COUNT(*) AS issued,
            COALESCE(SUM(status = 'paid'), 0) AS paidCount,
            COALESCE(SUM(CASE WHEN status IN ('paid', 'refunded') THEN GREATEST(total - vat - refunded_amount, 0) ELSE 0 END), 0) AS revenue,
            COALESCE(SUM(CASE WHEN status = 'paid' THEN vat ELSE 0 END), 0) AS vat,
            COALESCE(SUM(CASE WHEN status = 'paid' THEN commission ELSE 0 END), 0) AS commission,
            COALESCE(SUM(status IN ('pending', 'unpaid', 'disputed')), 0) AS openCount,
            COALESCE(SUM(CASE WHEN status IN ('pending', 'unpaid', 'disputed') THEN total ELSE 0 END), 0) AS openTotal
        FROM tgiann_phone_invoices WHERE sender_type = ? AND sender_id = ? AND created_at >= ?
    ]], params) or {}
    local staff = MySQL.query.await([[
        SELECT issuer_citizenid AS citizenid, MAX(issuer_name) AS name, COUNT(*) AS issued,
            COALESCE(SUM(CASE WHEN status IN ('paid', 'refunded') THEN GREATEST(total - vat - refunded_amount, 0) ELSE 0 END), 0) AS revenue,
            COALESCE(SUM(CASE WHEN status = 'paid' THEN commission ELSE 0 END), 0) AS commission
        FROM tgiann_phone_invoices WHERE sender_type = ? AND sender_id = ? AND created_at >= ?
        GROUP BY issuer_citizenid ORDER BY revenue DESC LIMIT 10
    ]], params) or {}
    ---@type table<string, any>
    local out = {}
    for key, value in pairs(totals) do out[key] = tonumber(value) or 0 end
    for i = 1, #staff do
        staff[i].issued = tonumber(staff[i].issued) or 0
        staff[i].revenue = tonumber(staff[i].revenue) or 0
        staff[i].commission = tonumber(staff[i].commission) or 0
    end
    out.staff = staff
    return out
end

---@param senderType string
---@param senderId string
---@return string
local function senderLabel(senderType, senderId)
    if senderType == "job" then
        if config.billing.jobLabels[senderId] then return config.billing.jobLabels[senderId] end
        for _, job in ipairs(GetJobList()) do
            if job.name == senderId then return job.label end
        end
        return senderId
    end
    local panel = exports["tgiann-lib"]:GetControlPanelData(senderId)
    local name = panel and panel.tgiannShopData and panel.tgiannShopData.name
    if type(name) == "table" then name = name[config.lang] or name.en or select(2, next(name)) end
    return type(name) == "string" and name or senderId
end

---Logos waiting for an admin (config.billing.brandApproval).
---@return { type: string, id: string, label: string, url: string }[]
function BillingBusiness.pendingLogos()
    local rows = MySQL.query.await("SELECT sender_type, sender_id, logo_pending FROM tgiann_phone_billing_business WHERE logo_pending IS NOT NULL ORDER BY updated_at") or {}
    local list = {}
    for i = 1, #rows do
        list[i] = { type = rows[i].sender_type, id = rows[i].sender_id, label = senderLabel(rows[i].sender_type, rows[i].sender_id), url = rows[i].logo_pending }
    end
    return list
end

---@param senderType string
---@param senderId string
---@param approve boolean
---@return boolean
function BillingBusiness.reviewLogo(senderType, senderId, approve)
    local settings = BillingBusiness.settings(senderType, senderId)
    if not settings.logoPending then return false end
    if approve then settings.logo = settings.logoPending end
    settings.logoPending, settings.logoRejected = nil, not approve
    persist(senderType, senderId, settings)
    BillingService.pushBusinessSenders(senderType, senderId)
    BillingHooks.pushBusiness(senderType, senderId, approve and "BILLING_NOTIF_LOGO_APPROVED" or "BILLING_NOTIF_LOGO_REJECTED")
    return true
end
