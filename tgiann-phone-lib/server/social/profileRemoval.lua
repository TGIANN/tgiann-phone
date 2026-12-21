---Permanent removal of a social profile and everything that points at it.

local POSTS = "tgiann_phone_social_posts"
local AFFECTED_MAX = 200

---Counter drop on the posts the removed profile's live posts / reactions pointed at.
---`column`: counter column on the target post.
---`source`: subquery returning (target id, amount).
---@param app string
---@param id number
---@param column string
---@param source string
---@return table
local function dropCounter(app, id, column, source)
    return {
        query = ("UPDATE %s t JOIN (%s) x ON x.target = t.id SET t.%s = GREATEST(t.%s - x.amount, 0) WHERE t.app = ?"):format(POSTS, source, column, column),
        values = { app, id, app },
    }
end

---`column`: parent_id / quote_id.
---@param kind string
---@param column string
---@return string
local function ownKind(kind, column)
    return ("SELECT %s AS target, COUNT(*) AS amount FROM %s WHERE app = ? AND profile_id = ? AND deleted = 0 AND kind = '%s' AND %s IS NOT NULL GROUP BY %s")
        :format(column, POSTS, kind, column, column)
end

---@param kind string
---@return string
local function ownReaction(kind)
    return ("SELECT post_id AS target, COUNT(*) AS amount FROM tgiann_phone_social_reactions WHERE app = ? AND profile_id = ? AND kind = '%s' GROUP BY post_id")
        :format(kind)
end

---Profiles whose follower / following counters change when `id` goes away.
---@param app string
---@param id number
---@return number[]
local function followCounterparts(app, id)
    local rows = MySQL.query.await(
        "SELECT followee_id AS id FROM tgiann_phone_social_follows WHERE app = ? AND follower_id = ? UNION SELECT follower_id AS id FROM tgiann_phone_social_follows WHERE app = ? AND followee_id = ?",
        { app, id, app, id }
    ) or {}
    local ids = {}
    for i, row in ipairs(rows) do ids[i] = row.id end
    return ids
end

---Live posts of other profiles whose counters the profile's posts / likes / bookmarks feed.
---@param app string
---@param id number
---@return number[]
local function affectedPosts(app, id)
    local rows = MySQL.query.await(([[
        SELECT x.target FROM (
            SELECT parent_id AS target FROM %s WHERE app = ? AND profile_id = ? AND deleted = 0 AND kind = 'reply' AND parent_id IS NOT NULL
            UNION SELECT quote_id FROM %s WHERE app = ? AND profile_id = ? AND deleted = 0 AND kind IN ('quote', 'repost') AND quote_id IS NOT NULL
            UNION SELECT post_id FROM tgiann_phone_social_reactions WHERE app = ? AND profile_id = ? AND kind IN ('like', 'bookmark')
        ) x JOIN %s t ON t.id = x.target AND t.app = ? AND t.deleted = 0 AND t.profile_id <> ?
        LIMIT %d
    ]]):format(POSTS, POSTS, POSTS, AFFECTED_MAX), { app, id, app, id, app, id, app, id }) or {}
    local ids = {}
    for i, row in ipairs(rows) do ids[i] = row.target end
    return ids
end

SocialProfileRemoval = {}

