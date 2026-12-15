local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/exports/contacts'] = __tlua_m; local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;
local PhoneExports = __tlua['tgiann-phone/client/exports/phone'].PhoneExports;

local digits = PhoneExports.digits

local function optString(value)
    if type(value) == "string" and value ~= "" then return value end
    return nil
end

local function contactList()
    local result = lib.callback.await("tgiann-phone:contactsList", false)
    return type(result) == "table" and result.ok and result.contacts or {}
end

---@return PhoneContact? contact nil when no contact has this number
local function getContact(number)
    local wanted = digits(number)
    if wanted == "" then return nil end
    for _, contact in ipairs(contactList()) do
        if digits(contact.number) == wanted then return contact end
    end
    return nil
end

---@return boolean ok
---@return string? errKey
local function saveContact(payload)
    local result = lib.callback.await("tgiann-phone:contactSave", false, payload)
    if type(result) ~= "table" or not result.ok then
        return false, type(result) == "table" and result.error or "UI_CT_SAVE_FAILED"
    end
    if result.contact then UiUtility.sendNuiMessageAsync("contactUpserted", result.contact) end
    return true
end

---@param data { name?: string, number: string|number, email?: string, notes?: string } saved to the account's contacts, name falls back to the number
---@return boolean ok
---@return string? errKey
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

---@param number string|number number of the contact to change
---@param data { name?: string, number?: string|number, email?: string, notes?: string } fields left out keep their value
---@return boolean ok
---@return string? errKey
local function updateContact(number, data)
    if type(data) ~= "table" then return false, "UI_CT_SAVE_FAILED" end
    local contact = getContact(number)
    if not contact then return false, "UI_CT_SAVE_FAILED" end
    local payload = {}
    for key, value in pairs(contact) do
        payload[key] = value
    end
    if optString(data.name) then payload.name = data.name end
    if digits(data.number) ~= "" then payload.number = digits(data.number) end
    if optString(data.email) then payload.email = data.email end
    if optString(data.notes) then payload.notes = data.notes end
    return saveContact(payload)
end

---@return boolean ok
local function removeContact(number)
    local contact = getContact(number)
    if not contact then return false end
    local result = lib.callback.await("tgiann-phone:contactDelete", false, { id = contact.id })
    return type(result) == "table" and result.ok == true
end

local ContactExports = {} __tlua_m.ContactExports = ContactExports;

ContactExports.getContact = getContact
ContactExports.addContact = addContact
ContactExports.updateContact = updateContact
ContactExports.removeContact = removeContact

Export("GetContact", getContact)
Export("AddContact", addContact)
Export("UpdateContact", updateContact)
Export("RemoveContact", removeContact)
-- built from contacts.tlua by cfx-lua-ls
