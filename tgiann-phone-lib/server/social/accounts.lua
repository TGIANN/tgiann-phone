---Account flows every social app shares: sign up with a password, log in to any profile with its
---password, switch between remembered profiles, sign out, forget, change the password, delete.
---`accountId` is whatever the consumer owns accounts by (phone account id, lib owner id of a character).

---@class (exact) SocialAccounts
---@field list fun(app: string, accountId: number):SocialLoginAccount[]
---@field active fun(app: string, accountId: number):SocialProfileRow?
---@field state fun(app: string, accountId: number, maxOwned: number):{ profile: SocialProfileRow?, owned: boolean, accounts: SocialLoginAccount[], canCreate: boolean, limit: number, ban: SocialBan? }
---@field signup fun(app: string, accountId: number, data: { handle: string, displayName: string, password: string, avatarUrl?: string, bio?: string }, maxOwned: number):SocialProfileRow?, string?
---@field login fun(app: string, accountId: number, handle: any, password: any, key: string, opts?: { attempts?: number, waitSeconds?: number }):SocialProfileRow?, string?
---@field switch fun(app: string, accountId: number, profileId: any):SocialProfileRow?, string?
---@field signOut fun(app: string, accountId: number)
---@field forget fun(app: string, accountId: number, profileId: any):boolean
---@field setPassword fun(app: string, accountId: number, profileId: number, password: any):number[]?, string?
---@field delete fun(app: string, accountId: number, profileId: number, password: any):boolean, string?, number[]?
SocialAccounts = {} --@as SocialAccounts

local FAIL_MAX = 5
local FAIL_WAIT_MS = 60000

---key -> { count, blockedUntil }
---@type table<string, { count: number, blockedUntil?: number }>
local fails = {}

---@param key string
---@return boolean
local function blocked(key)
    local entry = fails[key]
    if not entry or not entry.blockedUntil then return false end
    if GetGameTimer() < entry.blockedUntil then return true end
    fails[key] = nil
    return false
end

---Returns `error`.
---@param key string
---@param max number
---@param waitMs number
---@return string
local function failed(key, max, waitMs)
    local entry = fails[key] or { count = 0 }
    entry.count = entry.count + 1
    fails[key] = entry
    if entry.count < max then return "UI_SOCIAL_MSG_WRONG_PASSWORD" end
    entry.count = 0
    entry.blockedUntil = GetGameTimer() + waitMs
    return "UI_SOCIAL_MSG_TOO_MANY_ATTEMPTS"
end

---Remembered profiles of the account for the switcher.
---@param app string
---@param accountId number
---@return SocialLoginAccount[]
function SocialAccounts.list(app, accountId)
    ---@type table<integer, SocialLoginAccount>
    local list = {}
    for i, row in ipairs(SocialLogins.rowsOf(app, accountId)) do
        local item = SocialProfiles.toSummary(row) --@as SocialLoginAccount
        item.owned = row.account_id == accountId
        item.active = SocialApp.bool(row.active)
        list[i] = item
    end
    return list
end

---Signed-in profile row of the account (nil = signed out).
---@param app string
---@param accountId number
---@return SocialProfileRow?
function SocialAccounts.active(app, accountId)
    local id = SocialLogins.activeOf(app, accountId)
    return id and SocialProfiles.getById(app, id) or nil
end

---@param app string
---@param accountId number
---@param maxOwned number
---@return { profile: SocialProfileRow?, owned: boolean, accounts: SocialLoginAccount[], canCreate: boolean, limit: number, ban: SocialBan? }
function SocialAccounts.state(app, accountId, maxOwned)
    local profile = SocialAccounts.active(app, accountId)
    local ban = profile and SocialBans.get(app, profile.id) or nil
    return {
        profile = profile,
        owned = profile ~= nil and profile.account_id == accountId,
        accounts = SocialAccounts.list(app, accountId),
        canCreate = SocialProfiles.countByAccount(app, accountId) < maxOwned,
        limit = maxOwned,
        ban = ban and SocialBans.payload(ban) or nil,
    }
end

---New profile owned by the account, signed in right away.
---Returns `row`, `error`.
---@param app string
---@param accountId number
---@param data { handle: string, displayName: string, password: string, avatarUrl?: string, bio?: string }
---@param maxOwned number
---@return SocialProfileRow?, string?
function SocialAccounts.signup(app, accountId, data, maxOwned)
    if type(data) ~= "table" then return nil, "UI_SOCIAL_MSG_FAILED" end
    if SocialProfiles.countByAccount(app, accountId) >= maxOwned then return nil, "UI_SOCIAL_MSG_PROFILE_LIMIT" end
    local password = SocialLogins.cleanPassword(data.password)
    if not password then return nil, "UI_SOCIAL_MSG_PASSWORD_INVALID" end
    local row, err = SocialProfiles.create(app, accountId, {
        handle = data.handle,
        displayName = data.displayName,
        avatarUrl = data.avatarUrl,
        password = password,
    })
    if not row then return nil, err end
    if type(data.bio) == "string" and data.bio ~= "" then
        row = SocialProfiles.update(app, row.id, { bio = data.bio }) or row
    end
    SocialLogins.activate(app, accountId, row.id)
    return row
