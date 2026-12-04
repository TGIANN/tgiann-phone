---Lock screen passcode of the phone behind a number.
---@param phoneNumber string|number
---@return string? pin
local function getPhonePin(phoneNumber)
    local account = PhoneExports.accountOfNumber(phoneNumber)
    return account and account.settings.pin or nil
end
PhoneExports.getPhonePin = getPhonePin
Export("GetPhonePin", getPhonePin)

---Removes the passcode and every TGI Face of the phone behind a number.
---@param phoneNumber string|number
---@return boolean ok, string? error
local function resetPhoneSecurity(phoneNumber)
    local account = PhoneExports.accountOfNumber(phoneNumber)
    if not account then return false, "UI_DEVICE_ACTION_FAILED" end
    local settings = account.settings
    settings.pin = nil
    settings.tgiFaces = nil
    account:saveSettings(settings)
    return true
end
PhoneExports.resetPhoneSecurity = resetPhoneSecurity
Export("ResetPhoneSecurity", resetPhoneSecurity)
