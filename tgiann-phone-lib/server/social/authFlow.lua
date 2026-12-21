---E-mail side of the social app accounts, shared by every phone: sign up with an e-mail code, login by e-mail,
---password reset and e-mail change. Each app registers an adapter once; the adapter's `mail` carries the phone's
---own mail system (tgiann-phone Mail, LB, 17mov, codem, sd-phone, cylex_phone) and the mail texts.

---@class (exact) SocialAuthFlow
---@field register fun(app: string, adapter: SocialAuthAdapter)
---@field mask fun(address: string?):string?
---@field findByLogin fun(app: string, login: any):SocialProfileRow?
---@field emailOptions fun(source: number, data: any):table
---@field signupStart fun(source: number, data: any):table
---@field signupVerify fun(source: number, data: any):table
---@field codeResend fun(source: number, data: any):table
---@field resetStart fun(source: number, data: any):table
---@field resetFinish fun(source: number, data: any):table
---@field emailStart fun(source: number, data: any):table
---@field emailVerify fun(source: number, data: any):table
---@field mailAccounts fun(source: number, data: any):table
---@field mailContinue fun(source: number, data: any):table
SocialAuthFlow = {} --@as SocialAuthFlow

local PURPOSES = { signup = true, reset = true, email = true }

---@type table<string, SocialAuthAdapter>
local adapters = {}

---@param app string
---@param adapter SocialAuthAdapter
function SocialAuthFlow.register(app, adapter)
    adapters[app] = adapter
end

---@param errorKey string
---@param extra? table
---@return table
local function fail(errorKey, extra)
    local result = extra or {}
    result.ok = false
    result.error = errorKey
    return result
end

---"j***@domain" for phones that must not see the full address.
---@param address string?
---@return string?
function SocialAuthFlow.mask(address)
    if type(address) ~= "string" then return nil end
    local localPart, domain = address:match("^(.-)@(.+)$")
    if not localPart then return nil end
    return localPart:sub(1, 1) .. "***@" .. domain
end

---Profile by handle (with or without @) or by e-mail.
---@param app string
---@param login any
---@return SocialProfileRow?
function SocialAuthFlow.findByLogin(app, login)
    local text = SocialApp.trim(login)
    if not text or text == "" then return nil end
    local adapter = adapters[app]
    if text:find("@", 2, true) then
        local address = adapter and adapter.mail.normalize(text)
        return address and SocialProfiles.getByEmail(app, address) or nil
    end
    return SocialProfiles.getByHandle(app, (text:gsub("^@", "")))
end

---Returns `address`, `error`.
---@param adapter SocialAuthAdapter
---@param value any
---@return string?, string?
local function cleanAddress(adapter, value)
    local address = adapter.mail.normalize(value)
    if not address then return nil, "UI_SOCIAL_MSG_EMAIL_INVALID" end
    if not adapter.mail.exists(address) then return nil, "UI_SOCIAL_MSG_EMAIL_NOT_FOUND" end
    return address
end

---@param app string
---@return number
local function minutes(app)
    return math.floor(SocialAuthCodes.settings(app).ttl / 60000)
end

---Issues a code and mails it; a failed mail gives the cooldown back.
---Returns `sent`, `wait` (seconds before the next code).
---@param app string
---@param adapter SocialAuthAdapter
---@param purpose SocialAuthPurpose
---@param address string
---@param profileId number?
---@param payload table?
---@param vars { displayName?: string, handle?: string }
---@return boolean, number
local function sendCode(app, adapter, purpose, address, profileId, payload, vars)
    local code, wait, id = SocialAuthCodes.issue(app, purpose, address, profileId, payload)
    if not code or not id then return false, wait end
    if adapter.mail.sendCode(purpose, address, code, vars, minutes(app)) == true then return true, wait end
    SocialAuthCodes.discard(id)
    return false, 0
end

---A live code already waiting for the same requester keeps the flow going instead of an error.
---@param app string
---@param purpose SocialAuthPurpose
---@param address string
---@param owns fun(row: SocialAuthCodeRow):boolean
---@return SocialAuthCodeRow?
local function pendingOf(app, purpose, address, owns)
    local row = SocialAuthCodes.latest(app, purpose, address)
    if row and SocialAuthCodes.isLive(row) and owns(row) then return row end
    return nil
end

