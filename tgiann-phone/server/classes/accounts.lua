---Account repository: loads/creates PhoneAccount objects and keeps a cache so
---every system works with the same live instance per account.

Accounts = {
    byId = {} --[[@as table<number, PhoneAccount>]],
}

---@param row table?
---@return PhoneAccount?
local function fromRow(row)
    if not row then return nil end
    local cached = Accounts.byId[row.id]
    if cached then return cached end
    local account = PhoneAccount:new(row)
    Accounts.byId[row.id] = account
    return account
end

---@param id number
---@return PhoneAccount?
function Accounts.getById(id)
    if Accounts.byId[id] then return Accounts.byId[id] end
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_accounts WHERE id = ?", { id })
    return fromRow(row)
end

---Emails compare case-insensitively (the column collation does the same).
---@param email string
---@return PhoneAccount?
function Accounts.getByEmail(email)
    email = email:lower()
    for _, account in pairs(Accounts.byId) do
        if account.email:lower() == email then return account end
    end
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_accounts WHERE email = ?", { email })
    return fromRow(row)
end

---Finds the account currently answering to a number: its own number, or in SIM
---mode the SIM inserted in its active phone.
---@param phoneNumber string
---@return PhoneAccount?
function Accounts.getByNumber(phoneNumber)
    for _, account in pairs(Accounts.byId) do
        if account:getNumber() == phoneNumber then return account end
    end
    local column = config.simCard.active and "sim_number" or "phone_number"
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_accounts WHERE " .. column .. " = ?", { phoneNumber })
    return fromRow(row)
end

---Returns `account`, `errorLangKey`.
---@param email string
---@param password string
---@return PhoneAccount?, string?
function Accounts.register(email, password)
    email = email:lower()
    if Accounts.getByEmail(email) then
        return nil, "UI_SETUP_EMAIL_TAKEN"
    end
    if MySQL.scalar.await("SELECT 1 FROM tgiann_phone_mail_accounts WHERE address = ? LIMIT 1", { email }) then
        return nil, "UI_SETUP_EMAIL_TAKEN"
    end

    -- SIM mode: the account owns no number, it comes from the inserted SIM card
    local phoneNumber
    if not config.simCard.active then
        phoneNumber = NumberUtility.generate()
        if not phoneNumber then
            return nil, "UI_SETUP_ACCOUNT_FAILED"
        end
    end

    local settings = json.encode({ setupDone = false })
    local id
    if phoneNumber then
        id = MySQL.insert.await(
            "INSERT IGNORE INTO tgiann_phone_accounts (email, password, phone_number, settings) VALUES (?, ?, ?, ?)",
            { email, password, phoneNumber, settings }
        )
    else
        id = MySQL.insert.await(
            "INSERT IGNORE INTO tgiann_phone_accounts (email, password, settings) VALUES (?, ?, ?)",
            { email, password, settings }
        )
    end
    if not id or id == 0 then
        if phoneNumber then NumberUtility.release(phoneNumber) end
        return nil, id == 0 and "UI_SETUP_EMAIL_TAKEN" or "UI_SETUP_ACCOUNT_FAILED"
    end

    local account = Accounts.getById(id)
    if account then
        Editable.onAccountCreated(account)
    end
    return account
end

---Returns `account`, `errorLangKey`.
---@param email string
---@param password string
---@return PhoneAccount?, string?
function Accounts.authenticate(email, password)
    local account = Accounts.getByEmail(email)
    if not account or not account:verifyPassword(password) then
        return nil, "UI_SETUP_WRONG_CREDENTIALS"
    end
    return account
end
