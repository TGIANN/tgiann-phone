local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/exports/security'] = __tlua_m; ---Lock screen passcode of the phone behind a number.
local PhoneExports = __tlua['tgiann-phone/server/exports/phone'].PhoneExports;

---@return string? pin
local function getPhonePin(phoneNumber)
    local account = PhoneExports.accountOfNumber(phoneNumber)
    return account and account.settings.pin or nil
end
local SecurityExports = {} __tlua_m.SecurityExports = SecurityExports;

SecurityExports.getPhonePin = getPhonePin
Export("GetPhonePin", getPhonePin)

---Removes the passcode and every TGI Face of the phone behind a number.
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
SecurityExports.resetPhoneSecurity = resetPhoneSecurity
Export("ResetPhoneSecurity", resetPhoneSecurity)
-- built from security.tlua by cfx-lua-ls
