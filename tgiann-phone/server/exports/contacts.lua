local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/exports/contacts'] = __tlua_m; ---Adds a contact to the phone behind a number (updates it when the number is already saved).
local Contacts = __tlua['tgiann-phone/server/contacts'].Contacts;
local PhoneExports = __tlua['tgiann-phone/server/exports/phone'].PhoneExports;

---@return boolean ok, number|string contactIdOrError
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
local ContactExports = {} __tlua_m.ContactExports = ContactExports;

ContactExports.addContact = addContact
Export("AddContact", addContact)
-- built from contacts.tlua by cfx-lua-ls
