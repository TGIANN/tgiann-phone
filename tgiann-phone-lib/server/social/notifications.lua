---In-app social notifications (likes, replies, reposts, quotes, mentions, follows).

---@class (exact) SocialNotifications
---@field add fun(app: string, receiverId: number, kind: SocialNotificationKind, actorId: number, postId?: number):number?
---@field list fun(app: string, profileId: number, before: any):SocialNotification[], boolean
---@field get fun(app: string, profileId: number, id: number):SocialNotification?
---@field unread fun(app: string, profileId: number):number
---@field markSeen fun(app: string, profileId: number)
---@field clear fun(app: string, profileId: number)
SocialNotifications = {} --@as SocialNotifications

local PAGE_SIZE = 20
local DEDUPED = { like = true, repost = true, follow = true }

local SELECT_NOTIF = [[
    SELECT n.id AS notif_id, n.kind AS notif_kind, n.post_id AS notif_post_id, n.seen AS notif_seen,
        n.created_at AS notif_created_at, a.*
    FROM tgiann_phone_social_notifications n
    JOIN tgiann_phone_social_profiles a ON a.app = n.app AND a.id = n.actor_id
    LEFT JOIN tgiann_phone_social_posts p ON p.app = n.app AND p.id = n.post_id
    WHERE n.app = ? AND n.profile_id = ? AND (n.post_id IS NULL OR p.deleted = 0)
]]

---Stores a notification; nil when skipped (self or duplicate).
---Returns `id`.
---@param app string
---@param receiverId number
---@param kind SocialNotificationKind
---@param actorId number
---@param postId? number
---@return number?
function SocialNotifications.add(app, receiverId, kind, actorId, postId)
    if receiverId == actorId then return nil end
    if DEDUPED[kind] then
        local exists = MySQL.scalar.await(
            "SELECT 1 FROM tgiann_phone_social_notifications WHERE app = ? AND profile_id = ? AND kind = ? AND actor_id = ? AND COALESCE(post_id, 0) = ? LIMIT 1",
            { app, receiverId, kind, actorId, postId or 0 }
        )
        if exists then return nil end
    end
    return MySQL.insert.await(
        "INSERT INTO tgiann_phone_social_notifications (app, profile_id, kind, actor_id, post_id, created_at) VALUES (?, ?, ?, ?, NULLIF(?, 0), ?)",
        { app, receiverId, kind, actorId, postId or 0, SocialApp.now() }
    )
end

---@param app string
---@param profileId number
---@param rows table<string, any>[]
---@return SocialNotification[]
local function toItems(app, profileId, rows)
    ---@type number[], table<number, true>
    local postIds, seen = {}, {}
    for _, row in ipairs(rows) do
        local id = row.notif_post_id
        if id and not seen[id] then
            seen[id] = true
            postIds[#postIds + 1] = id
        end
    end
    local posts = SocialPosts.byIds(app, postIds, profileId)
    local items = {}
    for _, row in ipairs(rows) do
        local post = row.notif_post_id and posts[row.notif_post_id] or nil
        if not row.notif_post_id or post then
            items[#items + 1] = {
                id = row.notif_id,
                kind = row.notif_kind,
                actor = SocialProfiles.toSummary(row),
                post = post,
                createdAt = row.notif_created_at,
                seen = SocialApp.bool(row.notif_seen),
            }
        end
    end
    return items
end

---Newest first.
---`before`: notification id cursor.
---Returns `items`, `hasMore`.
---@param app string
---@param profileId number
---@param before any
---@return SocialNotification[], boolean
function SocialNotifications.list(app, profileId, before)
    local params = { app, profileId }
    local sql = SocialBlocks.apply(SELECT_NOTIF, params, app, profileId, "n.actor_id")
    sql = SocialBans.apply(sql, params, app, "n.actor_id")
    local cursor = SocialPosts.cursor(before)
    if cursor then
        sql = sql .. " AND n.id < ?"
        params[#params + 1] = cursor
    end
    params[#params + 1] = PAGE_SIZE + 1
    local rows = MySQL.query.await(sql .. " ORDER BY n.id DESC LIMIT ?", params) or {}
    local hasMore = #rows > PAGE_SIZE
    if hasMore then rows[#rows] = nil end
    return toItems(app, profileId, rows), hasMore
end

---@param app string
---@param profileId number
---@param id number
---@return SocialNotification?
function SocialNotifications.get(app, profileId, id)
    local rows = MySQL.query.await(SELECT_NOTIF .. " AND n.id = ?", { app, profileId, id }) or {}
    return toItems(app, profileId, rows)[1]
end

---@param app string
---@param profileId number
---@return number
function SocialNotifications.unread(app, profileId)
    return MySQL.scalar.await(
        "SELECT COUNT(*) FROM tgiann_phone_social_notifications WHERE app = ? AND profile_id = ? AND seen = 0",
        { app, profileId }
    ) or 0
end

---@param app string
---@param profileId number
function SocialNotifications.markSeen(app, profileId)
    MySQL.update.await(
        "UPDATE tgiann_phone_social_notifications SET seen = 1 WHERE app = ? AND profile_id = ? AND seen = 0",
        { app, profileId }
    )
end

---@param app string
---@param profileId number
function SocialNotifications.clear(app, profileId)
    MySQL.update.await("DELETE FROM tgiann_phone_social_notifications WHERE app = ? AND profile_id = ?", { app, profileId })
end
