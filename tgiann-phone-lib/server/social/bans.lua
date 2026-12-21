---Account bans. A banned profile is locked out of the app and hidden from feeds, search and lists.

---@class (exact) SocialBans
---@field set fun(app: string, profileId: number, opts: { reason?: string, days?: number, by: string }):boolean
---@field lift fun(app: string, profileId: number):boolean
---@field get fun(app: string, profileId: number?):SocialBanRow?
---@field getMany fun(app: string, profileIds: number[]):table<number, SocialBanRow>
---@field isBanned fun(app: string, profileId: number?):boolean
---@field payload fun(row: SocialBanRow):SocialBan
---@field exclusion fun(app: string, column?: string):string, any[]
---@field apply fun(sql: string, params: any[], app: string, column?: string):string
SocialBans = {} --@as SocialBans

local DAY = 86400000
local REASON_MAX = 200

---@param app string
---@param profileId number
---@param opts { reason?: string, days?: number, by: string }
---@return boolean
function SocialBans.set(app, profileId, opts)
    local now = SocialApp.now()
    local reason = SocialApp.trim(opts.reason)
    if reason == "" then reason = nil end
    if reason and (SocialApp.length(reason) or REASON_MAX + 1) > REASON_MAX then return false end
    local untilAt = opts.days and now + math.floor(opts.days) * DAY or nil
    MySQL.update.await(
        [[INSERT INTO tgiann_phone_social_bans (app, profile_id, reason, banned_by, banned_at, `until`) VALUES (?, ?, NULLIF(?, ''), ?, ?, NULLIF(?, 0))
        ON DUPLICATE KEY UPDATE reason = VALUES(reason), banned_by = VALUES(banned_by), banned_at = VALUES(banned_at), `until` = VALUES(`until`)]],
        { app, profileId, reason or "", tostring(opts.by):sub(1, 60), now, untilAt or 0 }
    )
    TriggerEvent("tgiann-phone:hook:socialProfileBanned", app, profileId)
    return true
end

---Returns `lifted`.
---@param app string
---@param profileId number
---@return boolean
function SocialBans.lift(app, profileId)
    local affected = MySQL.update.await("DELETE FROM tgiann_phone_social_bans WHERE app = ? AND profile_id = ?", { app, profileId })
    return affected ~= nil and affected > 0
end

---Active ban row; an expired row is deleted and counts as not banned.
---@param app string
---@param profileId number?
---@return SocialBanRow?
function SocialBans.get(app, profileId)
    if not profileId then return nil end
    local row = MySQL.single.await(
        "SELECT reason, banned_by, banned_at, `until` AS until_at FROM tgiann_phone_social_bans WHERE app = ? AND profile_id = ?",
        { app, profileId }
    )
    if not row then return nil end
    local untilAt = tonumber(row.until_at)
    if untilAt and untilAt <= SocialApp.now() then
        MySQL.update.await("DELETE FROM tgiann_phone_social_bans WHERE app = ? AND profile_id = ? AND `until` = ?", { app, profileId, untilAt })
        return nil
    end
    return row
end

---Active ban rows of several profiles in one query (admin report pages); expired rows count as not banned.
---Returns `profile` (id -> row).
---@param app string
---@param profileIds number[]
---@return table<number, SocialBanRow>
function SocialBans.getMany(app, profileIds)
    ---@type table<number, SocialBanRow>
    local out = {}
    if #profileIds == 0 then return out end
    local rows = MySQL.query.await(
        "SELECT profile_id, reason, banned_by, banned_at, `until` AS until_at FROM tgiann_phone_social_bans WHERE app = ? AND profile_id IN (?) AND (`until` IS NULL OR `until` > ?)",
        { app, profileIds, SocialApp.now() }
    ) or {}
    for _, row in ipairs(rows) do out[row.profile_id] = row end
    return out
end

---@param app string
---@param profileId number?
---@return boolean
function SocialBans.isBanned(app, profileId)
    return SocialBans.get(app, profileId) ~= nil
end

---@param row SocialBanRow
---@return SocialBan
function SocialBans.payload(row)
    local untilAt = tonumber(row.until_at)
    return { reason = row.reason, bannedAt = tonumber(row.banned_at) or 0, ["until"] = untilAt, permanent = untilAt == nil }
end

---SQL fragment hiding banned profiles.
---`column`: profile id column, "p.profile_id" by default.
---Returns `sql`, `params`.
---@param app string
---@param column? string
---@return string, any[]
function SocialBans.exclusion(app, column)
    local sql = (" AND %s NOT IN (SELECT profile_id FROM tgiann_phone_social_bans WHERE app = ? AND (`until` IS NULL OR `until` > ?))")
        :format(column or "p.profile_id")
    return sql, { app, SocialApp.now() }
end

---Appends the exclusion to a query being built.
---@param sql string
---@param params any[]
---@param app string
---@param column? string
---@return string
function SocialBans.apply(sql, params, app, column)
    local fragment, extra = SocialBans.exclusion(app, column)
    for _, value in ipairs(extra) do params[#params + 1] = value end
    return sql .. fragment
end
