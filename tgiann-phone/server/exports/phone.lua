PhoneExports = {}

---@param number any
---@return string?
function PhoneExports.digits(number)
    if type(number) == "number" then number = ("%d"):format(math.floor(number)) end
    if type(number) ~= "string" then return nil end
    local digits = number:gsub("%D", "")
    if digits == "" then return nil end
    return digits
end

---@param source any
---@return boolean
function PhoneExports.isOnline(source)
    return type(source) == "number" and source > 0 and GetPlayerName(source) ~= nil
end

---@param source any
---@return PhoneSession?
function PhoneExports.sessionOf(source)
    source = tonumber(source)
    if not source or not PhoneExports.isOnline(source) then return nil end
    local session = Sessions.get(source)
    if session and session.status == "ready" and session.account then return session end
    session = Sessions.getOrCreate(source)
    if not session or not session:ensureItem() then return nil end
    session:resolve()
    if session.status ~= "ready" or not session.account then return nil end
    return session
end

---@param source any
---@return string?
function PhoneExports.numberOfSource(source)
    local session = PhoneExports.sessionOf(source)
    return session and session:getNumber() or nil
end

---Returns `number`, `name`.
---@param source number
---@return string|false, string|false
function PhoneExports.currentPhone(source)
    local session = Sessions.bySource[source]
    if not session or session.status ~= "ready" or not session.account then return false, false end
    return session:getNumber() or false, session:getDisplayName() or false
end

