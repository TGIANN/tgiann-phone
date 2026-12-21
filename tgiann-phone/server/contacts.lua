---Contacts live in one of three stores: the inserted SIM (follow the number),
---the physical phone (item uid / character) or the phone account (email login).

---@param source number
---@return PhoneSession?
local function getReadySession(source)
    local session = Sessions.getReady(source)
    if not session then return nil end
    -- SIM mode: no SIM in the phone means contacts do not work at all
    if config.simCard.active and not session.simNumber then return nil end
    return session
end

---@param row table
---@param storeByOwner table<string, PhoneContactStore>
---@return PhoneContact
local function toContact(row, storeByOwner)
    return {
        id = row.id,
        store = storeByOwner[row.owner_type .. ":" .. row.owner_key] or "account",
        name = row.name,
        number = row.number,
        -- oxmysql returns TINYINT(1) as a boolean, raw MySQL as a number
        favorite = row.favorite == true or row.favorite == 1,
        avatarUrl = row.avatar_url or ContactPhotos.profileOf(row.number),
        customAvatar = row.avatar_url ~= nil,
        birthday = row.birthday,
        company = row.company,
        email = row.email,
        pronouns = row.pronouns,
        ringtoneId = row.ringtone_id,
        texttoneId = row.texttone_id,
        notes = row.notes,
    }
end

---Optional fields travel as "" and hit the DB through NULLIF(?, '') — a nil in
---the parameter array would punch a hole and shift every later parameter.
---@param value any
---@param maxLen number
---@return string
local function optText(value, maxLen)
    if type(value) ~= "string" then return "" end
    return value:sub(1, maxLen)
end

---Whitelists the contact fields coming from the NUI.
---Returns `fields` (nil when the required fields are invalid).
---@param data table
---@return table?
local function sanitizeContact(data)
    local name = optText(data.name, 80)
    local number = type(data.number) == "string" and data.number:gsub("%D", "") or ""
    if not name or not NumberUtility.isNumber(number) then return nil end
    return {
        name = name,
        number = number,
        favorite = data.favorite == true and 1 or 0,
        birthday = optText(data.birthday, 20),
        company = optText(data.company, 80),
        email = optText(data.email, 80),
        pronouns = optText(data.pronouns, 40),
        ringtone_id = optText(data.ringtoneId, 40),
        texttone_id = optText(data.texttoneId, 40),
        notes = optText(data.notes, 500),
    }
end

Contacts = {}

---`store`: the store the row is shown under.
---@param id number
---@param store PhoneContactStore
---@return PhoneContact?
function Contacts.byId(id, store)
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_contacts WHERE id = ?", { id })
    return row and toContact(row, { [row.owner_type .. ":" .. row.owner_key] = store }) or nil
end

