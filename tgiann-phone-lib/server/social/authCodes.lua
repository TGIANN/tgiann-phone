---One-time 6 digit e-mail codes of the social apps (sign up, password reset, e-mail change). They stay on the
---server, the player only sees them inside the mail. A new code kills the older ones of the same purpose.

---@class (exact) SocialAuthCodes
---@field settings fun(app: string):{ ttl: number, maxTries: number, resend: number, maxPerHour: number }
---@field latest fun(app: string, purpose: SocialAuthPurpose, address: string):SocialAuthCodeRow?
---@field isLive fun(row: SocialAuthCodeRow):boolean
---@field waitFor fun(app: string, purpose: SocialAuthPurpose, address: string):number
---@field issue fun(app: string, purpose: SocialAuthPurpose, address: string, profileId: number?, payload: table?):string?, number, number?
---@field discard fun(id: number)
---@field setPayload fun(id: number, payload: table)
---@field verify fun(app: string, purpose: SocialAuthPurpose, address: string, value: any, match?: fun(row: SocialAuthCodeRow):boolean):SocialAuthCodeRow?, string?, number?
SocialAuthCodes = {} --@as SocialAuthCodes

local CODES = "tgiann_phone_social_codes"
local HOUR = 3600000

---Code rules of an app: its `authSettings` hook, else the lib defaults.
---@param app string
---@return { ttl: number, maxTries: number, resend: number, maxPerHour: number }
function SocialAuthCodes.settings(app)
    local instance = SocialApp.get(app)
    local hook = instance and instance.hooks.authSettings
    local cfg = hook and hook() or config.socialAuth or {}
    return {
        ttl = math.max(1, tonumber(cfg.codeTtlMinutes) or 10) * 60000,
        maxTries = math.max(1, math.floor(tonumber(cfg.maxTries) or 5)),
        resend = math.max(0, tonumber(cfg.resendSeconds) or 60) * 1000,
        maxPerHour = math.max(1, math.floor(tonumber(cfg.maxPerHour) or 5)),
    }
end

---@param row table?
---@return SocialAuthCodeRow?
local function decode(row)
    if not row then return nil end
    row.expires_at = tonumber(row.expires_at) or 0
    row.created_at = tonumber(row.created_at) or 0
    row.tries = tonumber(row.tries) or 0
    row.payload = type(row.payload) == "string" and json.decode(row.payload) or nil
    return row
end

---Newest code of the address for one purpose (dead ones included).
---@param app string
---@param purpose SocialAuthPurpose
---@param address string
---@return SocialAuthCodeRow?
function SocialAuthCodes.latest(app, purpose, address)
    return decode(MySQL.single.await(("SELECT * FROM %s WHERE app = ? AND purpose = ? AND address = ? ORDER BY id DESC LIMIT 1"):format(CODES), { app, purpose, address }))
end

---@param row SocialAuthCodeRow
---@return boolean
function SocialAuthCodes.isLive(row)
    return row.expires_at > SocialApp.now()
end

---Seconds until another code may go to the address (resend cooldown and the hourly cap), 0 = now.
---@param app string
---@param purpose SocialAuthPurpose
---@param address string
---@return number
function SocialAuthCodes.waitFor(app, purpose, address)
    local now, cfg = SocialApp.now(), SocialAuthCodes.settings(app)
    local wait = 0
    local last = tonumber(MySQL.scalar.await(("SELECT MAX(created_at) FROM %s WHERE app = ? AND purpose = ? AND address = ?"):format(CODES), { app, purpose, address }))
    if last then wait = last + cfg.resend - now end
    local rows = MySQL.query.await(
        ("SELECT created_at FROM %s WHERE app = ? AND address = ? AND created_at > ? ORDER BY created_at DESC LIMIT ?"):format(CODES),
        { app, address, now - HOUR, cfg.maxPerHour }
    ) or {}
    if #rows >= cfg.maxPerHour then wait = math.max(wait, (tonumber(rows[#rows].created_at) or now) + HOUR - now) end
    return math.max(0, math.ceil(wait / 1000))