---@param source number
---@param data any
---@param cb fun(app: string, adapter: SocialAuthAdapter, ctx: SocialAuthContext, data: table):table
---@return table
local function withApp(source, data, cb)
    if type(data) ~= "table" then return fail("UI_SOCIAL_MSG_FAILED") end
    local adapter = type(data.app) == "string" and adapters[data.app] or nil
    if not adapter then return fail("UI_SOCIAL_MSG_FAILED") end
    local ctx, err = adapter.context(source)
    if not ctx then return fail(err or "UI_SOCIAL_MSG_FAILED") end
    return cb(data.app, adapter, ctx, data)
end

---Signed-in owner of an unbanned profile.
---@param source number
---@param data any
---@param cb fun(app: string, adapter: SocialAuthAdapter, profile: SocialProfileRow, data: table):table
---@return table
local function withOwner(source, data, cb)
    return withApp(source, data, function(app, adapter, ctx)
        local profile = ctx.profile
        if not profile then return fail("UI_SOCIAL_MSG_NOT_FOUND") end
        if ctx.banned then return fail("UI_SOCIAL_MSG_BANNED") end
        if not ctx.owner then return fail("UI_SOCIAL_MSG_OWNER_ONLY") end
        return cb(app, adapter, profile, data)
    end)
end

---@param app string
---@param adapter SocialAuthAdapter
---@param login any
---@return table
local function startReset(app, adapter, login)
    local row = SocialAuthFlow.findByLogin(app, login)
    if not row or not row.email or not adapter.mail.enabled() then return { ok = true } end
    local masked = SocialAuthFlow.mask(row.email)
    local sent, wait = sendCode(app, adapter, "reset", row.email, row.id, nil, { handle = row.handle })
    if sent then return { ok = true, maskedEmail = masked, resendIn = wait } end
    local pending = pendingOf(app, "reset", row.email, function(code) return code.profile_id == row.id end)
    if pending then return { ok = true, maskedEmail = masked, resendIn = wait } end
    return { ok = true }
end

---Mail addresses the player can pick on the sign up / e-mail change screens.
---@param source number
---@param data any
---@return table
function SocialAuthFlow.emailOptions(source, data)
    return withApp(source, data, function(_, adapter, ctx)
        if not adapter.mail.enabled() then return { ok = true, addresses = {} } end
        return { ok = true, addresses = adapter.mail.addressesOf(ctx, source) or {} }
    end)
end

---@param source number
---@param data any
---@return table
function SocialAuthFlow.signupStart(source, data)
    return withApp(source, data, function(app, adapter, ctx)
        if not adapter.mail.enabled() then return fail("UI_SOCIAL_MSG_MAIL_DISABLED") end
        local blocked = adapter.canSignup(ctx.accountId)
        if blocked then return fail(blocked) end
        local password = SocialLogins.cleanPassword(data.password)
        if not password then return fail("UI_SOCIAL_MSG_PASSWORD_INVALID") end
        local fields, err = SocialProfiles.validateNew(app, data)
        if not fields then return fail(err or "UI_SOCIAL_MSG_FAILED") end
        local address, addressErr = cleanAddress(adapter, data.email)
        if not address then return fail(addressErr or "UI_SOCIAL_MSG_EMAIL_INVALID") end
        if SocialProfiles.getByEmail(app, address) then return fail("UI_SOCIAL_MSG_EMAIL_TAKEN") end

        local payload = { accountId = ctx.accountId, handle = fields.handle, displayName = fields.name, avatarUrl = fields.avatar, password = password }
        local masked = SocialAuthFlow.mask(address)
        local sent, wait = sendCode(app, adapter, "signup", address, nil, payload, { displayName = fields.name })
        if sent then return { ok = true, maskedEmail = masked, resendIn = wait } end
        local pending = pendingOf(app, "signup", address, function(row) return type(row.payload) == "table" and row.payload.accountId == ctx.accountId end)
        if pending then
            SocialAuthCodes.setPayload(pending.id, payload)
            return { ok = true, maskedEmail = masked, resendIn = wait }
        end
        if wait > 0 then return fail("UI_SOCIAL_MSG_RESEND_WAIT", { resendIn = wait }) end
        return fail("UI_SOCIAL_MSG_MAIL_FAILED")
    end)
end

