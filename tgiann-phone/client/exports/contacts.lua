local digits = PhoneExports.digits

---@param value any
---@return string?
local function optString(value)
    if type(value) == "string" and value ~= "" then return value end
    return nil
end

---@return PhoneContact[]
local function contactList()
    local result = lib.callback.await("tgiann-phone:contactsList", false)
    return type(result) == "table" and result.ok and result.contacts or {}
end

---Returns `contact` (nil when no contact has this number).
---@param number string|number
---@return PhoneContact?
local function getContact(number)
    local wanted = digits(number)
    if wanted == "" then return nil end
    for _, contact in ipairs(contactList()) do
        if digits(contact.number) == wanted then return contact end
    end
    return nil
end

---Returns `ok`, `errKey`.
---@param payload table
---@return boolean, string?
local function saveContact(payload)
    local result = lib.callback.await("tgiann-phone:contactSave", false, payload)
    if type(result) ~= "table" or not result.ok then
        return false, type(result) == "table" and result.error or "UI_CT_SAVE_FAILED"
    end
    if result.contact then UiUtility.sendNuiMessageAsync("contactUpserted", result.contact) end
    return true
end

---`data`: saved to the account's contacts, name falls back to the number.
---Returns `ok`, `errKey`.
---@param data { name?: string, number: string|number, email?: string, notes?: string }
---@return boolean, string?
local function addContact(data)
    if type(data) ~= "table" or digits(data.number) == "" then return false, "UI_CT_SAVE_FAILED" end
    local number = digits(data.number)
    return saveContact({
        name = optString(data.name) or number,
        number = number,
        email = optString(data.email),
        notes = optString(data.notes),
        store = "account",
    })
end

---`number`: number of the contact to change.
---`data`: fields left out keep their value.
---Returns `ok`, `errKey`.
---@param number string|number
---@param data { name?: string, number?: string|number, email?: string, notes?: string }
---@return boolean, string?
local function updateContact(number, data)
    if type(data) ~= "table" then return false, "UI_CT_SAVE_FAILED" end
    local contact = getContact(number)
    if not contact then return false, "UI_CT_SAVE_FAILED" end
    ---@type table<string, any>
    local payload = {}
    for key, value in pairs(contact --[[@as table<string, any>]]) do
        payload[key] = value
    end
    if optString(data.name) then payload.name = data.name end
    if digits(data.number) ~= "" then payload.number = digits(data.number) end
    if optString(data.email) then payload.email = data.email end
    if optString(data.notes) then payload.notes = data.notes end
    return saveContact(payload)
end

---Returns `ok`.
---@param number string|number
---@return boolean
local function removeContact(number)
    local contact = getContact(number)
    if not contact then return false end
    local result = lib.callback.await("tgiann-phone:contactDelete", false, { id = contact.id })
    return type(result) == "table" and result.ok == true
end

ContactExports = {}

ContactExports.getContact = getContact
ContactExports.addContact = addContact
ContactExports.updateContact = updateContact
ContactExports.removeContact = removeContact

Export("GetContact", getContact)
Export("AddContact", addContact)
Export("UpdateContact", updateContact)
Export("RemoveContact", removeContact)
