NumberUtility = {}

local MAX_ATTEMPTS = 50
local MAX_LENGTH = 15

if type(config.phoneNumberPrefixes) ~= "table" or #config.phoneNumberPrefixes == 0 then
    print("^1[tgiann-phone] config.phoneNumberPrefixes is empty, no phone number can be generated. Add at least one prefix.^7")
end

---Whether digits can be a phone number: a job line (911...) of any length, else from the admin panel's shortest
---number length up to 15 digits
---@param digits string
---@return boolean
function NumberUtility.isNumber(digits)
    return (#digits >= config.numberMinLength and #digits <= MAX_LENGTH) or Calls.fixedLine(digits) ~= nil
end

---@param row table
---@return PhoneNumberInfo
local function fromRow(row)
    return {
        number = row.number,
        ownerCitizenid = row.owner_citizenid,
        ownerName = row.owner_name,
        purchasedAt = row.purchased_at,
        holderCitizenid = row.holder_citizenid,
        holderName = row.holder_name,
        lastUsedAt = row.last_used_at,
        generation = row.generation or 1,
    }
end

---Generates a unique raw 10-digit phone number: random config prefix + 7 random digits.
---Every generated number is claimed in tgiann_phone_numbers so numbers living only
---on SIM item metadata can never be generated twice.
---`ownerCitizenid`: character the number belongs to (SIM purchase / first activation).
---`ownerName`: character name at purchase.
---Returns `number` (nil when no free number could be found).
---@param ownerCitizenid? string
---@param ownerName? string
---@return string?
function NumberUtility.generate(ownerCitizenid, ownerName)
    if type(config.phoneNumberPrefixes) ~= "table" or #config.phoneNumberPrefixes == 0 then return nil end
    for _ = 1, MAX_ATTEMPTS do
        local prefix = config.phoneNumberPrefixes[math.random(#config.phoneNumberPrefixes)]
        local candidate = ("%s%07d"):format(prefix, math.random(0, 9999999))
        local exists = MySQL.scalar.await(
            "SELECT 1 FROM tgiann_phone_numbers WHERE number = ? UNION SELECT 1 FROM tgiann_phone_accounts WHERE phone_number = ? LIMIT 1",
            { candidate, candidate }
        )
        -- the claim decides: another flow may have taken the same candidate since the check
        local claimed = not exists and (ownerCitizenid
            and MySQL.update.await(
                "INSERT IGNORE INTO tgiann_phone_numbers (number, owner_citizenid, owner_name, purchased_at) VALUES (?, ?, ?, NOW())",
                { candidate, ownerCitizenid, ownerName }
            )
            or MySQL.update.await("INSERT IGNORE INTO tgiann_phone_numbers (number) VALUES (?)", { candidate })) == 1
        if claimed then
            TriggerEvent("tgiann-phone:hook:numberGenerated", candidate, ownerCitizenid)
            return candidate
        end
    end

    DebugLog("NumberUtility.generate: no free phone number found after", MAX_ATTEMPTS, "attempts")
    return nil
end

---Frees a freshly generated number whose flow failed before anything used it.
---@param number string
function NumberUtility.release(number)
    MySQL.update.await("DELETE FROM tgiann_phone_numbers WHERE number = ? AND holder_citizenid IS NULL", { number })
end

---Numbers minted before the registry existed get a row on first touch.
---@param number string
---@return PhoneNumberInfo
function NumberUtility.getInfo(number)
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_numbers WHERE number = ?", { number })
    if not row then
        MySQL.insert.await("INSERT IGNORE INTO tgiann_phone_numbers (number) VALUES (?)", { number })
        return { number = number, generation = 1 }
    end
    return fromRow(row)
end

---A SIM card copy is valid while its generation matches the registry.
---`simGen`: generation written on the SIM item (nil = minted before generations, counts as 1).
---@param info PhoneNumberInfo
---@param simGen? number
---@return boolean
function NumberUtility.isGenerationValid(info, simGen)
    return (simGen or 1) == info.generation
end

---The character whose phone runs the number right now (bank transfers by number resolve here).
---`name`: phone profile name (character name when the profile has none).
---@param number string
---@param citizenid string
---@param name string
function NumberUtility.setHolder(number, citizenid, name)
    MySQL.update.await(
        "UPDATE tgiann_phone_numbers SET holder_citizenid = ?, holder_name = ?, last_used_at = NOW() WHERE number = ?",
        { citizenid, name, number }
    )
end

---Blank SIMs activated in a phone belong to whoever inserted them first.
---`name`: character name.
---@param number string
---@param citizenid string
---@param name string
function NumberUtility.setOwnerIfEmpty(number, citizenid, name)
    MySQL.update.await(
        "UPDATE tgiann_phone_numbers SET owner_citizenid = ?, owner_name = ?, purchased_at = NOW() WHERE number = ? AND owner_citizenid IS NULL",
        { citizenid, name, number }
    )
end

---Replacing a lost SIM: every copy carrying the old generation stops working.
---Returns `generation` (the new SIM generation).
---@param number string
---@return number
function NumberUtility.bumpGeneration(number)
    MySQL.update.await("UPDATE tgiann_phone_numbers SET generation = generation + 1 WHERE number = ?", { number })
    return MySQL.scalar.await("SELECT generation FROM tgiann_phone_numbers WHERE number = ?", { number }) or 1
end

---@param citizenid string
---@return PhoneNumberInfo[]
function NumberUtility.listOwned(citizenid)
    local rows = MySQL.query.await(
        "SELECT * FROM tgiann_phone_numbers WHERE owner_citizenid = ? ORDER BY created_at ASC",
        { citizenid }
    ) or {}
    ---@type table<integer, PhoneNumberInfo>
    local list = {}
    for i = 1, #rows do
        list[i] = fromRow(rows[i])
    end
    return list
end

---The character a payment to the number reaches: whoever ran it last, else the phone running it right now (a number
---no phone marked yet, SIM cards off), else the character that bought it.
---Returns `citizenid`, `name`, `lastUsedAt` (epoch ms).
---@param number string
---@return string?, string?, number?
function NumberUtility.resolveHolder(number)
    if type(number) ~= "string" then return nil end
    number = number:gsub("%D", "")
    if not NumberUtility.isNumber(number) then return nil end
    local row = MySQL.single.await("SELECT holder_citizenid, holder_name, owner_citizenid, owner_name, last_used_at FROM tgiann_phone_numbers WHERE number = ?", { number })
    if row and row.holder_citizenid then return row.holder_citizenid, row.holder_name, row.last_used_at end
    for _, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session:getNumber() == number then return session.citizenid, session:getDisplayName() end
    end
    if row and row.owner_citizenid then return row.owner_citizenid, row.owner_name end
    return nil
end

-- accounts whose number is being changed right now: true, then the claimed new number once it is claimed
---@type table<number, true|string>
local changing = {}

-- a random number nobody's chat already uses (any number can be texted, so a free registry row is not enough)
local RANDOM_TRIES = 5

---A call or a voicemail recording still uses the number
---@param account PhoneAccount
---@param number string
---@return boolean
local function numberInUse(account, number)
    if Calls.byNumber[number] then return true end
    for _, call in pairs(Calls.byId) do
        if call.voicemail and call.voicemail["for"] == number then return true end
    end
    local inCall = false
    Sessions.forEachOfAccount(account.id, function(session)
        if Calls.bySource(session.source) then inCall = true end
    end)
    return inCall
end

---Returns `new` (claimed in the registry), `errKey`.
---@param old string
---@param wanted string?
---@return string?, string?
local function claimNumber(old, wanted)
    if wanted and wanted ~= "" then
        if not wanted:match("^%d+$") or not NumberUtility.isNumber(wanted) then return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_FORMAT" end
        if wanted == old then return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_SAME" end
        -- a job line, an account or any chat already answers to it
        if Calls.fixedLine(wanted) or SmsMessenger.hasAddress(wanted)
            or MySQL.scalar.await("SELECT 1 FROM tgiann_phone_accounts WHERE phone_number = ? OR sim_number = ? LIMIT 1", { wanted, wanted }) then
            return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_TAKEN"
        end
        -- claimed in the registry first: two admins typing the same number cannot both get it
        if MySQL.update.await("INSERT IGNORE INTO tgiann_phone_numbers (number) VALUES (?)", { wanted }) ~= 1 then
            return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_TAKEN"
        end
        return wanted
    end
    for _ = 1, RANDOM_TRIES do
        local candidate = NumberUtility.generate()
        if not candidate then break end
        if not SmsMessenger.hasAddress(candidate) then return candidate end
        -- someone once texted it: the next one is tried
        NumberUtility.release(candidate)
    end
    return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_FREE"
end

---Other phones that show the old number (a contact, a call, a block, a voicemail, a chat) get it renamed in place.
---Read after the commit: their rows hold the new number now.
---`accountId`: the account that changed, its own phones got the new number already.
---@param old string
---@param new string
---@param accountId number
local function pushRename(old, new, accountId)
    ---@type table<string, true>
    local numbers = {}
    local rows = MySQL.query.await([[SELECT number FROM tgiann_phone_calls WHERE other_number = ?
        UNION SELECT number FROM tgiann_phone_blocked WHERE blocked = ?
        UNION SELECT number FROM tgiann_phone_voicemails WHERE from_number = ?]], { new, new, new }) or {}
    for _, row in ipairs(rows) do numbers[row.number] = true end
    for _, address in ipairs(SmsMessenger.peersOf(new)) do numbers[address] = true end
    ---@type table<string, true>
    local owners = {}
    rows = MySQL.query.await("SELECT DISTINCT owner_type, owner_key FROM tgiann_phone_contacts WHERE number = ?", { new }) or {}
    for _, row in ipairs(rows) do owners[row.owner_type .. ":" .. row.owner_key] = true end

    for source, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session.account and session.account.id ~= accountId then
            local shows = numbers[session:getNumber() or ""]
            if not shows then
                for _, owner in ipairs(session:getContactOwners()) do
                    if owners[owner.ownerType .. ":" .. owner.ownerKey] then shows = true break end
                end
            end
            if shows then
                ContactPhotos.forgetViewer(source)
                TriggerClientEvent("tgiann-phone:numberRenamed", source, old, new)
            end
        end
    end
end

---Returns `new`, `errKey`.
---@param account PhoneAccount
---@param wanted string?
---@return string?, string?
local function moveAccountNumber(account, wanted)
    local old = account.phoneNumber
    if config.simCard.active or not old then return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_SIM" end
    if numberInUse(account, old) then return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_CALL" end
    local info = NumberUtility.getInfo(old)
    local new, errKey = claimNumber(old, wanted)
    if not new then return nil, errKey end
    changing[account.id] = new

    -- a list that holds both numbers (someone blocked or saved the new one already) keeps the new row and drops the old
    local queries = {
        { query = "UPDATE tgiann_phone_accounts SET phone_number = ? WHERE id = ? AND phone_number = ?", values = { new, account.id, old } },
        {
            query = [[UPDATE tgiann_phone_numbers n JOIN tgiann_phone_numbers o ON o.number = ?
                SET n.owner_citizenid = o.owner_citizenid, n.owner_name = o.owner_name, n.purchased_at = o.purchased_at,
                    n.holder_citizenid = o.holder_citizenid, n.holder_name = o.holder_name, n.last_used_at = o.last_used_at, n.generation = o.generation
                WHERE n.number = ?]],
            values = { old, new },
        },
        -- nothing points at the old number any more: anyone may get it
        { query = "DELETE FROM tgiann_phone_numbers WHERE number = ?", values = { old } },
        { query = "UPDATE tgiann_phone_calls SET number = ? WHERE number = ?", values = { new, old } },
        { query = "UPDATE tgiann_phone_calls SET other_number = ? WHERE other_number = ?", values = { new, old } },
        { query = "UPDATE tgiann_phone_blocked SET number = ? WHERE number = ?", values = { new, old } },
        { query = "UPDATE IGNORE tgiann_phone_blocked SET blocked = ? WHERE blocked = ?", values = { new, old } },
        { query = "DELETE FROM tgiann_phone_blocked WHERE blocked = ?", values = { old } },
        { query = "UPDATE tgiann_phone_voicemails SET number = ? WHERE number = ?", values = { new, old } },
        { query = "UPDATE tgiann_phone_voicemails SET from_number = ? WHERE from_number = ?", values = { new, old } },
        { query = "UPDATE tgiann_phone_invoices SET receiver_number = ? WHERE receiver_number = ?", values = { new, old } },
        {
            query = [[DELETE c FROM tgiann_phone_contacts c JOIN tgiann_phone_contacts n
                ON n.owner_type = c.owner_type AND n.owner_key = c.owner_key AND n.number = ? WHERE c.number = ?]],
            values = { new, old },
        },
        { query = "UPDATE tgiann_phone_contacts SET number = ? WHERE number = ?", values = { new, old } },
        { query = "UPDATE tgiann_phone_device_lost SET number = ? WHERE number = ?", values = { new, old } },
    }
    for _, q in ipairs(SmsMessenger.renameQueries(old, new)) do queries[#queries + 1] = q end
    -- other resources add the queries that move their rows: everything moves in one transaction or nothing does
    -- (a handler adds synchronously; a key that collides, e.g. a WhatsUp profile at the new number, rolls it all back)
    local collecting = true
    TriggerEvent("tgiann-phone:hook:numberMoveQueries", old, new, function(list)
        if not collecting then
            -- a handler that waited before adding: its rows are not moved, the owner has to know
            print(("^1[tgiann-phone] %s added number move queries too late (after a wait), its rows stay on %s^7"):format(tostring(GetInvokingResource()), old))
            return
        end
        if type(list) ~= "table" then return end
        ---@type any[]
        local added = list
        for _, q in ipairs(added) do
            if type(q) == "table" and type(q.query) == "string" then queries[#queries + 1] = q end
        end
    end)
    collecting = false

    -- a call may have started while the number was claimed
    if account.phoneNumber ~= old or numberInUse(account, old) then
        NumberUtility.release(new)
        return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_CALL"
    end
    if MySQL.transaction.await(queries) ~= true then
        NumberUtility.release(new)
        return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_FAILED"
    end

    -- no wait between the commit and these: the phone, its chats and other resources answer to the new number at once
    account.phoneNumber = new
    MapsDevices.numberMoved(old, new)
    ContactPhotos.numberMoved(old, new)
    TriggerEvent("tgiann-phone:hook:numberChanged", old, new, account.id, info.ownerCitizenid)
    Sessions.forEachOfAccount(account.id, function(session)
        TriggerClientEvent("tgiann-phone:phoneNumber", session.source, new)
        TriggerEvent("tgiann-phone:hook:sessionChanged", session.source)
    end)
    CreateThread(function() pushRename(old, new, account.id) end)
    return new
end

---Gives an account a new number while SIM cards are off (the number is the account's then). The number changes
---everywhere the phone keeps it, the account's own rows and other people's (contacts, call logs, blocks, voicemails,
---bills, Messages chats, lost mode), in one transaction together with the queries other resources add on
---tgiann-phone:hook:numberMoveQueries; tgiann-phone:hook:numberChanged follows the commit for in-memory state. The
---old number leaves the registry: anyone may get it after.
---`wanted`: digits; empty = a random free number.
---Returns `number` (the new number, nil on refusal), `errKey`.
---@param account PhoneAccount
---@param wanted string?
---@return string?, string?
function NumberUtility.changeAccountNumber(account, wanted)
    if changing[account.id] then return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_BUSY" end
    changing[account.id] = true
    local ok, new, errKey = pcall(moveAccountNumber, account, wanted)
    local claimed = changing[account.id]
    changing[account.id] = nil
    if not ok then
        -- an error after the claim and before the commit: the new number goes back to the free ones
        if type(claimed) == "string" and account.phoneNumber ~= claimed then NumberUtility.release(claimed) end
        print(("^1[tgiann-phone] number change of account %s failed: %s^7"):format(account.id, tostring(new)))
        return nil, "UI_ADMIN_PEOPLE_ERR_NUMBER_FAILED"
    end
    return new, errKey
end

---Returns `citizenid`, `name`, `lastUsedAt` (epoch ms).
---@param number string
---@return string?, string?, number?
local function getHolder(number)
    return NumberUtility.resolveHolder(number)
end

---Returns `citizenid`, `name`, `purchasedAt` (epoch ms).
---@param number string
---@return string?, string?, number?
local function getOwner(number)
    if type(number) ~= "string" then return nil end
    local row = MySQL.single.await("SELECT owner_citizenid, owner_name, purchased_at FROM tgiann_phone_numbers WHERE number = ?", { number })
    if not row then return nil end
    return row.owner_citizenid, row.owner_name, row.purchased_at
end

Export("GetNumberHolder", getHolder)
Export("GetNumberOwner", getOwner)
