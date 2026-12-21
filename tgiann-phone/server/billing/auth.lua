---Who may issue invoices and in whose name: the player himself, a job, or an ownable business.

BillingAuth = {}

---@param job string
---@return boolean
function BillingAuth.isJobAuthorized(job)
    return config.billing.jobs[job] == true
end

---@param citizenid string
---@return boolean
function BillingAuth.isCitizenAuthorized(citizenid)
    return config.billing.trustedCitizens[citizenid] ~= nil
end

---@param rules table<string, boolean>
---@param keyName string
---@param ownerResource? string
---@return boolean
local function anyRuleMatches(rules, keyName, ownerResource)
    for rule, on in pairs(rules) do
        if on and OwnableRuleMatches(rule, keyName, ownerResource) then return true end
    end
    return false
end

---@param data TgiLibControlPanel
---@return string
local function ownableLabel(data)
    local name = data.tgiannShopData and data.tgiannShopData.name
    if type(name) == "table" then name = name[config.lang] or name.en or select(2, next(name)) end
    return (type(name) == "string" and name or data.keyName):sub(1, 64)
end

---Owners always, employees once the owner let them bill.
---@param session PhoneSession
---@return BillingSender[]
local function ownableSenders(session)
    ---@type { type: string, id: string, label: string, manager: boolean, role?: BillingRole }[]
    local list = {}
    if next(config.billing.ownables) == nil then return list end
    local panels = exports["tgiann-lib"]:GetPlayerControlPanelKeyNames(session.citizenid, true) or {}
    for keyName, info in pairs(panels) do
        local data = exports["tgiann-lib"]:GetControlPanelData(keyName)
        if data and anyRuleMatches(config.billing.ownables, keyName, data.ownerResource) then
            ---@type { type: string, id: string, label: string, manager: boolean, role?: BillingRole }
            local sender = { type = "ownable", id = keyName, label = ownableLabel(data), manager = info.owner == true }
            sender.role = BillingBusiness.role(sender, session)
            if sender.role.create then list[#list + 1] = sender end
        end
    end
    return list
end

---Every identity the player can bill as, personal first.
---@param session PhoneSession
---@return BillingSender[]
function BillingAuth.senders(session)
    local list = {}
    if config.billing.personal.active or BillingAuth.isCitizenAuthorized(session.citizenid) then
        list[1] = { type = "player", id = session.citizenid, label = tgiLib.getCharacterName(session.xPlayer), manager = true, role = { create = true, cancelAny = true, viewAll = true, commission = 0 } }
    end
    local job = tgiLib.GetJobData(session.xPlayer)
    if job and job.name then
        local boss = job.isBoss == true
        if BillingAuth.isJobAuthorized(job.name) or (config.billing.jobBosses and boss) then
            ---@type { type: string, id: string, label: string, manager: boolean, role?: BillingRole }
            local sender = { type = "job", id = job.name, label = config.billing.jobLabels[job.name] or job.label or job.name, manager = boss }
            sender.role = BillingBusiness.role(sender, session, job.grade)
            if sender.role.create then list[#list + 1] = sender end
        end
    end
    local ownables = ownableSenders(session)
    for i = 1, #ownables do list[#list + 1] = ownables[i] end
    return list
end

---@param session PhoneSession
---@param senderType BillingSenderType
---@param senderId string
---@return BillingSender?
function BillingAuth.resolve(session, senderType, senderId)
    local senders = BillingAuth.senders(session)
    for i = 1, #senders do
        if senders[i].type == senderType and senders[i].id == senderId then return senders[i] end
    end
    return nil
end

---Businesses whose Business tab the player may open.
---@param session PhoneSession
---@return BillingSender[]
function BillingAuth.managed(session)
    ---@type BillingSender[]
    local list = {}
    for _, sender in ipairs(BillingAuth.senders(session)) do
        if sender.type ~= "player" and sender.manager then list[#list + 1] = sender end
    end
    return list
end

---@param session PhoneSession
---@param senderType any
---@param senderId any
---@return BillingSender?
function BillingAuth.resolveManaged(session, senderType, senderId)
    if senderType == "player" then return nil end
    local sender = BillingAuth.resolve(session, senderType, senderId)
    return sender and sender.manager and sender or nil
end

---The player's job settles invoice disputes (admin panel), from its minimum grade up.
---@param session PhoneSession
---@return boolean
function BillingAuth.isResolver(session)
    local resolvers = config.billing.disputes and config.billing.disputes.resolvers or {}
    if next(resolvers) == nil then return false end
    local job = tgiLib.GetJobData(session.xPlayer)
    if job == nil or job.name == nil then return false end
    local entry = resolvers[job.name]
    if type(entry) ~= "table" then return false end
    return entry.minGrade == nil or (tonumber(job.grade) or 0) >= entry.minGrade
end

---The player's job looks up citizens' open invoices for the city (admin panel), from its minimum grade up.
---@param session PhoneSession
---@return boolean
function BillingAuth.isOfficial(session)
    local officials = config.billing.city and config.billing.city.officials or {}
    if next(officials) == nil then return false end
    local job = tgiLib.GetJobData(session.xPlayer)
    if job == nil or job.name == nil then return false end
    local entry = officials[job.name]
    if type(entry) ~= "table" then return false end
    return entry.minGrade == nil or (tonumber(job.grade) or 0) >= entry.minGrade
end

---Receiver, issuer, someone allowed to see every invoice of the business, a dispute resolver for disputed invoices,
---a city official for city invoices, or a player who used the printed paper of it a short while ago.
---@param session PhoneSession
---@param invoice BillingInvoice
---@return boolean
function BillingAuth.canView(session, invoice)
    if invoice.receiverCitizenid == session.citizenid or invoice.issuerCitizenid == session.citizenid then return true end
    if BillingItems.viewGranted(session.citizenid, invoice.id) then return true end
    if (invoice.status == "disputed" or invoice.dispute) and BillingAuth.isResolver(session) then return true end
    if invoice.senderType == "player" then return invoice.senderId == session.citizenid end
    if invoice.senderType == "city" then return BillingAuth.isOfficial(session) end
    local sender = BillingAuth.resolve(session, invoice.senderType, invoice.senderId)
    return sender ~= nil and sender.role.viewAll
end

---Issuer, or someone allowed to cancel any invoice of the business.
---@param session PhoneSession
---@param invoice BillingInvoice
---@return boolean
function BillingAuth.canCancel(session, invoice)
    if invoice.issuerCitizenid == session.citizenid then return true end
    if invoice.senderType == "player" then return invoice.senderId == session.citizenid end
    local sender = BillingAuth.resolve(session, invoice.senderType, invoice.senderId)
    return sender ~= nil and sender.role.cancelAny
end

---Issuer, the personal sender, or any staff member who may bill for the sender business.
---@param session PhoneSession
---@param invoice BillingInvoice
---@return boolean
function BillingAuth.isStaff(session, invoice)
    if invoice.issuerCitizenid == session.citizenid then return true end
    if invoice.senderType == "player" then return invoice.senderId == session.citizenid end
    return BillingAuth.resolve(session, invoice.senderType, invoice.senderId) ~= nil
end

---Issuer, someone allowed to cancel any invoice of the business, or a dispute resolver job.
---@param session PhoneSession
---@param invoice BillingInvoice
---@return boolean
function BillingAuth.canResolve(session, invoice)
    if invoice.receiverCitizenid == session.citizenid then return false end
    return BillingAuth.canCancel(session, invoice) or BillingAuth.isResolver(session)
end

---Personal invoices wait for the receiver unless the issuer is a trusted citizen who skips approval (admin panel).
---@param sender BillingSender
---@return boolean
function BillingAuth.needsAccept(sender)
    if sender.type == "job" then return config.billing.jobAccept[sender.id] == true end
    if sender.type == "ownable" then
        if next(config.billing.ownableAccept) == nil then return false end
        local panel = exports["tgiann-lib"]:GetControlPanelData(sender.id)
        return anyRuleMatches(config.billing.ownableAccept, sender.id, panel and panel.ownerResource)
    end
    if sender.type ~= "player" then return false end
    local trusted = config.billing.trustedCitizens[sender.id]
    if trusted and trusted.noAccept then return false end
    return config.billing.personal.requireAccept
end
