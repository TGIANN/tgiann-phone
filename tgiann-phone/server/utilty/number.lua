NumberUtility = {}

local MAX_ATTEMPTS = 50

if type(config.phoneNumberPrefixes) ~= "table" or #config.phoneNumberPrefixes == 0 then
    print("^1[tgiann-phone] config.phoneNumberPrefixes is empty, no phone number can be generated. Add at least one prefix.^7")
end

---@param row table?
---@return PhoneNumberInfo?
local function fromRow(row)
    if not row then return nil end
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
---@param ownerCitizenid? string character the number belongs to (SIM purchase / first activation)
---@param ownerName? string character name at purchase
---@return string? number nil when no free number could be found
function NumberUtility.generate(ownerCitizenid, ownerName)
    if type(config.phoneNumberPrefixes) ~= "table" or #config.phoneNumberPrefixes == 0 then return nil end
    for _ = 1, MAX_ATTEMPTS do
        local prefix = config.phoneNumberPrefixes[math.random(#config.phoneNumberPrefixes)]
        local candidate = ("%s%07d"):format(prefix, math.random(0, 9999999))
        local exists = MySQL.scalar.await(
            "SELECT 1 FROM tgiann_phone_numbers WHERE number = ? UNION SELECT 1 FROM tgiann_phone_accounts WHERE phone_number = ? LIMIT 1",
            { candidate, candidate }
        )
        if not exists then
            if ownerCitizenid then
                MySQL.insert.await(
                    "INSERT IGNORE INTO tgiann_phone_numbers (number, owner_citizenid, owner_name, purchased_at) VALUES (?, ?, ?, NOW())",
                    { candidate, ownerCitizenid, ownerName }
                )
            else
                MySQL.insert.await("INSERT IGNORE INTO tgiann_phone_numbers (number) VALUES (?)", { candidate })
            end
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
    return fromRow(row) --[[@as PhoneNumberInfo]]
end

---A SIM card copy is valid while its generation matches the registry.
---@param info PhoneNumberInfo
---@param simGen? number generation written on the SIM item (nil = minted before generations, counts as 1)
---@return boolean
function NumberUtility.isGenerationValid(info, simGen)
    return (simGen or 1) == info.generation
end

---The character whose phone runs the number right now (bank transfers by number resolve here).
---@param number string
---@param citizenid string
---@param name string phone profile name (character name when the profile has none)
function NumberUtility.setHolder(number, citizenid, name)
    MySQL.update.await(
        "UPDATE tgiann_phone_numbers SET holder_citizenid = ?, holder_name = ?, last_used_at = NOW() WHERE number = ?",
        { citizenid, name, number }
    )
end

---Blank SIMs activated in a phone belong to whoever inserted them first.
---@param number string
---@param citizenid string
---@param name string character name
function NumberUtility.setOwnerIfEmpty(number, citizenid, name)
    MySQL.update.await(
        "UPDATE tgiann_phone_numbers SET owner_citizenid = ?, owner_name = ?, purchased_at = NOW() WHERE number = ? AND owner_citizenid IS NULL",
        { citizenid, name, number }
    )
end

---Replacing a lost SIM: every copy carrying the old generation stops working.
---@param number string
---@return number generation the new SIM generation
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
    local list = {}
    for i = 1, #rows do
        list[i] = fromRow(rows[i])
    end
    return list
end

---The character a payment to the number reaches: whoever ran it last, else the phone running it right now (a number
---no phone marked yet, SIM cards off), else the character that bought it.
---@param number string
---@return string? citizenid, string? name, number? lastUsedAt epoch ms
function NumberUtility.resolveHolder(number)
    if type(number) ~= "string" then return nil end
    number = number:gsub("%D", "")
    if #number < 3 or #number > 15 then return nil end
    local row = MySQL.single.await("SELECT holder_citizenid, holder_name, owner_citizenid, owner_name, last_used_at FROM tgiann_phone_numbers WHERE number = ?", { number })
    if row and row.holder_citizenid then return row.holder_citizenid, row.holder_name, row.last_used_at end
    for _, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session:getNumber() == number then return session.citizenid, session:getDisplayName() end
    end
    if row and row.owner_citizenid then return row.owner_citizenid, row.owner_name end
    return nil
end

---@param number string
---@return string? citizenid, string? name, number? lastUsedAt epoch ms
local function getHolder(number)
    return NumberUtility.resolveHolder(number)
end

---@param number string
---@return string? citizenid, string? name, number? purchasedAt epoch ms
local function getOwner(number)
    if type(number) ~= "string" then return nil end
    local row = MySQL.single.await("SELECT owner_citizenid, owner_name, purchased_at FROM tgiann_phone_numbers WHERE number = ?", { number })
    if not row then return nil end
    return row.owner_citizenid, row.owner_name, row.purchased_at
end

Export("GetNumberHolder", getHolder)
Export("GetNumberOwner", getOwner)