---@param source number
---@param data any
---@return table
function SocialAuthFlow.signupVerify(source, data)
    return withApp(source, data, function(app, adapter, ctx)
        local address = adapter.mail.normalize(data.email)
        if not address then return fail("UI_SOCIAL_MSG_EMAIL_INVALID") end
        local code, err, triesLeft = SocialAuthCodes.verify(app, "signup", address, data.code, function(row)
            return type(row.payload) == "table" and row.payload.accountId == ctx.accountId
        end)
        if not code then return fail(err or "UI_SOCIAL_MSG_CODE_WRONG", { triesLeft = triesLeft }) end
        local blocked = adapter.canSignup(ctx.accountId)
        if blocked then return fail(blocked) end
        if SocialProfiles.getByEmail(app, address) then return fail("UI_SOCIAL_MSG_EMAIL_TAKEN") end
        local pending = code.payload --@as table
        local row, createErr = SocialProfiles.create(app, ctx.accountId, {
            handle = pending.handle,
            displayName = pending.displayName,
            avatarUrl = pending.avatarUrl,
            password = pending.password,
            email = address,
        })
        if not row then return fail(createErr or "UI_SOCIAL_MSG_FAILED") end
        adapter.mail.sendNotice("welcome", address, { displayName = row.display_name, handle = row.handle })
        return adapter.signedUp(source, ctx.accountId, row)
    end)
end

---@param source number
---@param data any
---@return table
function SocialAuthFlow.codeResend(source, data)
    return withApp(source, data, function(app, adapter, ctx)
        ---@type any
        local purpose = data.purpose
        if not PURPOSES[purpose] then return fail("UI_SOCIAL_MSG_FAILED") end
        if purpose == "reset" then return startReset(app, adapter, data.login or data.email) end

        local address = adapter.mail.normalize(data.email)
        if not address then return fail("UI_SOCIAL_MSG_EMAIL_INVALID") end
        local profile = ctx.profile
        if purpose == "email" and (not profile or not ctx.owner or ctx.banned) then return fail("UI_SOCIAL_MSG_OWNER_ONLY") end
        local last = SocialAuthCodes.latest(app, purpose, address)
        local owns = last and last.expires_at > 0 and (
            purpose == "signup" and type(last.payload) == "table" and last.payload.accountId == ctx.accountId
            or purpose == "email" and profile ~= nil and last.profile_id == profile.id
        )
        if not last or not owns then return fail("UI_SOCIAL_MSG_CODE_EXPIRED") end

        local vars = purpose == "signup" and { displayName = last.payload.displayName } or { handle = profile and profile.handle }
        local sent, wait = sendCode(app, adapter, purpose, address, last.profile_id, last.payload, vars)
        if sent then return { ok = true, resendIn = wait } end
        if wait > 0 then return fail("UI_SOCIAL_MSG_RESEND_WAIT", { resendIn = wait }) end
        return fail("UI_SOCIAL_MSG_MAIL_FAILED")
    end)
end

---@param source number
---@param data any
---@return table
function SocialAuthFlow.resetStart(source, data)
    return withApp(source, data, function(app, adapter)
        return startReset(app, adapter, data.login)
    end)
end

---@param source number
---@param data any
---@return table
function SocialAuthFlow.resetFinish(source, data)
    return withApp(source, data, function(app, adapter)
        local password = SocialLogins.cleanPassword(data.password)
        if not password then return fail("UI_SOCIAL_MSG_PASSWORD_INVALID") end
        local row = SocialAuthFlow.findByLogin(app, data.login)
        if not row or not row.email then return fail("UI_SOCIAL_MSG_CODE_EXPIRED") end
        local code, err, triesLeft = SocialAuthCodes.verify(app, "reset", row.email, data.code, function(entry)
            return entry.profile_id == row.id
        end)
        if not code then return fail(err or "UI_SOCIAL_MSG_CODE_WRONG", { triesLeft = triesLeft }) end
        adapter.setPassword(row, password)
        adapter.mail.sendNotice("password", row.email, { handle = row.handle })
        return { ok = true, login = row.handle }
    end)
end

---@param source number
---@param data any
---@return table
function SocialAuthFlow.emailStart(source, data)
    return withOwner(source, data, function(app, adapter, profile)
        if not adapter.mail.enabled() then return fail("UI_SOCIAL_MSG_MAIL_DISABLED") end
        local address, err = cleanAddress(adapter, data.email)
        if not address then return fail(err or "UI_SOCIAL_MSG_EMAIL_INVALID") end
        if profile.email == address or SocialProfiles.getByEmail(app, address) then return fail("UI_SOCIAL_MSG_EMAIL_TAKEN") end
        local sent, wait = sendCode(app, adapter, "email", address, profile.id, nil, { handle = profile.handle })
        if sent or pendingOf(app, "email", address, function(row) return row.profile_id == profile.id end) then
            return { ok = true, email = address, maskedEmail = SocialAuthFlow.mask(address), resendIn = wait }
        end
        if wait > 0 then return fail("UI_SOCIAL_MSG_RESEND_WAIT", { resendIn = wait }) end
        return fail("UI_SOCIAL_MSG_MAIL_FAILED")
    end)
