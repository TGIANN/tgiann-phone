---Lock screen passcode of the phone behind a number.

---Returns `pin`.
---@param phoneNumber string|number
---@return string?
local function getPhonePin(phoneNumber)
    local account = PhoneExports.accountOfNumber(phoneNumber)
    return account and account.settings.pin or nil
end
SecurityExports = {}

SecurityExports.getPhonePin = getPhonePin
Export("GetPhonePin", getPhonePin)

---Removes the passcode and every TGI Face of the phone behind a number.
---Returns `ok`, `error`.
---@param phoneNumber string|number
---@return boolean, string?
local function resetPhoneSecurity(phoneNumber)
    local account = PhoneExports.accountOfNumber(phoneNumber)
    if not account then return false, "UI_DEVICE_ACTION_FAILED" end
    local settings = account.settings
    settings.pin = nil
    settings.tgiFaces = nil
    account:saveSettings(settings)
    return true
end
SecurityExports.resetPhoneSecurity = resetPhoneSecurity
Export("ResetPhoneSecurity", resetPhoneSecurity)
