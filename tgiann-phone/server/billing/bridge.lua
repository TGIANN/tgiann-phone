-- the panel switch (Billing > Invoices) is read when an esx_billing event arrives, so turning it on or off needs no restart

if GetResourceState("esx_billing") ~= "missing" then
    print("[tgiann-phone] esx_billing is installed, the billing bridge stays off")
    return
end

---invoice ids created through the bridge.
---@type table<number, boolean>
local bridged = {}

---@param citizenid string
---@return number?
local function sourceOf(citizenid)
    local players = GetPlayers()
    for i = 1, #players do
        local src = tonumber(players[i]) --@as number
        local xPlayer = tgiLib.getPlayer(src)
        if xPlayer and tostring(xPlayer:getCid()) == citizenid then return src end
    end
    return nil
end

---Returns `job` (society job name, nil for a personal bill).
---@param sharedAccountName any
---@return string?
local function societyJob(sharedAccountName)
    if type(sharedAccountName) ~= "string" or not sharedAccountName:find("^society_") then return nil end
    local job = sharedAccountName:gsub("^society_", "")
    return job
end

---@param sender BillingSender
---@param issuer number|string
---@param target { kind: "source"|"citizenid", value: string|number }
---@param label any
---@param amount any
---@param vat boolean
---@return BillingInvoice?
local function create(sender, issuer, target, label, amount, vat)
    local price = math.floor(tonumber(amount) or 0)
    if price < 1 then return nil end
    local invoice = BillingApi.createInvoice({
        sender = sender,
        issuer = issuer,
        target = target,
        items = { { label = tostring(label or "-"), price = price, quantity = 1 } },
        vat = vat,
    })
    if invoice then bridged[invoice.id] = true end
    return invoice
end

---@param src number
---@param sharedAccountName any
---@return BillingSender?
local function senderOfPlayer(src, sharedAccountName)
    local xPlayer = tgiLib.getPlayer(src)
    if not xPlayer then return nil end
    local job = societyJob(sharedAccountName)
    if not job then
        return { type = "player", id = tostring(xPlayer:getCid()), label = xPlayer:getCharacterName() }
    end
    local jobData = xPlayer:GetJobData()
    if not jobData or jobData.name ~= job then
        print(("[tgiann-phone] esx_billing bill from %s dropped: %s is not the job of the issuer"):format(src, job))
        return nil
    end
    return { type = "job", id = job, label = jobData.label or job }
end

---@param senderIdentifier string
---@param sharedAccountName any
---@return BillingSender
local function senderOfIdentifier(senderIdentifier, sharedAccountName)
    local job = societyJob(sharedAccountName)
    if job then return { type = "job", id = job, label = job } end
    local xPlayer = tgiLib.getPlayerById(senderIdentifier)
    return { type = "player", id = senderIdentifier, label = xPlayer and tgiLib.getCharacterName(xPlayer) or senderIdentifier }
end

RegisterNetEvent("esx_billing:sendBill",
    ---@param targetId any
    ---@param sharedAccountName any
    ---@param label any
    ---@param amount any
    function(targetId, sharedAccountName, label, amount)
        local src = source
        if not config.billing.bridge.esxBilling then return end
        local sender = senderOfPlayer(src, sharedAccountName)
        if not sender then return end
        create(sender, src, { kind = "source", value = tonumber(targetId) or -1 }, label, amount, sender.type == "job")
    end)

RegisterNetEvent("esx_billing:sendBillToIdentifier",
    ---@param identifier any
    ---@param sharedAccountName any
    ---@param label any
    ---@param amount any
    function(identifier, sharedAccountName, label, amount)
        local src = source
        if not config.billing.bridge.esxBilling then return end
        if type(identifier) ~= "string" then return end
        local sender = senderOfPlayer(src, sharedAccountName)
        if not sender then return end
        create(sender, src, { kind = "citizenid", value = identifier }, label, amount, sender.type == "job")
    end)

Export("BillPlayer",
    ---@param targetId any
    ---@param senderIdentifier any
    ---@param sharedAccountName any
    ---@param label any
    ---@param amount any
    ---@return BillingInvoice?
    function(targetId, senderIdentifier, sharedAccountName, label, amount)
        if not config.billing.bridge.esxBilling then return nil end
        if type(senderIdentifier) ~= "string" then return nil end
        local sender = senderOfIdentifier(senderIdentifier, sharedAccountName)
        return create(sender, senderIdentifier, { kind = "source", value = tonumber(targetId) or -1 }, label, amount, sender.type == "job")
    end)

Export("BillPlayerByIdentifier",
    ---@param identifier any
    ---@param senderIdentifier any
    ---@param sharedAccountName any
    ---@param label any
    ---@param amount any
    ---@return BillingInvoice?
    function(identifier, senderIdentifier, sharedAccountName, label, amount)
        if not config.billing.bridge.esxBilling then return nil end
        if type(identifier) ~= "string" or type(senderIdentifier) ~= "string" then return nil end
        local sender = senderOfIdentifier(senderIdentifier, sharedAccountName)
        return create(sender, senderIdentifier, { kind = "citizenid", value = identifier }, label, amount, sender.type == "job")
    end)

AddEventHandler("tgiann-phone:invoicePaid", function(invoice, _)
    if not bridged[invoice.id] then return end
    bridged[invoice.id] = nil
    local receiverSource = sourceOf(invoice.receiverCitizenid)
    if receiverSource then TriggerEvent("esx_billing:paidBill", receiverSource, invoice.id) end
end)

AddEventHandler("tgiann-phone:invoiceCancelled", function(invoice)
    bridged[invoice.id] = nil
end)
