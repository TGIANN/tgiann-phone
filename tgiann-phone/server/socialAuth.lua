---Phone callbacks of the shared e-mail account flow (tgiann-phone-lib authFlow): Log in with Mail, sign up,
---password reset and e-mail change for every social app. Every payload carries `app`, the id the app registered its adapter with.

lib.callback.register("tgiann-phone:socialMailAccounts",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.mailAccounts(source, data)
    end)

lib.callback.register("tgiann-phone:socialMailContinue",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.mailContinue(source, data)
    end)

lib.callback.register("tgiann-phone:socialEmailOptions",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.emailOptions(source, data)
    end)

lib.callback.register("tgiann-phone:socialSignupStart",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.signupStart(source, data)
    end)

lib.callback.register("tgiann-phone:socialSignupVerify",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.signupVerify(source, data)
    end)

lib.callback.register("tgiann-phone:socialCodeResend",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.codeResend(source, data)
    end)

lib.callback.register("tgiann-phone:socialResetStart",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.resetStart(source, data)
    end)

lib.callback.register("tgiann-phone:socialResetFinish",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.resetFinish(source, data)
    end)

lib.callback.register("tgiann-phone:socialEmailStart",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.emailStart(source, data)
    end)

lib.callback.register("tgiann-phone:socialEmailVerify",
    ---@param data any
    function(source, data)
        return SocialAuthFlow.emailVerify(source, data)
    end)