end

---@param source number
---@param data any
---@return table
function SocialAuthFlow.emailVerify(source, data)
    return withOwner(source, data, function(app, adapter, profile)
        local address = adapter.mail.normalize(data.email)
        if not address then return fail("UI_SOCIAL_MSG_EMAIL_INVALID") end
        local code, err, triesLeft = SocialAuthCodes.verify(app, "email", address, data.code, function(row)
            return row.profile_id == profile.id
        end)
        if not code then return fail(err or "UI_SOCIAL_MSG_CODE_WRONG", { triesLeft = triesLeft }) end
        local oldAddress = profile.email
        if not SocialProfiles.setEmail(app, profile.id, address) then return fail("UI_SOCIAL_MSG_EMAIL_TAKEN") end
        local row = SocialProfiles.getById(app, profile.id)
        if not row then return fail("UI_SOCIAL_MSG_FAILED") end
        if oldAddress and oldAddress ~= address then
            adapter.mail.sendNotice("emailChanged", oldAddress, { handle = row.handle, maskedEmail = SocialAuthFlow.mask(address) })
        end
        adapter.emailChanged(row)
        return { ok = true, email = address }
    end)
end

---"Log in with Mail": the player's own mailboxes prove the address, no code and no password. Only addresses the
---phone is signed into count (codem cannot list them, so the option stays empty there).
---@param adapter SocialAuthAdapter
---@param ctx SocialAuthContext
---@param source number
---@return string[]
local function ownAddresses(adapter, ctx, source)
    if not adapter.mail.enabled() then return {} end
    ---@type string[]
    local list = {}
    for _, value in ipairs(adapter.mail.addressesOf(ctx, source) or {}) do
        local address = adapter.mail.normalize(value)
        if address then list[#list + 1] = address end
    end
    return list
end

---Mail accounts of the phone for the chooser, with the profile each one already opens.
---@param source number
---@param data any
---@return table
function SocialAuthFlow.mailAccounts(source, data)
    return withApp(source, data, function(app, adapter, ctx)
        local accounts = {}
        for _, address in ipairs(ownAddresses(adapter, ctx, source)) do
            local row = SocialProfiles.getByEmail(app, address)
            accounts[#accounts + 1] = {
                address = address,
                profile = row and { handle = row.handle, displayName = row.display_name, avatarUrl = row.avatar_url } or nil,
            }
        end
        return { ok = true, accounts = accounts, suggestedName = adapter.suggestName and adapter.suggestName(source) or nil }
    end)
end

---Continues with one of the phone's mail accounts: signs into its profile, or creates one (handle + name) without a password.
---@param source number
---@param data any
---@return table
function SocialAuthFlow.mailContinue(source, data)
    return withApp(source, data, function(app, adapter, ctx)
        local address = adapter.mail.normalize(data.email)
        if not address then return fail("UI_SOCIAL_MSG_EMAIL_INVALID") end
        local owned = false
        for _, own in ipairs(ownAddresses(adapter, ctx, source)) do
            if own == address then owned = true end
        end
        if not owned then return fail("UI_SOCIAL_MSG_MAIL_NOT_YOURS") end
        local row = SocialProfiles.getByEmail(app, address)
        if row then
            if SocialBans.isBanned(app, row.id) then return fail("UI_SOCIAL_MSG_BANNED") end
            return adapter.signIn(source, ctx.accountId, row)
        end
        local blocked = adapter.canSignup(ctx.accountId)
        if blocked then return fail(blocked) end
        local created, err = SocialProfiles.create(app, ctx.accountId, { handle = data.handle, displayName = data.displayName, email = address })
        if not created then return fail(err or "UI_SOCIAL_MSG_FAILED") end
        adapter.mail.sendNotice("mailWelcome", address, { displayName = created.display_name, handle = created.handle })
        return adapter.signedUp(source, ctx.accountId, created)
    end)
end
