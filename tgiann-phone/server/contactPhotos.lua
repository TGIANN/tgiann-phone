---Person photos. Every account shows its own profile picture to other phones unless
---photo sharing is off; a custom picture saved on a contact wins on the phone that saved it.

local PROFILE_TTL = 300
local VIEWER_TTL = 60
local MAX_KEYS = 50

ContactPhotos = {}

---}> "n:<number>" / "m:<email>" -> shared photo.
---@type table<string, { url: string|false, expires: number }>
local profiles = {}
---}>> source -> number -> custom contact photo.
---@type table<number, table<string, { url: string|false, expires: number }>>
local viewers = {}

---@param count number
---@return string
local function placeholders(count)
    return string.rep("?,", count):sub(1, -2)
end

---@param value any
---@return table
local function decodeSettings(value)
    if type(value) == "string" then return json.decode(value) or {} end
    return type(value) == "table" and value or {}
end

---The picture an account shows to other phones.
---Returns `url` (false when sharing is off or no picture is set).
---@param settings PhoneSettings
---@return string|false
function ContactPhotos.sharedUrlOf(settings)
    if settings.photoSharing == "off" then return false end
    local url = settings.avatarUrl
    return type(url) == "string" and url ~= "" and url or false
end

---@param key string
---@return boolean
local function isFresh(key)
    local entry = profiles[key]
    return entry ~= nil and entry.expires > os.time()
end

