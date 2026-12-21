---Social sign-ins: which profile each phone account uses (one active per app) and the profiles it
---remembers for a quick switch. The owner (profiles.account_id) always keeps a row; any other account
---gets one by logging in with the profile password.

---@class (exact) SocialLogins
---@field activeOf fun(app: string, accountId: number):number?
---@field accountsOf fun(app: string, profileId: number):number[]
---@field rowsOf fun(app: string, accountId: number):(SocialProfileRow|{ active: number })[]
---@field isRemembered fun(app: string, accountId: number, profileId: number):boolean
---@field activate fun(app: string, accountId: number, profileId: number)
---@field deactivate fun(app: string, accountId: number)
---@field forget fun(app: string, accountId: number, profileId: number)
---@field dropOthers fun(app: string, profileId: number, ownerAccountId: number):number[]
---@field dropProfile fun(app: string, profileId: number):number[]
---@field countOthers fun(app: string, profileId: number, ownerAccountId: number):number
---@field cleanPassword fun(value: any):string?
---@field hasPassword fun(row: SocialProfileRow):boolean
---@field passwordMatches fun(row: SocialProfileRow, password: any):boolean
---@field setPassword fun(app: string, profileId: number, password: string?)
SocialLogins = {} --@as SocialLogins

local LOGINS = "tgiann_phone_social_logins"
local PROFILES = "tgiann_phone_social_profiles"
local PASSWORD_MIN, PASSWORD_MAX = 4, 40
local LIST_MAX = 10

---app -> account id -> active profile id (false = signed out).
---@type table<string, table<number, number|false>>
local activeCache = {}
---app -> profile ids whose owner row is known to exist.
---@type table<string, table<number, true>>
local seeded = {}

---@param app string
---@return table<number, number|false>
local function cacheOf(app)
    activeCache[app] = activeCache[app] or {}
    return activeCache[app]
end

---@param app string
---@return table<number, true>
local function seededOf(app)
    seeded[app] = seeded[app] or {}
    return seeded[app]
end

---Owner row for profiles that have none yet; `signed_out` decides whether it starts active.
---@param app string
---@param column "account_id"|"id"
---@param value number
local function seedOwner(app, column, value)
    MySQL.insert.await(
        ("INSERT IGNORE INTO %s (app, account_id, profile_id, active, created_at, used_at) SELECT app, account_id, id, IF(signed_out = 1, 0, 1), created_at, created_at FROM %s WHERE app = ? AND %s = ?")
            :format(LOGINS, PROFILES, column),
        { app, value }
    )
end

---@param app string
---@param profileId number
local function seedProfile(app, profileId)
    local done = seededOf(app)
    if done[profileId] then return end
    seedOwner(app, "id", profileId)
    done[profileId] = true
end

---Profile the account is signed into (cached).
---@param app string
---@param accountId number
---@return number?
function SocialLogins.activeOf(app, accountId)
    local cache = cacheOf(app)
    local cached = cache[accountId]
    if cached ~= nil then return cached or nil end
    seedOwner(app, "account_id", accountId)
    local id = MySQL.scalar.await(("SELECT profile_id FROM %s WHERE app = ? AND account_id = ? AND active = 1 ORDER BY used_at DESC LIMIT 1"):format(LOGINS), { app, accountId })
    cache[accountId] = id or false
    return id
end

---Accounts signed into the profile right now.
---@param app string
---@param profileId number
---@return number[]
function SocialLogins.accountsOf(app, profileId)
    seedProfile(app, profileId)
    local rows = MySQL.query.await(("SELECT account_id FROM %s WHERE app = ? AND profile_id = ? AND active = 1"):format(LOGINS), { app, profileId }) or {}
    local list = {}
    for i, row in ipairs(rows) do list[i] = row.account_id end
    return list
end

---Remembered profiles of the account (profile columns plus `active`), the active one first.
---@param app string
---@param accountId number
---@return (SocialProfileRow|{ active: number })[]
function SocialLogins.rowsOf(app, accountId)
    SocialLogins.activeOf(app, accountId)
    return MySQL.query.await(
        ("SELECT p.*, l.active FROM %s l JOIN %s p ON p.app = l.app AND p.id = l.profile_id WHERE l.app = ? AND l.account_id = ? ORDER BY l.active DESC, l.used_at DESC LIMIT %d")
            :format(LOGINS, PROFILES, LIST_MAX),
        { app, accountId }
    ) or {}
end

---@param app string
---@param accountId number
---@param profileId number
---@return boolean
function SocialLogins.isRemembered(app, accountId, profileId)
    SocialLogins.activeOf(app, accountId)
    return MySQL.scalar.await(("SELECT 1 FROM %s WHERE app = ? AND account_id = ? AND profile_id = ?"):format(LOGINS), { app, accountId, profileId }) ~= nil
