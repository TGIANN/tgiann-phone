local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/exports/mail'] = __tlua_m; ---Sends a mail from a script or an address. `to` can also be a phone number (goes to that phone's email).
local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;
local MailService = __tlua['tgiann-phone/server/mail'].MailService;

local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;
local PhoneExports = __tlua['tgiann-phone/server/exports/phone'].PhoneExports;

---@return boolean ok, number|string mailIdOrError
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
local MailExports = {} __tlua_m.MailExports = MailExports;

MailExports.sendMail = sendMail
Export("SendMail", sendMail)

---Creates an extra mail account (address or local part, the mail domain is added).
---@return boolean ok, string? error
local function createMailAccount(address, password)
    return MailService.createAccount(address, password)
end
MailExports.createMailAccount = createMailAccount
Export("CreateMailAccount", createMailAccount)

---Mail address the phone behind a number uses (the active one while the phone is online).
---@return string? address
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
---@return string[] addresses
local function getMailAddresses(source)
    if not PhoneApps.isEnabled("mail") then return {} end
    local session = Sessions.getReady(source)
    return session and MailService.addressesOf(session.account) or {}
end
MailExports.getMailAddresses = getMailAddresses
Export("GetMailAddresses", getMailAddresses)

---Whether a mailbox with this address exists.
local function mailAddressExists(address)
    local normalized = MailService.normalizeAddress(address)
    return normalized ~= nil and MailService.addressExists(normalized) == true
end
MailExports.mailAddressExists = mailAddressExists
Export("MailAddressExists", mailAddressExists)

---Deletes a mail from every mailbox.
---@return boolean ok
local function deleteMail(mailId)
    local id = tonumber(mailId)
    if not id then return false end
    return MailService.delete(id) == true
end
MailExports.deleteMail = deleteMail
Export("DeleteMail", deleteMail)

---Changes a mail account password; other phones are signed out unless keepSignedIn.
---@return boolean ok
local function changeMailPassword(address, password, keepSignedIn)
    return MailService.changePassword(address, password, keepSignedIn) == true
end
MailExports.changeMailPassword = changeMailPassword
Export("ChangeMailPassword", changeMailPassword)
-- built from mail.tlua by cfx-lua-ls
