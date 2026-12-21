---Adds a contact to the phone behind a number (updates it when the number is already saved).

---Returns `ok`, `contactIdOrError`.
---@param phoneNumber string|number
---@param data PhoneContactInput
---@return boolean, number|string
local function addContact(phoneNumber, data)
    local number = PhoneExports.digits(phoneNumber)
    if not number or type(data) ~= "table" then return false, "UI_CT_SAVE_FAILED" end
    local contactNumber = PhoneExports.digits(data.number)
    if not contactNumber then return false, "UI_CT_SAVE_FAILED" end
    local id = Contacts.addToNumber(number, {
        name = data.name,
        number = contactNumber,
        avatarUrl = data.avatarUrl,
        email = data.email,
        notes = data.notes,
    })
    if not id then return false, "UI_CT_SAVE_FAILED" end
    return true, id
end
ContactExports = {}

ContactExports.addContact = addContact
Export("AddContact", addContact)