---Soft deletes every post, drops follows (fixing the other side's counters), reactions, votes, blocks,
---DM requests, the ban, notifications, hashtag / mention rows, then the profile row. Conversations stay.
---Returns `ok`, `counterparts` (profiles whose follow counters changed), `affected` (posts whose counters changed (capped)).
---@param app string
---@param id number
---@return boolean, number[], number[]
function SocialProfileRemoval.remove(app, id)
    local counterparts = followCounterparts(app, id)
    local affected = affectedPosts(app, id)
    local byProfile = { app, id }
    local ownPosts = ("SELECT id FROM %s WHERE app = ? AND profile_id = ?"):format(POSTS)
    -- open reports the profile filed: nobody could see them any more (the admin lists join the reporter)
    local filed = {}
    for _, row in ipairs(MySQL.query.await("SELECT id FROM tgiann_phone_social_reports WHERE app = ? AND reporter_id = ? AND status = 'open'", byProfile) or {}) do
        filed[#filed + 1] = row.id
    end
    local ok = MySQL.transaction.await({
        dropCounter(app, id, "reply_count", ownKind("reply", "parent_id")),
        dropCounter(app, id, "quote_count", ownKind("quote", "quote_id")),
        dropCounter(app, id, "repost_count", ownKind("repost", "quote_id")),
        dropCounter(app, id, "like_count", ownReaction("like")),
        dropCounter(app, id, "bookmark_count", ownReaction("bookmark")),
        { query = ("UPDATE %s SET deleted = 1 WHERE app = ? AND profile_id = ? AND deleted = 0"):format(POSTS), values = byProfile },
        {
            query = "UPDATE tgiann_phone_social_profiles p JOIN tgiann_phone_social_follows f ON f.app = p.app AND f.followee_id = p.id SET p.followers_count = GREATEST(p.followers_count - 1, 0) WHERE f.app = ? AND f.follower_id = ?",
            values = byProfile,
        },
        {
            query = "UPDATE tgiann_phone_social_profiles p JOIN tgiann_phone_social_follows f ON f.app = p.app AND f.follower_id = p.id SET p.following_count = GREATEST(p.following_count - 1, 0) WHERE f.app = ? AND f.followee_id = ?",
            values = byProfile,
        },
        { query = "DELETE FROM tgiann_phone_social_follows WHERE app = ? AND (follower_id = ? OR followee_id = ?)", values = { app, id, id } },
        { query = ("DELETE FROM tgiann_phone_social_reactions WHERE app = ? AND (profile_id = ? OR post_id IN (%s))"):format(ownPosts), values = { app, id, app, id } },
        { query = ("DELETE FROM tgiann_phone_social_poll_votes WHERE app = ? AND (profile_id = ? OR post_id IN (%s))"):format(ownPosts), values = { app, id, app, id } },
        { query = ("DELETE FROM tgiann_phone_social_hashtags WHERE app = ? AND post_id IN (%s)"):format(ownPosts), values = { app, app, id } },
        { query = ("DELETE FROM tgiann_phone_social_mentions WHERE app = ? AND (profile_id = ? OR post_id IN (%s))"):format(ownPosts), values = { app, id, app, id } },
        { query = ("DELETE FROM tgiann_phone_social_notifications WHERE app = ? AND (profile_id = ? OR actor_id = ? OR post_id IN (%s))"):format(ownPosts), values = { app, id, id, app, id } },
        { query = "DELETE FROM tgiann_phone_social_blocks WHERE app = ? AND (blocker_id = ? OR blocked_id = ?)", values = { app, id, id } },
        { query = "DELETE FROM tgiann_phone_social_dm_requests WHERE app = ? AND (owner_id = ? OR other_id = ?)", values = { app, id, id } },
        { query = "DELETE FROM tgiann_phone_social_bans WHERE app = ? AND profile_id = ?", values = byProfile },
        {
            query = "UPDATE tgiann_phone_social_reports SET status = 'dismissed', resolved_at = ?, resolved_by = 'profile removed' WHERE app = ? AND reporter_id = ? AND status = 'open'",
            values = { SocialApp.now(), app, id },
        },
        { query = "DELETE FROM tgiann_phone_social_profiles WHERE app = ? AND id = ?", values = byProfile },
    })
    if ok ~= true then return false, {}, {} end
    if #filed > 0 then TriggerEvent("tgiann-phone-lib:social:reports", app, { closed = filed }) end
    TriggerEvent("tgiann-phone:hook:socialProfileRemoved", app, id)
    return true, counterparts, affected
end

---Counter drop on the posts that the listed posts of one kind pointed at.
---`column`: counter column on the target post.
---`target`: parent_id / quote_id.
---@param app string
---@param ids number[]
---@param column string
---@param kind string
---@param target string
---@return table
local function dropFor(app, ids, column, kind, target)
    local values = { app }
    for _, postId in ipairs(ids) do values[#values + 1] = postId end
    values[#values + 1] = app
    return {
        query = ("UPDATE %s t JOIN (SELECT %s AS target, COUNT(*) AS amount FROM %s WHERE app = ? AND id IN (%s) AND kind = '%s' AND %s IS NOT NULL GROUP BY %s) x ON x.target = t.id SET t.%s = GREATEST(t.%s - x.amount, 0) WHERE t.app = ?")
            :format(POSTS, target, POSTS, SocialApp.placeholders(#ids), kind, target, target, column, column),
        values = values,
    }
end

---Moderator purge: soft deletes the newest `max` live posts of the profile in one transaction,
---fixing the reply / quote / repost counters they fed and the profile's post count.
---Returns `rows` (the deleted rows).
---@param app string
---@param id number
---@param max number
---@return { id: number, kind: SocialPostKind, parent_id: number?, quote_id: number? }[]
function SocialProfileRemoval.purgePosts(app, id, max)
    local rows = MySQL.query.await(
        ("SELECT id, kind, parent_id, quote_id FROM %s WHERE app = ? AND profile_id = ? AND deleted = 0 ORDER BY id DESC LIMIT %d"):format(POSTS, max),
        { app, id }
    ) or {}
    if #rows == 0 then return rows end
    ---@type number[]
    local ids = {}
    for i, row in ipairs(rows) do ids[i] = row.id end
    local byIds = { app }
    for _, postId in ipairs(ids) do byIds[#byIds + 1] = postId end
    local ok = MySQL.transaction.await({
        dropFor(app, ids, "reply_count", "reply", "parent_id"),
        dropFor(app, ids, "quote_count", "quote", "quote_id"),
        dropFor(app, ids, "repost_count", "repost", "quote_id"),
        { query = ("UPDATE %s SET deleted = 1 WHERE app = ? AND id IN (%s)"):format(POSTS, SocialApp.placeholders(#ids)), values = byIds },
        { query = "UPDATE tgiann_phone_social_profiles SET posts_count = GREATEST(posts_count - ?, 0) WHERE app = ? AND id = ?", values = { #ids, app, id } },
    })
    if ok ~= true then return {} end
    for _, row in ipairs(rows) do
        TriggerEvent("tgiann-phone:hook:socialPostDeleted", app, row.id)
    end
    return rows
end
