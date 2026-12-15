---Social app accounts by e-mail (sign up code, password reset, e-mail change): NUI callbacks proxy to the server.
local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local CALLBACKS = {
    "socialMailAccounts", "socialMailContinue", "socialEmailOptions", "socialSignupStart", "socialSignupVerify", "socialCodeResend",
    "socialResetStart", "socialResetFinish", "socialEmailStart", "socialEmailVerify",
}

for _, name in ipairs(CALLBACKS) do
    RegisterNuiCallback(name, function(data, cb)
        cb(lib.callback.await("tgiann-phone:" .. name, false, data) or { ok = false })
    end)
end

AddEventHandler("tgiann-phone:socialOpenReset", function(data)
    if type(data) ~= "table" or type(data.app) ~= "string" then return end
    UiUtility.sendNuiMessage("socialOpenReset", { app = data.app, login = data.login, code = data.code })
end)
-- built from socialAuth.tlua by cfx-lua-ls