---@param number string
---@return number[]
function PhoneExports.sourcesOfNumber(number)
    ---@type number[]
    local sources = {}
    for source, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session:getNumber() == number then
            sources[#sources + 1] = source
        end
    end
    return sources
end

---@param identifier any
---@return number?
function PhoneExports.sourceOfIdentifier(identifier)
    if type(identifier) ~= "string" or identifier == "" then return nil end
    local xPlayer = tgiLib.getPlayerById(identifier)
    if not xPlayer then return nil end
    return tgiLib.getSource(xPlayer)
end

---@param phoneNumber any
---@return PhoneAccount?
function PhoneExports.accountOfNumber(phoneNumber)
    local number = PhoneExports.digits(phoneNumber)
    if not number then return nil end
    return Accounts.getByNumber(number)
end

---@param identifier string
---@return string?
local function numberOfIdentifier(identifier)
    local source = PhoneExports.sourceOfIdentifier(identifier)
    if source then return PhoneExports.numberOfSource(source) end
    if config.simCard.active then
        return MySQL.scalar.await(
            "SELECT number FROM tgiann_phone_numbers WHERE holder_citizenid = ? ORDER BY last_used_at DESC LIMIT 1",
            { identifier }
        )
    end
    if config.usePhoneItem and config.usePhoneAsMetadata then return nil end
    return MySQL.scalar.await(
        "SELECT a.phone_number FROM tgiann_phone_citizen_devices d JOIN tgiann_phone_accounts a ON a.id = d.account_id WHERE d.citizenid = ?",
        { identifier }
    )
end

---Phone number of a player (online source) or a character (identifier, works offline).
---A number is always a player source and a string always an identifier, so a numeric citizenid never hits a source.
---`target`: player source or character identifier.
---Returns `phoneNumber`.
---@param target number|string
---@return string?
local function getPhoneNumber(target)
    if type(target) == "number" then
        return PhoneExports.isOnline(target) and PhoneExports.numberOfSource(target) or nil
    end
    if type(target) == "string" then return numberOfIdentifier(target) end
    return nil
end
PhoneExports.getPhoneNumber = getPhoneNumber
Export("GetPhoneNumber", getPhoneNumber)

---Phone number of a character by identifier, online or offline; takes sequential numeric citizenids too.
---`identifier`: character identifier.
---Returns `phoneNumber`.
---@param identifier string|number
---@return string?
local function getPhoneNumberByIdentifier(identifier)
    if type(identifier) == "number" then
        local integer = math.tointeger(identifier)
        if not integer then return nil end
        identifier = tostring(integer)
    end
    if type(identifier) ~= "string" or identifier == "" then return nil end
    return numberOfIdentifier(identifier)
end
Export("GetPhoneNumberByIdentifier", getPhoneNumberByIdentifier)

---First online player whose phone answers to the number.
---Returns `source`.
---@param phoneNumber string|number
---@return number?
local function getSourceByNumber(phoneNumber)
    local number = PhoneExports.digits(phoneNumber)
    if not number then return nil end
    return PhoneExports.sourcesOfNumber(number)[1]
end
PhoneExports.getSourceByNumber = getSourceByNumber
Export("GetSourceByNumber", getSourceByNumber)

---Whether the player has a working phone (optionally the one answering to phoneNumber).
---@param source number
---@param phoneNumber? string|number
---@return boolean
local function hasPhone(source, phoneNumber)
    local session = PhoneExports.sessionOf(source)
    if not session then return false end
    if phoneNumber ~= nil and PhoneExports.digits(phoneNumber) ~= session:getNumber() then return false end
    if not config.usePhoneItem then return true end
    return (session:ensureItem()) == true
end
PhoneExports.hasPhone = hasPhone
Export("HasPhone", hasPhone)

---Settings of the phone account behind a number (pin and face ids left out).
---Returns `settings`.
---@param phoneNumber string|number
---@return PhoneSettings?
local function getPhoneSettings(phoneNumber)
    local account = PhoneExports.accountOfNumber(phoneNumber)
    if not account then return nil end
    ---@type PhoneSettings
    local settings = {}
    for key, value in pairs(account.settings --[[@as table<string, any>]]) do
        if key ~= "pin" and key ~= "tgiFaces" then settings[key] = value end
    end
    return settings
end
PhoneExports.getPhoneSettings = getPhoneSettings
Export("GetPhoneSettings", getPhoneSettings)

---Whether the phone behind a number is in flight mode.
---@param phoneNumber string|number
---@return boolean
local function isFlightModeOn(phoneNumber)
    local account = PhoneExports.accountOfNumber(phoneNumber)
    return account ~= nil and account.settings.flightMode == true
end
PhoneExports.isFlightModeOn = isFlightModeOn
Export("IsFlightModeOn", isFlightModeOn)

---Signs the account out of every online phone answering to the number (the account itself stays).
---Returns `ok`, `resetSourcesOrError`.
---@param phoneNumber string|number
---@return boolean, number[]|string
local function factoryResetPhone(phoneNumber)
    local number = PhoneExports.digits(phoneNumber)
    if not number then return false, "UI_DEVICE_ACTION_FAILED" end
    ---@type number[]
    local reset = {}
    for _, source in ipairs(PhoneExports.sourcesOfNumber(number)) do
        local session = Sessions.get(source)
        if session and session:eraseAccount() then
            TriggerEvent("tgiann-phone:hook:factoryReset", source, number)
            TriggerClientEvent("tgiann-phone:forceClose", source)
            reset[#reset + 1] = source
        end
    end
    return true, reset
end
PhoneExports.factoryResetPhone = factoryResetPhone
Export("FactoryResetPhone", factoryResetPhone)

---Phone settings other resources may need.
---@return PhoneConfigInfo
local function getPhoneConfig()
    local framework
    if config.framework == "aicore" then
        framework = "aicore"
    elseif config.qbx then
        framework = "qbox"
    elseif config.framework == "qb" then
        framework = "qb"
    else
        framework = "esx"
    end
    return {
        framework = framework,
        debug = config.debug == true,
        emailDomain = config.emailDomain,
        phoneItem = {
            required = config.usePhoneItem == true,
            names = config.phoneItemNames,
            unique = config.usePhoneItem == true and config.usePhoneAsMetadata == true,
        },
        numberPrefixes = config.phoneNumberPrefixes,
    }
end
PhoneExports.getPhoneConfig = getPhoneConfig
---Whether players may share their location (admin panel > Phone), read by tgiann-phone-apps at use time
Export("IsLocationSharingOn",
    ---@return boolean
    function() return config.locationSharing ~= false end)

Export("GetPhoneConfig", getPhoneConfig)

---Phone item the player's phone runs on (item mode), nil when phones are not items or the player has none.
---@param playerId number|string
---@return { name: string, slot: number, metadata: table }?
local function getActivePhoneItem(playerId)
    local source = tonumber(playerId)
    if not config.usePhoneItem or not source or not PhoneExports.isOnline(source) then return nil end
    local session = Sessions.getOrCreate(source)
    if not session or not session:ensureItem() or not session.itemSlot then return nil end
    return { name = session.itemName, slot = session.itemSlot, metadata = session.itemInfo or {} }
end
PhoneExports.getActivePhoneItem = getActivePhoneItem
Export("GetActivePhoneItem", getActivePhoneItem)

---What a phone item holds, read from its metadata (item mode): formatted number, account email and profile name.
---`metadata`: phone item metadata.
---@param metadata table
---@return { number?: string, email?: string, name?: string, hasSim: boolean, setUp: boolean }?
local function getPhoneItemInfo(metadata)
    if type(metadata) ~= "table" then return nil end
    local account = metadata.id and Accounts.getById(metadata.id) or nil
    local number = config.simCard.active and metadata.sim or (account and account.phoneNumber) or metadata.number
    local profileName = account and account.settings and account.settings.profileName
    return {
        number = number and FormatPhoneNumber(number) or nil,
        email = account and account.email or nil,
        name = type(profileName) == "string" and profileName ~= "" and profileName or nil,
        hasSim = metadata.sim ~= nil,
        setUp = account ~= nil,
    }
end
PhoneExports.getPhoneItemInfo = getPhoneItemInfo
Export("GetPhoneItemInfo", getPhoneItemInfo)
