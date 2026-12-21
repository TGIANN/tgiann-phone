---Sends a mail from a script or an address. `to` can also be a phone number (goes to that phone's email).

---Returns `ok`, `mailIdOrError`.
---@param data PhoneMailInput
---@return boolean, number|string
local function sendMail(data)
    if type(data) ~= "table" then return false, "UI_MAIL_ERR_FAILED" end
    local to = data.to
    if type(to) == "number" or (type(to) == "string" and not to:find("@", 1, true)) then
        local number = PhoneExports.digits(to)
        to = number and MailService.getAddressByNumber(number) or to
    end
    local actions = nil
    if type(data.actions) == "table" then
        actions = {}
        for _, action in ipairs(data.actions) do
            if type(action) == "table" and type(action.data) == "table" then
                actions[#actions + 1] = {
                    label = tostring(action.label or ""),
                    data = { event = action.data.event, isServer = action.data.isServer == true, data = action.data.data },
                }
            end
        end
    end
    return MailService.send({
        to = to,
        from = data.from,
        subject = tostring(data.subject or ""),
        message = tostring(data.message or ""),
        attachments = data.attachments,
        actions = actions,
    })
end
MailExports = {}

MailExports.sendMail = sendMail
Export("SendMail", sendMail)

---Creates an extra mail account (address or local part, the mail domain is added).
---Returns `ok`, `error`.
---@param address string
---@param password string
---@return boolean, string?
local function createMailAccount(address, password)
    return MailService.createAccount(address, password)
end
MailExports.createMailAccount = createMailAccount
Export("CreateMailAccount", createMailAccount)

---Mail address the phone behind a number uses (the active one while the phone is online).
---Returns `address`.
---@param phoneNumber string|number
---@return string?
local function getMailAddress(phoneNumber)
    local number = PhoneExports.digits(phoneNumber)
    if not number then return nil end
    local source = PhoneExports.getSourceByNumber(number)
    local address = source and MailService.getAccountForSource(source)
    return address or MailService.getAddressByNumber(number)
end
MailExports.getMailAddress = getMailAddress
Export("GetMailAddress", getMailAddress)

---Mail addresses signed in on the phone a player holds, its own phone address first (empty while the phone is off).
---Returns `addresses`.
---@param source number
---@return string[]
local function getMailAddresses(source)
    if not PhoneApps.isEnabled("mail") then return {} end
    local session = Sessions.getReady(source)
    return session and MailService.addressesOf(session.account) or {}
end
MailExports.getMailAddresses = getMailAddresses
Export("GetMailAddresses", getMailAddresses)

---Whether a mailbox with this address exists.
---@param address string
---@return boolean
local function mailAddressExists(address)
    local normalized = MailService.normalizeAddress(address)
    return normalized ~= nil and MailService.addressExists(normalized) == true
end
MailExports.mailAddressExists = mailAddressExists
Export("MailAddressExists", mailAddressExists)

---Deletes a mail from every mailbox.
---Returns `ok`.
---@param mailId number|string
---@return boolean
local function deleteMail(mailId)
    local id = tonumber(mailId)
    if not id then return false end
    return MailService.delete(id) == true
end
MailExports.deleteMail = deleteMail
Export("DeleteMail", deleteMail)

---Changes a mail account password; other phones are signed out unless keepSignedIn.
---Returns `ok`.
---@param address string
---@param password string
---@param keepSignedIn? boolean
---@return boolean
local function changeMailPassword(address, password, keepSignedIn)
    return MailService.changePassword(address, password, keepSignedIn) == true
end
MailExports.changeMailPassword = changeMailPassword
Export("ChangeMailPassword", changeMailPassword)