end

---Logs the account into a profile by handle (or its e-mail) and password; the owner never needs the password.
---`handle`: handle with or without @, or the profile e-mail.
---`key`: rate limit key (player source).
---Returns `row`, `error`.
---@param app string
---@param accountId number
---@param handle any
---@param password any
---@param key string
---@param opts? { attempts?: number, waitSeconds?: number }
---@return SocialProfileRow?, string?
function SocialAccounts.login(app, accountId, handle, password, key, opts)
    local limitKey = ("%s:%s"):format(app, key)
    if blocked(limitKey) then return nil, "UI_SOCIAL_MSG_TOO_MANY_ATTEMPTS" end
    local login = SocialApp.trim(handle)
    local row = nil
    if login and login:find("@", 2, true) then
        row = SocialProfiles.getByEmail(app, login:lower())
    elseif login then
        row = SocialProfiles.getByHandle(app, (login:gsub("^@", "")))
    end
    local max = math.max(1, math.floor(tonumber(opts and opts.attempts) or FAIL_MAX))
    local waitMs = math.max(1, tonumber(opts and opts.waitSeconds) or FAIL_WAIT_MS / 1000) * 1000
    if not row then return nil, failed(limitKey, max, waitMs) end
    if row.account_id ~= accountId and not SocialLogins.passwordMatches(row, password) then
        return nil, failed(limitKey, max, waitMs)
    end
    fails[limitKey] = nil
    SocialLogins.activate(app, accountId, row.id)
    return row
end

---Switches to a remembered profile.
---Returns `row`, `error`.
---@param app string
---@param accountId number
---@param profileId any
---@return SocialProfileRow?, string?
function SocialAccounts.switch(app, accountId, profileId)
    profileId = tonumber(profileId)
    if not profileId or not SocialLogins.isRemembered(app, accountId, profileId) then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
    local row = SocialProfiles.getById(app, profileId)
    if not row then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
    SocialLogins.activate(app, accountId, row.id)
    return row
end

---@param app string
---@param accountId number
function SocialAccounts.signOut(app, accountId)
    SocialLogins.deactivate(app, accountId)
end

---Removes a remembered profile from the switcher (owned profiles cannot be forgotten).
---@param app string
---@param accountId number
---@param profileId any
---@return boolean
function SocialAccounts.forget(app, accountId, profileId)
    profileId = tonumber(profileId)
    local row = profileId and SocialProfiles.getById(app, profileId)
    if not row or row.account_id == accountId then return false end
    SocialLogins.forget(app, accountId, profileId)
    return true
end

---Owner changes the password; every other account signed into the profile is dropped.
---Returns `dropped` (accounts that lost the profile, nil when refused), `error`.
---@param app string
---@param accountId number
---@param profileId number
---@param password any
---@return number[]?, string?
function SocialAccounts.setPassword(app, accountId, profileId, password)
    local row = SocialProfiles.getById(app, profileId)
    if not row or row.account_id ~= accountId then return nil, "UI_SOCIAL_MSG_OWNER_ONLY" end
    local clean = SocialLogins.cleanPassword(password)
    if not clean then return nil, "UI_SOCIAL_MSG_PASSWORD_INVALID" end
    SocialLogins.setPassword(app, profileId, clean)
    return SocialLogins.dropOthers(app, profileId, accountId)
end

---Owner deletes the profile for good (posts, follows, logins...).
---`password`: the profile password, asked again before deleting.
---Returns `ok`, `error`, `counterparts` (profiles whose counters changed).
---@param app string
---@param accountId number
---@param profileId number
---@param password any
---@return boolean, string?, number[]?
function SocialAccounts.delete(app, accountId, profileId, password)
    local row = SocialProfiles.getById(app, profileId)
    if not row or row.account_id ~= accountId then return false, "UI_SOCIAL_MSG_OWNER_ONLY" end
    if SocialLogins.hasPassword(row) and not SocialLogins.passwordMatches(row, password) then return false, "UI_SOCIAL_MSG_WRONG_PASSWORD" end
    local ok, counterparts = SocialProfiles.remove(app, profileId)
    if not ok then return false, "UI_SOCIAL_MSG_FAILED" end
    return true, nil, counterparts
end

AddEventHandler("playerDropped", function()
    local prefix = ":" .. tostring(source)
    for key in pairs(fails) do
        if key:sub(-#prefix) == prefix then fails[key] = nil end
    end
end)
