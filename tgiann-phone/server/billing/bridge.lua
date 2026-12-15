-- the panel switch (Billing > Invoices) is read when an esx_billing event arrives, so turning it on or off needs no restart
local BillingApi = __tlua['tgiann-phone/server/billing/exports'].BillingApi;

if GetResourceState("esx_billing") ~= "missing" then
    print("[tgiann-phone] esx_billing is installed, the billing bridge stays off")
    return
end

---@type table<number, boolean> invoice ids created through the bridge
local bridged = {}

local function sourceOf(citizenid)
    local players = GetPlayers()
    for i = 1, #players do
        local src = tonumber(players[i]) --[[@as number]]
        local xPlayer = tgiLib.getPlayer(src)
        if xPlayer and tostring(xPlayer:getCid()) == citizenid then return src end
    end
    return nil
end

---@return string? job society job name, nil for a personal bill
local function societyJob(sharedAccountName)
    if type(sharedAccountName) ~= "string" or not sharedAccountName:find("^society_") then return nil end
    local job = sharedAccountName:gsub("^society_", "")
    return job
end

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

local function senderOfIdentifier(senderIdentifier, sharedAccountName)
    local job = societyJob(sharedAccountName)
    if job then return { type = "job", id = job, label = job } end
    local xPlayer = tgiLib.getPlayerById(senderIdentifier)
    return { type = "player", id = senderIdentifier, label = xPlayer and tgiLib.getCharacterName(xPlayer) or senderIdentifier }
end

RegisterNetEvent("esx_billing:sendBill", function(targetId, sharedAccountName, label, amount)
    local src = source
    if not config.billing.bridge.esxBilling then return end
    local sender = senderOfPlayer(src, sharedAccountName)
    if not sender then return end
    create(sender, src, { kind = "source", value = tonumber(targetId) or -1 }, label, amount, sender.type == "job")
end)

RegisterNetEvent("esx_billing:sendBillToIdentifier", function(identifier, sharedAccountName, label, amount)
    local src = source
    if not config.billing.bridge.esxBilling then return end
    if type(identifier) ~= "string" then return end
    local sender = senderOfPlayer(src, sharedAccountName)
    if not sender then return end
    create(sender, src, { kind = "citizenid", value = identifier }, label, amount, sender.type == "job")
end)

Export("BillPlayer", function(targetId, senderIdentifier, sharedAccountName, label, amount)
    if not config.billing.bridge.esxBilling then return nil end
    if type(senderIdentifier) ~= "string" then return nil end
    local sender = senderOfIdentifier(senderIdentifier, sharedAccountName)
    return create(sender, senderIdentifier, { kind = "source", value = tonumber(targetId) or -1 }, label, amount, sender.type == "job")
end)

Export("BillPlayerByIdentifier", function(identifier, senderIdentifier, sharedAccountName, label, amount)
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
-- built from bridge.tlua by cfx-lua-ls
