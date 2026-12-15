local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/classes/social/accountMail'] = __tlua_m; ---tgiann-phone Mail as the mailer of the shared social account flow (tgiann-phone-lib server/social/authFlow.lua):
---addresses, mailbox checks and the code / notice mails in this phone's language.
;

local Accounts = __tlua['tgiann-phone/server/classes/accounts'].Accounts;
local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;

local SocialAccountMail = {} __tlua_m.SocialAccountMail = SocialAccountMail;

local function send(from, to, subject, message, actions)
    local ok = __tlua['tgiann-phone/server/mail'].MailService.send({ to = to, from = from, subject = subject, message = message, actions = actions })
    return ok == true
end

---@param name string brand shown as the sender and inside the texts
function SocialAccountMail.mailer(app, name)
    return {
        enabled = function()
            return PhoneApps.isEnabled("mail")
        end,
        normalize = function(value)
            return __tlua['tgiann-phone/server/mail'].MailService.normalizeAddress(value)
        end,
        exists = function(address)
            return __tlua['tgiann-phone/server/mail'].MailService.addressExists(address)
        end,
        addressesOf = function(ctx)
            local account = Accounts.getById(ctx.accountId)
            return account and __tlua['tgiann-phone/server/mail'].MailService.addressesOf(account) or {}
        end,
        sendCode = function(purpose, to, code, vars, minutes)
            local ttl = tostring(minutes)
            if purpose == "reset" then
                return send(name, to, t("SOCIAL_MAIL_RESET_SUBJECT", name, code), t("SOCIAL_MAIL_RESET_BODY", vars.handle, name, code, ttl), {
                    { label = t("SOCIAL_MAIL_RESET_ACTION"), data = { event = "tgiann-phone:socialOpenReset", isServer = false, data = { app = app, login = vars.handle, code = code } } },
                })
            end
            local body = purpose == "signup"
                and t("SOCIAL_MAIL_SIGNUP_BODY", vars.displayName, name, code, ttl)
                or t("SOCIAL_MAIL_EMAIL_BODY", vars.handle, name, code, ttl)
            return send(name, to, t("SOCIAL_MAIL_CODE_SUBJECT", name, code), body)
        end,
        sendNotice = function(kind, to, vars)
            if kind == "welcome" then
                send(name, to, t("SOCIAL_MAIL_WELCOME_SUBJECT", name), t("SOCIAL_MAIL_WELCOME_BODY", vars.displayName, name, vars.handle))
            elseif kind == "mailWelcome" then
                send(name, to, t("SOCIAL_MAIL_WELCOME_SUBJECT", name), t("SOCIAL_MAIL_MAIL_WELCOME_BODY", vars.displayName, name, vars.handle))
            elseif kind == "password" then
                send(name, to, t("SOCIAL_MAIL_PASSWORD_SUBJECT", name), t("SOCIAL_MAIL_PASSWORD_BODY", vars.handle, name))
            elseif kind == "emailChanged" then
                send(name, to, t("SOCIAL_MAIL_EMAIL_CHANGED_SUBJECT", name), t("SOCIAL_MAIL_EMAIL_CHANGED_BODY", vars.handle, name, vars.maskedEmail or ""))
            end
        end,
    }
end
-- built from accountMail.tlua by cfx-lua-ls
