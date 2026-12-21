---Blocks between social profiles. A block cuts the follows both ways and declines pending DM requests.

---@class (exact) SocialBlocks
---@field isBlocked fun(app: string, blockerId: number, blockedId: number):boolean
---@field eitherBlocked fun(app: string, a: number, b: number):boolean
---@field set fun(app: string, blockerId: number, blockedId: number, on: boolean):boolean, string?
---@field listOf fun(app: string, blockerId: number):SocialProfileSummary[]
---@field exclusion fun(app: string, viewerId: number, column?: string):string, any[]
---@field apply fun(sql: string, params: any[], app: string, viewerId: number?, column?: string):string
SocialBlocks = {} --@as SocialBlocks

local LIST_LIMIT = 200

---@param app string
---@param blockerId number
---@param blockedId number
---@return boolean
function SocialBlocks.isBlocked(app, blockerId, blockedId)
    return MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_social_blocks WHERE app = ? AND blocker_id = ? AND blocked_id = ?",
        { app, blockerId, blockedId }
    ) ~= nil
end

---@param app string
---@param a number
---@param b number
---@return boolean
function SocialBlocks.eitherBlocked(app, a, b)
    if not a or not b then return false end
    return MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_social_blocks WHERE app = ? AND ((blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)) LIMIT 1",
        { app, a, b, b, a }
    ) ~= nil
end

---Returns `ok`, `error`.
---@param app string
---@param blockerId number
---@param blockedId number
---@param on boolean
---@return boolean, string?
function SocialBlocks.set(app, blockerId, blockedId, on)
    if blockerId == blockedId then return false, "UI_SOCIAL_MSG_FAILED" end
    if not SocialProfiles.getById(app, blockedId) then return false, "UI_SOCIAL_MSG_NOT_FOUND" end
    if not on then
        MySQL.update.await(
            "DELETE FROM tgiann_phone_social_blocks WHERE app = ? AND blocker_id = ? AND blocked_id = ?",
            { app, blockerId, blockedId }
        )
        return true
    end
    MySQL.update.await(
        "INSERT IGNORE INTO tgiann_phone_social_blocks (app, blocker_id, blocked_id, created_at) VALUES (?, ?, ?, ?)",
        { app, blockerId, blockedId, SocialApp.now() }
    )
    SocialFollows.remove(app, blockerId, blockedId)
    SocialFollows.remove(app, blockedId, blockerId)
    MySQL.update.await(
        "UPDATE tgiann_phone_social_dm_requests SET status = 'declined' WHERE app = ? AND status = 'pending' AND ((owner_id = ? AND other_id = ?) OR (owner_id = ? AND other_id = ?))",
        { app, blockerId, blockedId, blockedId, blockerId }
    )
    return true
end

---Profiles the blocker blocked, newest block first.
---@param app string
---@param blockerId number
---@return SocialProfileSummary[]
function SocialBlocks.listOf(app, blockerId)
    local rows = MySQL.query.await([[
        SELECT p.* FROM tgiann_phone_social_blocks b
        JOIN tgiann_phone_social_profiles p ON p.app = b.app AND p.id = b.blocked_id
        WHERE b.app = ? AND b.blocker_id = ?
        ORDER BY b.created_at DESC LIMIT ?
    ]], { app, blockerId, LIST_LIMIT }) or {}
    ---@type table<integer, SocialProfileSummary>
    local list = {}
    for i, row in ipairs(rows) do list[i] = SocialProfiles.toSummary(row) end
    return list
end

---SQL fragment hiding profiles blocked either way by the viewer.
---`column`: profile id column, "p.profile_id" by default.
---Returns `sql`, `params`.
---@param app string
---@param viewerId number
---@param column? string
---@return string, any[]
function SocialBlocks.exclusion(app, viewerId, column)
    column = column or "p.profile_id"
    local sql = ([[
        AND %s NOT IN (SELECT blocked_id FROM tgiann_phone_social_blocks WHERE app = ? AND blocker_id = ?)
        AND %s NOT IN (SELECT blocker_id FROM tgiann_phone_social_blocks WHERE app = ? AND blocked_id = ?)
    ]]):format(column, column)
    return sql, { app, viewerId, app, viewerId }
end

---Appends the exclusion to a query being built; no-op without a viewer.
---@param sql string
---@param params any[]
---@param app string
---@param viewerId number?
---@param column? string
---@return string
function SocialBlocks.apply(sql, params, app, viewerId, column)
    if not viewerId then return sql end
    local fragment, extra = SocialBlocks.exclusion(app, viewerId, column)
    for _, value in ipairs(extra) do params[#params + 1] = value end
    return sql .. fragment
end