---Every contact the session's stores hold (SIM, phone, account), sorted by name.
---Ships with the phone state on open so names resolve from the first frame.
---@param session PhoneSession
---@return PhoneContact[]
function Contacts.listFor(session)
    local owners = session:getContactOwners()
    if #owners == 0 then return {} end

    ---@type string[], string[], table<string, PhoneContactStore>
    local conditions, params, storeByOwner = {}, {}, {}
    for _, owner in ipairs(owners) do
        conditions[#conditions + 1] = "(owner_type = ? AND owner_key = ?)"
        params[#params + 1] = owner.ownerType
        params[#params + 1] = owner.ownerKey
        storeByOwner[owner.ownerType .. ":" .. owner.ownerKey] = owner.store
    end

    local rows = MySQL.query.await(
        "SELECT * FROM tgiann_phone_contacts WHERE " .. table.concat(conditions, " OR ") .. " ORDER BY name ASC",
        params
    ) or {}

    local profileNumbers = {}
    for _, row in ipairs(rows) do
        if not row.avatar_url then profileNumbers[#profileNumbers + 1] = row.number end
    end
    ContactPhotos.prefetch(profileNumbers)

    ---@type PhoneContact[]
    local contacts = {}
    for _, row in ipairs(rows) do
        contacts[#contacts + 1] = toContact(row, storeByOwner)
    end
    return contacts
end

---Contacts of the phone a player has open (bank friend picker etc.), nil without a ready phone.
Export("GetContacts",
    ---@param source number
    ---@return { name: string, number: string }[]?
    function(source)
        local session = getReadySession(source)
        if not session then return nil end
        local list = {}
        for _, contact in ipairs(Contacts.listFor(session)) do
            list[#list + 1] = { name = contact.name, number = contact.number }
        end
        return list
    end)

lib.callback.register("tgiann-phone:contactsList",
    ---@return PhoneContactsResult
    function(source)
        local session = getReadySession(source)
        if not session then return { ok = false } end
        return { ok = true, contacts = Contacts.listFor(session) }
    end)

---Finds a contact row the session is allowed to touch.
---Returns `row`.
---@param session PhoneSession
---@param id number
---@return table?
local function getOwnedContact(session, id)
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_contacts WHERE id = ?", { id })
    if not row then return nil end
    for _, owner in ipairs(session:getContactOwners()) do
        if owner.ownerType == row.owner_type and owner.ownerKey == row.owner_key then
            return row
        end
    end
    return nil
end

lib.callback.register("tgiann-phone:contactSave",
    ---@param data any
    ---@return PhoneContactSaveResult
    function(source, data)
        DebugLog("[contactSave] source:", source, "id:", type(data) == "table" and data.id or "?", "store:", type(data) == "table" and data.store or "?")
        local session = getReadySession(source)
        if not session or type(data) ~= "table" then
            DebugLog("contactSave rejected: no ready session (or bad payload), source:", source)
            return { ok = false, error = "UI_CT_SAVE_FAILED" }
        end

        local fields = sanitizeContact(data)
        local ownerType, ownerKey = session:getContactOwner(data.store)
        if not fields then
            DebugLog("contactSave rejected: invalid name/number, source:", source)
            return { ok = false, error = "UI_CT_SAVE_FAILED" }
        end
        if not ownerType or not ownerKey then
            DebugLog("contactSave rejected: store not available:", data.store, "source:", source)
            return { ok = false, error = "UI_CT_SAVE_FAILED" }
        end

        local photo
        if data.customAvatarUrl ~= nil then
            photo = IsImageUrlAllowed(data.customAvatarUrl)
            if not photo then return { ok = false, error = "UI_CONTACT_PHOTO_REFUSED" } end
        end

        local id = tonumber(data.id)
        if id and id > 0 and not getOwnedContact(session, id) then
            DebugLog("contactSave rejected: contact", id, "not owned by source:", source)
            return { ok = false, error = "UI_CT_SAVE_FAILED" }
        end

        -- One row per number in a store: saving a number that is already there updates that contact
        local existing = MySQL.scalar.await(
            "SELECT id FROM tgiann_phone_contacts WHERE owner_type = ? AND owner_key = ? AND number = ? AND id <> ? ORDER BY id LIMIT 1",
            { ownerType, ownerKey, fields.number, id or 0 }
        )
        local removedId
        if existing then
            if id and id > 0 then
                MySQL.query.await("DELETE FROM tgiann_phone_contacts WHERE id = ?", { id })
                removedId = id
            end
            id = existing
        end

        if id and id > 0 then
            MySQL.update.await(
                "UPDATE tgiann_phone_contacts SET owner_type = ?, owner_key = ?, name = ?, number = ?, favorite = ?, birthday = NULLIF(?, ''), company = NULLIF(?, ''), email = NULLIF(?, ''), pronouns = NULLIF(?, ''), ringtone_id = NULLIF(?, ''), texttone_id = NULLIF(?, ''), notes = NULLIF(?, '') WHERE id = ?",
                {
                    ownerType, ownerKey, fields.name, fields.number, fields.favorite,
                    fields.birthday, fields.company, fields.email, fields.pronouns,
                    fields.ringtone_id, fields.texttone_id, fields.notes, id,
                }
            )
        else
            id = MySQL.insert.await(
                "INSERT INTO tgiann_phone_contacts (owner_type, owner_key, name, number, favorite, birthday, company, email, pronouns, ringtone_id, texttone_id, notes) VALUES (?, ?, ?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''))",
                {
                    ownerType, ownerKey, fields.name, fields.number, fields.favorite,
                    fields.birthday, fields.company, fields.email, fields.pronouns,
                    fields.ringtone_id, fields.texttone_id, fields.notes,
                }
            )
            if not id then return { ok = false, error = "UI_CT_SAVE_FAILED" } end
        end
        if photo then
            MySQL.update.await("UPDATE tgiann_phone_contacts SET avatar_url = NULLIF(?, '') WHERE id = ?", { photo, id })
        end
        ContactPhotos.forgetViewer(source)

        local row = MySQL.single.await("SELECT * FROM tgiann_phone_contacts WHERE id = ?", { id })
        if not row then return { ok = false, error = "UI_CT_SAVE_FAILED" } end
        local contact = toContact(row, { [ownerType .. ":" .. ownerKey] = data.store })
        DebugLog("[contactSave] saved id:", contact.id, "favorite:", contact.favorite, "merged:", existing ~= nil)
        Editable.onContactSaved(session, contact)
        return { ok = true, contact = contact, merged = existing ~= nil, removedId = removedId }
    end)

lib.callback.register("tgiann-phone:contactDelete",
    ---@param data any
    ---@return PhoneOkResult
    function(source, data)
        local session = getReadySession(source)
        if not session or type(data) ~= "table" then return { ok = false } end

        local id = tonumber(data.id)
        if not id or not getOwnedContact(session, id) then return { ok = false } end

        MySQL.query.await("DELETE FROM tgiann_phone_contacts WHERE id = ?", { id })
        ContactPhotos.forgetViewer(source)
        Editable.onContactDeleted(session, id)
        return { ok = true }
    end)

---Adds (or updates by number) a contact on the phone behind a number: the default store of the phone
---running it, else its SIM in SIM mode, else its account.
---Returns `id`.
---@param phoneNumber string
---@param data PhoneContactInput
---@return number?
function Contacts.addToNumber(phoneNumber, data)
    local contactNumber = tostring(data.number or ""):gsub("%D", "")
    if not NumberUtility.isNumber(contactNumber) then return nil end

    local ownerType, ownerKey
    for _, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session:getNumber() == phoneNumber then
            ownerType, ownerKey = session:getContactOwner(session:getDefaultContactStore() --[[@as PhoneContactStore]])
            break
        end
    end
    if not ownerType then
        if config.simCard.active then
            ownerType, ownerKey = "sim", phoneNumber
        else
            local account = Accounts.getByNumber(phoneNumber)
            if not account then return nil end
            ownerType, ownerKey = "account", tostring(account.id)
        end
    end

    local name = CleanText(tostring(data.name or ""), 80)
    if name == "" then name = contactNumber end
    local avatarUrl = IsImageUrlAllowed(data.avatarUrl) or ""
    local email = optText(data.email, 80)
    local notes = optText(data.notes, 500)

    local id = MySQL.scalar.await(
        "SELECT id FROM tgiann_phone_contacts WHERE owner_type = ? AND owner_key = ? AND number = ? LIMIT 1",
        { ownerType, ownerKey, contactNumber }
    )
    if id then
        MySQL.update.await(
            "UPDATE tgiann_phone_contacts SET name = ?, avatar_url = COALESCE(NULLIF(?, ''), avatar_url), email = NULLIF(?, ''), notes = NULLIF(?, '') WHERE id = ?",
            { name, avatarUrl, email, notes, id }
        )
    else
        id = MySQL.insert.await(
            "INSERT INTO tgiann_phone_contacts (owner_type, owner_key, name, number, avatar_url, email, notes) VALUES (?, ?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''))",
            { ownerType, ownerKey, name, contactNumber, avatarUrl, email, notes }
        )
        if not id then return nil end
    end

    local contact = {
        id = id,
        store = ownerType,
        name = name,
        number = contactNumber,
        favorite = false,
        avatarUrl = avatarUrl ~= "" and avatarUrl or ContactPhotos.profileOf(contactNumber),
        customAvatar = avatarUrl ~= "",
        email = email ~= "" and email or nil,
        notes = notes ~= "" and notes or nil,
    }
    for source, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session:getNumber() == phoneNumber then
            ContactPhotos.forgetViewer(source)
            TriggerClientEvent("tgiann-phone:contactUpserted", source, contact)
        end
    end
    return id
end