---@param numbers string[]
local function loadNumbers(numbers)
    if #numbers == 0 then return end
    local column = config.simCard.active and "sim_number" or "phone_number"
    local rows = MySQL.query.await(
        ("SELECT %s AS number, settings FROM tgiann_phone_accounts WHERE %s IN (%s)"):format(column, column, placeholders(#numbers)),
        numbers
    ) or {}
    ---@type table<string, string|false>
    local found = {}
    for _, row in ipairs(rows) do
        found[row.number] = found[row.number] or ContactPhotos.sharedUrlOf(decodeSettings(row.settings))
    end
    local expires = os.time() + PROFILE_TTL
    for _, number in ipairs(numbers) do
        profiles["n:" .. number] = { url = found[number] or false, expires = expires }
    end
end

---`emails`: lowercase.
---@param emails string[]
local function loadEmails(emails)
    if #emails == 0 then return end
    local rows = MySQL.query.await(
        ("SELECT email, settings FROM tgiann_phone_accounts WHERE email IN (%s)"):format(placeholders(#emails)),
        emails
    ) or {}
    ---@type table<string, string|false>
    local found = {}
    for _, row in ipairs(rows) do
        found[row.email:lower()] = ContactPhotos.sharedUrlOf(decodeSettings(row.settings))
    end
    local expires = os.time() + PROFILE_TTL
    for _, email in ipairs(emails) do
        profiles["m:" .. email] = { url = found[email] or false, expires = expires }
    end
end

---Warms the cache for many numbers with one query.
---@param numbers string[]
function ContactPhotos.prefetch(numbers)
    ---@type string[], table<string, boolean>
    local missing, seen = {}, {}
    for _, number in ipairs(numbers) do
        if not seen[number] and not isFresh("n:" .. number) then
            seen[number] = true
            missing[#missing + 1] = number
        end
    end
    loadNumbers(missing)
end

---Shared profile photo of the account answering to a number.
---@param number string?
---@return string?
function ContactPhotos.profileOf(number)
    if type(number) ~= "string" or number == "" then return nil end
    if not isFresh("n:" .. number) then loadNumbers({ number }) end
    return profiles["n:" .. number].url or nil
end

---Shared profile photos by number or email, "" for none.
---@param keys string[]
---@return table<string, string>
function ContactPhotos.profileMap(keys)
    ---@type string[], string[], { key: string, cache: string }[]
    local numbers, emails, wanted = {}, {}, {}
    for i = 1, math.min(#keys, MAX_KEYS) do
        local key = keys[i]
        if type(key) == "string" then
            if key:find("@", 1, true) then
                local email = key:lower():sub(1, 80)
                wanted[#wanted + 1] = { key = key, cache = "m:" .. email }
                if not isFresh("m:" .. email) then emails[#emails + 1] = email end
            else
                local number = key:gsub("%D", "")
                if NumberUtility.isNumber(number) then
                    wanted[#wanted + 1] = { key = key, cache = "n:" .. number }
                    if not isFresh("n:" .. number) then numbers[#numbers + 1] = number end
                end
            end
        end
    end
    loadNumbers(numbers)
    loadEmails(emails)
    ---@type table<string, string>
    local result = {}
    for _, item in ipairs(wanted) do
        local entry = profiles[item.cache]
        result[item.key] = entry and entry.url or ""
    end
    return result
end

---Custom picture the session saved on a contact with this number.
---@param session PhoneSession
---@param number string
---@return string|false
local function customOf(session, number)
    local cache = viewers[session.source]
    if not cache then
        cache = {}
        viewers[session.source] = cache
    end
    local entry = cache[number]
    if entry and entry.expires > os.time() then return entry.url end

    local url = false
    local owners = session:getContactOwners()
    if #owners > 0 then
        ---@type string[]
        local conditions, params = {}, { number }
        for _, owner in ipairs(owners) do
            conditions[#conditions + 1] = "(owner_type = ? AND owner_key = ?)"
            params[#params + 1] = owner.ownerType
            params[#params + 1] = owner.ownerKey
        end
        url = MySQL.scalar.await(
            "SELECT avatar_url FROM tgiann_phone_contacts WHERE number = ? AND avatar_url IS NOT NULL AND avatar_url <> '' AND (" .. table.concat(conditions, " OR ") .. ") LIMIT 1",
            params
        ) or false
    end
    cache[number] = { url = url, expires = os.time() + VIEWER_TTL }
    return url
end

---What one phone shows for a number: its own custom contact photo, else the person's shared photo.
---@param source number
---@param number string?
---@return string?
function ContactPhotos.forViewer(source, number)
    if type(number) ~= "string" or number == "" then return nil end
    local session = Sessions.bySource[source]
    if session and session.status == "ready" and session.account then
        if number == session:getNumber() then
            local own = session.account.settings.avatarUrl
            return type(own) == "string" and own ~= "" and own or nil
        end
        local custom = customOf(session, number)
        if custom then return custom end
    end
    return ContactPhotos.profileOf(number)
end

---A number changed (admin, SIM cards off): both are read again, the old one may go to someone else.
---@param old string
---@param new string
function ContactPhotos.numberMoved(old, new)
    profiles["n:" .. old] = nil
    profiles["n:" .. new] = nil
end

---Drops the custom photo cache of a phone (its contacts changed).
---@param source number
function ContactPhotos.forgetViewer(source)
    viewers[source] = nil
end

---@param number string?
---@param email string?
---@param url string|false
local function broadcast(number, email, url)
    local payload = { number = number, email = email and email:lower() or nil, url = url or "" }
    for source, session in pairs(Sessions.bySource) do
        if session.status == "ready" then
            TriggerClientEvent("tgiann-phone:contactAvatarChanged", source, payload)
        end
    end
end

---An account changed its picture or sharing: refresh the cache and tell every open phone.
---@param account PhoneAccount
function ContactPhotos.changed(account)
    local url = ContactPhotos.sharedUrlOf(account.settings)
    local number = account:getNumber()
    local expires = os.time() + PROFILE_TTL
    if number then profiles["n:" .. number] = { url = url, expires = expires } end
    profiles["m:" .. account.email:lower()] = { url = url, expires = expires }
    broadcast(number, account.email, url)
end

---A phone opened: its number may have moved to this account (SIM swap), so a cached photo that differs is replaced and pushed.
---@param session PhoneSession
function ContactPhotos.sync(session)
    if not session.account then return end
    local number = session:getNumber()
    if not number then return end
    local entry = profiles["n:" .. number]
    if not entry then return end
    local url = ContactPhotos.sharedUrlOf(session.account.settings)
    if entry.url == url then return end
    profiles["n:" .. number] = { url = url, expires = os.time() + PROFILE_TTL }
    broadcast(number, nil, url)
end

lib.callback.register("tgiann-phone:profilePhotos",
    ---@param data any
    function(source, data)
        if not Sessions.getReady(source) or type(data) ~= "table" or type(data.keys) ~= "table" then return { ok = false } end
        return { ok = true, photos = ContactPhotos.profileMap(data.keys) }
    end)

AddEventHandler("playerDropped", function()
    viewers[source] = nil
end)

---Profile photo a phone number shares with other phones (Settings > profile picture), nil when none or sharing is off.
Export("GetProfilePhoto",
    ---@param number string|number
    ---@return string?
    function(number)
        return ContactPhotos.profileOf(PhoneExports.digits(number))
    end)