end

---Stores a fresh code unless the address has to wait.
---Returns `code` (nil while the address has to wait), `wait` (seconds before the next code may be sent), `id`.
---@param app string
---@param purpose SocialAuthPurpose
---@param address string
---@param profileId number?
---@param payload table?
---@return string?, number, number?
function SocialAuthCodes.issue(app, purpose, address, profileId, payload)
    local wait = SocialAuthCodes.waitFor(app, purpose, address)
    if wait > 0 then return nil, wait end
    local now, cfg = SocialApp.now(), SocialAuthCodes.settings(app)
    MySQL.update.await(("DELETE FROM %s WHERE created_at < ?"):format(CODES), { now - math.max(HOUR, cfg.ttl) })
    MySQL.update.await(("UPDATE %s SET expires_at = 0 WHERE app = ? AND purpose = ? AND address = ? AND expires_at > 0"):format(CODES), { app, purpose, address })
    local code = ("%06d"):format(math.random(0, 999999))
    local id = MySQL.insert.await(
        ("INSERT INTO %s (app, purpose, address, profile_id, code, tries, payload, created_at, expires_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)"):format(CODES),
        { app, purpose, address, profileId, code, payload and json.encode(payload) or nil, now, now + cfg.ttl }
    )
    if not id then return nil, 0 end
    return code, SocialAuthCodes.waitFor(app, purpose, address), id
end

---Removes a code whose mail could not be sent, so it does not hold the cooldown.
---@param id number
function SocialAuthCodes.discard(id)
    MySQL.update.await(("DELETE FROM %s WHERE id = ?"):format(CODES), { id })
end

---@param id number
---@param payload table
function SocialAuthCodes.setPayload(id, payload)
    MySQL.update.await(("UPDATE %s SET payload = ? WHERE id = ?"):format(CODES), { json.encode(payload), id })
end

---@param value any
---@return string?
local function typedCode(value)
    if type(value) == "number" then value = ("%06d"):format(math.floor(value)) end
    if type(value) ~= "string" then return nil end
    value = value:gsub("%s", "")
    return value:match("^%d%d%d%d%d%d$")
end

---Checks a typed code. Every try (right or wrong) spends one of maxTries, the right one consumes the code.
---A row that `match` rejects counts as missing.
---`value`: typed code.
---Returns `row` (the consumed code), `error`, `triesLeft`.
---@param app string
---@param purpose SocialAuthPurpose
---@param address string
---@param value any
---@param match? fun(row: SocialAuthCodeRow):boolean
---@return SocialAuthCodeRow?, string?, number?
function SocialAuthCodes.verify(app, purpose, address, value, match)
    local row = SocialAuthCodes.latest(app, purpose, address)
    if not row or (match and not match(row)) or not SocialAuthCodes.isLive(row) then return nil, "UI_SOCIAL_MSG_CODE_EXPIRED" end
    local cfg, now = SocialAuthCodes.settings(app), SocialApp.now()
    if row.tries >= cfg.maxTries then return nil, "UI_SOCIAL_MSG_CODE_TOO_MANY", 0 end
    local claimed = MySQL.update.await(
        ("UPDATE %s SET tries = tries + 1 WHERE id = ? AND tries < ? AND expires_at > ?"):format(CODES),
        { row.id, cfg.maxTries, now }
    )
    if (tonumber(claimed) or 0) < 1 then return nil, "UI_SOCIAL_MSG_CODE_TOO_MANY", 0 end
    local left = cfg.maxTries - (row.tries + 1)
    if typedCode(value) ~= row.code then
        if left <= 0 then return nil, "UI_SOCIAL_MSG_CODE_TOO_MANY", 0 end
        return nil, "UI_SOCIAL_MSG_CODE_WRONG", left
    end
    local consumed = MySQL.update.await(("UPDATE %s SET expires_at = 0 WHERE id = ? AND expires_at > ?"):format(CODES), { row.id, now })
    if (tonumber(consumed) or 0) < 1 then return nil, "UI_SOCIAL_MSG_CODE_EXPIRED" end
    return row
end
