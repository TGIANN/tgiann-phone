---Phone callbacks of the shared e-mail account flow (tgiann-phone-lib authFlow): Log in with Mail, sign up,
---password reset and e-mail change for every social app. Every payload carries `app`, the id the app registered its adapter with.
local SocialAuthFlow = __tlua['tgiann-phone/server/phoneLib'].SocialAuthFlow;

lib.callback.register("tgiann-phone:socialMailAccounts", function(source, data)
    return SocialAuthFlow.mailAccounts(source, data)
end)

lib.callback.register("tgiann-phone:socialMailContinue", function(source, data)
    return SocialAuthFlow.mailContinue(source, data)
end)

lib.callback.register("tgiann-phone:socialEmailOptions", function(source, data)
    return SocialAuthFlow.emailOptions(source, data)
end)

lib.callback.register("tgiann-phone:socialSignupStart", function(source, data)
    return SocialAuthFlow.signupStart(source, data)
end)

lib.callback.register("tgiann-phone:socialSignupVerify", function(source, data)
    return SocialAuthFlow.signupVerify(source, data)
end)

lib.callback.register("tgiann-phone:socialCodeResend", function(source, data)
    return SocialAuthFlow.codeResend(source, data)
end)

lib.callback.register("tgiann-phone:socialResetStart", function(source, data)
    return SocialAuthFlow.resetStart(source, data)
end)

lib.callback.register("tgiann-phone:socialResetFinish", function(source, data)
    return SocialAuthFlow.resetFinish(source, data)
end)

lib.callback.register("tgiann-phone:socialEmailStart", function(source, data)
    return SocialAuthFlow.emailStart(source, data)
end)

lib.callback.register("tgiann-phone:socialEmailVerify", function(source, data)
    return SocialAuthFlow.emailVerify(source, data)
end)
-- built from socialAuth.tlua by cfx-lua-ls
