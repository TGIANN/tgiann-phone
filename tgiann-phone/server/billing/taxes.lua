local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/billing/taxes'] = __tlua_m; ---City taxes: every active tax bills each phone owner once per period, multiplied by what he owns.
local GetCharacterNames = __tlua['tgiann-phone/server/phoneLib'].GetCharacterNames;

local BillingService = __tlua['tgiann-phone/server/billing/service'].BillingService;
local BillingStore = __tlua['tgiann-phone/server/billing/store'].BillingStore;

local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;

config.billing.city = config.billing.city or { label = "City Hall", officials = {}, taxes = {} }

local BillingTaxes = {} __tlua_m.BillingTaxes = BillingTaxes;

local DAY = 86400000
local LOOP_SECONDS = 600
local INSERT_CHUNK = 500
local running = false

function BillingTaxes.sender()
    local label = tostring(config.billing.city.label or ""):sub(1, 64)
    return { type = "city", id = "city", label = label ~= "" and label or "City Hall", manager = false, role = { create = true, cancelAny = true, viewAll = true, commission = 0 } }
end

---How many units of the tax the citizen owes.
function BillingTaxes.countFor(kind, citizenid)
    if kind == "vehicle" then return math.max(0, math.floor(tonumber(Editable.countVehicles(citizenid)) or 0)) end
    if kind == "house" then return math.max(0, math.floor(tonumber(Editable.countHouses(citizenid)) or 0)) end
    if kind == "business" then
        local count = 0
        for keyName in pairs(exports["tgiann-lib"]:GetPlayerControlPanelKeyNames(citizenid, false) or {}) do
            local panel = exports["tgiann-lib"]:GetControlPanelData(keyName)
            if panel and panel.isBought then count = count + 1 end
        end
        return count
    end
    if kind == "custom" then return 1 end
    return 0
end

local function receiverOf(citizenid)
    local name = GetCharacterNames({ citizenid })[citizenid]
    local number = MySQL.scalar.await("SELECT number FROM tgiann_phone_numbers WHERE holder_citizenid = ? LIMIT 1", { citizenid })
    return { citizenid = citizenid, name = (name and name ~= " ") and name:sub(1, 64) or citizenid, number = number }
end

---Creates one city invoice without checks.
local function charge(citizenid, label, price, quantity, dueDays, note)
    local sender = BillingTaxes.sender()
    return BillingService.insert({
        sender = sender,
        issuerCitizenid = "city",
        issuerName = sender.label,
        receiver = receiverOf(citizenid),
        items = { { label = label, price = price, quantity = quantity } },
        subtotal = price * quantity,
        vatRate = 0,
        commission = 0,
        note = note,
        pending = false,
        dueDays = dueDays,
    })
end

---Everyone with a phone: characters with a saved device or a SIM number in hand.
local function population()
    local rows = MySQL.query.await([[
        SELECT citizenid FROM tgiann_phone_citizen_devices
        UNION SELECT holder_citizenid FROM tgiann_phone_numbers WHERE holder_citizenid IS NOT NULL
    ]]) or {}
    local list = {}
    for i = 1, #rows do
        if rows[i].citizenid and rows[i].citizenid ~= "" then list[#list + 1] = rows[i].citizenid end
    end
    return list
end

---Starts the clock of new citizens without billing them.
local function startClocks(key, citizenids, time)
    for from = 1, #citizenids, INSERT_CHUNK do
        local values, params = {}, {}
        for i = from, math.min(from + INSERT_CHUNK - 1, #citizenids) do
            values[#values + 1] = "(?, ?, ?)"
            params[#params + 1], params[#params + 2], params[#params + 3] = key, citizenids[i], time
        end
        MySQL.insert.await(("INSERT IGNORE INTO tgiann_phone_billing_tax_runs (tax_key, citizenid, last_at) VALUES %s"):format(table.concat(values, ", ")), params)
    end
end

---@return number sent
local function runTax(key, tax, citizenids)
    local rows = MySQL.query.await("SELECT citizenid, last_at FROM tgiann_phone_billing_tax_runs WHERE tax_key = ?", { key }) or {}
    local runs = {}
    for i = 1, #rows do runs[rows[i].citizenid] = tonumber(rows[i].last_at) or 0 end
    local period = math.max(1, math.floor(tonumber(tax.periodDays) or 1)) * DAY
    local amount = math.floor(tonumber(tax.amount) or 0)
    local time = BillingStore.now()
    local fresh, sent = {}, 0
    for i = 1, #citizenids do
        local citizenid = citizenids[i]
        local lastAt = runs[citizenid]
        if not lastAt then
            fresh[#fresh + 1] = citizenid
        elseif time - lastAt >= period then
            local count = BillingTaxes.countFor(tax.kind, citizenid)
            if count > 0 and amount > 0 then
                charge(citizenid, tostring(tax.label):sub(1, 40), amount, count, math.max(0, math.floor(tonumber(tax.dueDays) or 0)), t("BILLING_TAX_NOTE", tax.label))
                sent = sent + 1
            end
            local nextAt = lastAt + period
            if time - nextAt >= period then nextAt = time end
            MySQL.update.await("UPDATE tgiann_phone_billing_tax_runs SET last_at = ? WHERE tax_key = ? AND citizenid = ?", { nextAt, key, citizenid })
            Wait(50)
        end
    end
    startClocks(key, fresh, time)
    return sent
end

---One pass over every active tax. Returns how many invoices were sent.
function BillingTaxes.run()
    if running or not PhoneApps.isEnabled("billing") then return 0 end
    local taxes = config.billing.city and config.billing.city.taxes or {}
    if next(taxes) == nil then return 0 end
    running = true
    local citizenids, sent = population(), 0
    for key, tax in pairs(taxes) do
        if type(tax) == "table" and tax.active then sent = sent + runTax(key, tax, citizenids) end
    end
    running = false
    return sent
end

---Ad-hoc city invoice for other scripts.
---@return BillingInvoice? invoice
---@return string? errorKey
function BillingTaxes.charge(citizenid, label, amount, dueDays)
    if type(citizenid) ~= "string" or citizenid == "" then return nil, "UI_BILLING_MSG_NO_TARGET" end
    local text = type(label) == "string" and label:gsub("^%s+", ""):gsub("%s+$", ""):sub(1, 40) or ""
    local price = math.floor(tonumber(amount) or 0)
    local due = math.floor(tonumber(dueDays) or 0)
    if text == "" or price < 1 or price > config.billing.maxAmount or due < 0 or due > 365 then return nil, "UI_BILLING_MSG_INVALID" end
    return charge(citizenid, text, price, 1, due, t("BILLING_TAX_NOTE", text))
end

MySQL.ready(function()
    CreateThread(function()
        while true do
            Wait(LOOP_SECONDS * 1000)
            if PhoneApps.isEnabled("billing") then BillingTaxes.run() end
        end
    end)
end)
-- built from taxes.tlua by cfx-lua-ls