end

---Signs the account into the profile (remembered from now on); every other profile of the account goes inactive.
---@param app string
---@param accountId number
---@param profileId number
function SocialLogins.activate(app, accountId, profileId)
    local now = SocialApp.now()
    MySQL.transaction.await({
        { query = ("UPDATE %s SET active = 0 WHERE app = ? AND account_id = ?"):format(LOGINS), values = { app, accountId } },
        {
            query = ("INSERT INTO %s (app, account_id, profile_id, active, created_at, used_at) VALUES (?, ?, ?, 1, ?, ?) ON DUPLICATE KEY UPDATE active = 1, used_at = VALUES(used_at)"):format(LOGINS),
            values = { app, accountId, profileId, now, now },
        },
    })
    seededOf(app)[profileId] = true
    cacheOf(app)[accountId] = profileId
end

---Signs the account out; the profile stays remembered.
---@param app string
---@param accountId number
function SocialLogins.deactivate(app, accountId)
    MySQL.update.await(("UPDATE %s SET active = 0 WHERE app = ? AND account_id = ?"):format(LOGINS), { app, accountId })
    cacheOf(app)[accountId] = false
end

---Removes a remembered profile from the account.
---@param app string
---@param accountId number
---@param profileId number
function SocialLogins.forget(app, accountId, profileId)
    MySQL.update.await(("DELETE FROM %s WHERE app = ? AND account_id = ? AND profile_id = ?"):format(LOGINS), { app, accountId, profileId })
    local cache = cacheOf(app)
    if cache[accountId] == profileId then cache[accountId] = false end
end

---`where`: extra condition.
---Returns `accounts` (that were signed into the profile).
---@param app string
---@param profileId number
---@param where string
---@param values any[]
---@return number[]
local function drop(app, profileId, where, values)
    local params = { app, profileId }
    for _, value in ipairs(values) do params[#params + 1] = value end
    local rows = MySQL.query.await(("SELECT account_id, active FROM %s WHERE app = ? AND profile_id = ?%s"):format(LOGINS, where), params) or {}
    MySQL.update.await(("DELETE FROM %s WHERE app = ? AND profile_id = ?%s"):format(LOGINS, where), params)
    local cache, signedIn = cacheOf(app), {}
    for _, row in ipairs(rows) do
        if cache[row.account_id] == profileId then cache[row.account_id] = false end
        if SocialApp.bool(row.active) then signedIn[#signedIn + 1] = row.account_id end
    end
    return signedIn
end

---Every account but the owner loses the profile (password change / reset).
---Returns `accounts` (that were signed into it).
---@param app string
---@param profileId number
---@param ownerAccountId number
---@return number[]
function SocialLogins.dropOthers(app, profileId, ownerAccountId)
    seedProfile(app, profileId)
    return drop(app, profileId, " AND account_id <> ?", { ownerAccountId })
end

---Every login of a removed profile.
---Returns `accounts` (that were signed into it).
---@param app string
---@param profileId number
---@return number[]
function SocialLogins.dropProfile(app, profileId)
    seededOf(app)[profileId] = nil
    return drop(app, profileId, "", {})
end

---Accounts other than the owner that remember the profile.
---@param app string
---@param profileId number
---@param ownerAccountId number
---@return number
function SocialLogins.countOthers(app, profileId, ownerAccountId)
    return tonumber(MySQL.scalar.await(("SELECT COUNT(*) FROM %s WHERE app = ? AND profile_id = ? AND account_id <> ?"):format(LOGINS), { app, profileId, ownerAccountId })) or 0
end

---Valid new password (4-40 characters, no spaces).
---@param value any
---@return string?
function SocialLogins.cleanPassword(value)
    if type(value) ~= "string" or value:find("%s") then return nil end
    local length = SocialApp.length(value)
    if not length or length < PASSWORD_MIN or length > PASSWORD_MAX then return nil end
    return value
end

---@param row SocialProfileRow
---@return boolean
function SocialLogins.hasPassword(row)
    return type(row.password) == "string" and row.password ~= ""
end

---@param row SocialProfileRow
---@param password any
---@return boolean
function SocialLogins.passwordMatches(row, password)
    return SocialLogins.hasPassword(row) and type(password) == "string" and row.password == password
end

---`password`: nil clears it.
---@param app string
---@param profileId number
---@param password string?
function SocialLogins.setPassword(app, profileId, password)
    if password then
        MySQL.update.await(("UPDATE %s SET password = ? WHERE app = ? AND id = ?"):format(PROFILES), { password, app, profileId })
    else
        MySQL.update.await(("UPDATE %s SET password = NULL WHERE app = ? AND id = ?"):format(PROFILES), { app, profileId })
    end
end
