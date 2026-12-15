local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone-lib/server/social/accounts'] = __tlua_m; ---Account flows every social app shares: sign up with a password, log in to any profile with its
---password, switch between remembered profiles, sign out, forget, change the password, delete.
---`accountId` is whatever the consumer owns accounts by (phone account id, lib owner id of a character).
local SocialProfiles = __tlua['tgiann-phone-lib/server/social/profiles'].SocialProfiles;

local SocialBans = __tlua['tgiann-phone-lib/server/social/bans'].SocialBans;

local SocialApp = __tlua['tgiann-phone-lib/server/social/app'].SocialApp;
local SocialLogins = __tlua['tgiann-phone-lib/server/social/logins'].SocialLogins;

---@class SocialAccounts
local SocialAccounts = {} __tlua_m.SocialAccounts = SocialAccounts;

local FAIL_MAX = 5
local FAIL_WAIT_MS = 60000

---key -> { count, blockedUntil }
local fails = {}

local function blocked(key)
    local entry = fails[key]
    if not entry or not entry.blockedUntil then return false end
    if GetGameTimer() < entry.blockedUntil then return true end
    fails[key] = nil
    return false
end

---@return string error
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
function SocialAccounts.list(app, accountId)
    local list = {}
    for i, row in ipairs(SocialLogins.rowsOf(app, accountId)) do
        local item = SocialProfiles.toSummary(row) --[[@as SocialLoginAccount]]
        item.owned = row.account_id == accountId
        item.active = SocialApp.bool(row.active)
        list[i] = item
    end
    return list
end

---Signed-in profile row of the account (nil = signed out).
function SocialAccounts.active(app, accountId)
    local id = SocialLogins.activeOf(app, accountId)
    return id and SocialProfiles.getById(app, id) or nil
end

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
---@return SocialProfileRow? row
---@return string? error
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
---@param handle any handle with or without @, or the profile e-mail
---@param key string rate limit key (player source)
---@return SocialProfileRow? row
---@return string? error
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
---@return SocialProfileRow? row
---@return string? error
function SocialAccounts.switch(app, accountId, profileId)
    profileId = tonumber(profileId)
    if not profileId or not SocialLogins.isRemembered(app, accountId, profileId) then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
    local row = SocialProfiles.getById(app, profileId)
    if not row then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
    SocialLogins.activate(app, accountId, row.id)
    return row
end

function SocialAccounts.signOut(app, accountId)
    SocialLogins.deactivate(app, accountId)
end

---Removes a remembered profile from the switcher (owned profiles cannot be forgotten).
function SocialAccounts.forget(app, accountId, profileId)
    profileId = tonumber(profileId)
    local row = profileId and SocialProfiles.getById(app, profileId)
    if not row or row.account_id == accountId then return false end
    SocialLogins.forget(app, accountId, profileId)
    return true
end

---Owner changes the password; every other account signed into the profile is dropped.
---@return number[]? dropped accounts that lost the profile, nil when refused
---@return string? error
function SocialAccounts.setPassword(app, accountId, profileId, password)
    local row = SocialProfiles.getById(app, profileId)
    if not row or row.account_id ~= accountId then return nil, "UI_SOCIAL_MSG_OWNER_ONLY" end
    local clean = SocialLogins.cleanPassword(password)
    if not clean then return nil, "UI_SOCIAL_MSG_PASSWORD_INVALID" end
    SocialLogins.setPassword(app, profileId, clean)
    return SocialLogins.dropOthers(app, profileId, accountId)
end

---Owner deletes the profile for good (posts, follows, logins...).
---@param password any the profile password, asked again before deleting
---@return boolean ok
---@return string? error
---@return number[]? counterparts profiles whose counters changed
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
-- built from accounts.tlua by cfx-lua-ls
