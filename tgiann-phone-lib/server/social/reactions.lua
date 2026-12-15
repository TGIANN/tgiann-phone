local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone-lib/server/social/reactions'] = __tlua_m; ---Likes and bookmarks on posts; keeps the post counters in sync.
local SocialApp = __tlua['tgiann-phone-lib/server/social/app'].SocialApp;
local SocialPosts = __tlua['tgiann-phone-lib/server/social/posts'].SocialPosts;

---@class SocialReactions
local SocialReactions = {} __tlua_m.SocialReactions = SocialReactions;

local COLUMNS = { like = "like_count", bookmark = "bookmark_count" }

function SocialReactions.has(app, profileId, postId, kind)
    return MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_social_reactions WHERE app = ? AND post_id = ? AND profile_id = ? AND kind = ?",
        { app, postId, profileId, kind }
    ) ~= nil
end

---Idempotent set.
---@return boolean? on nil when the post does not exist
---@return number count counter after the change
---@return boolean changed
function SocialReactions.set(app, profileId, postId, kind, on)
    local column = COLUMNS[kind]
    local row = column and SocialPosts.getRow(app, postId)
    if not row then return nil, 0, false end
    local affected
    if on then
        affected = MySQL.update.await(
            "INSERT IGNORE INTO tgiann_phone_social_reactions (app, post_id, profile_id, kind, created_at) VALUES (?, ?, ?, ?, ?)",
            { app, row.id, profileId, kind, SocialApp.now() }
        )
    else
        affected = MySQL.update.await(
            "DELETE FROM tgiann_phone_social_reactions WHERE app = ? AND post_id = ? AND profile_id = ? AND kind = ?",
            { app, row.id, profileId, kind }
        )
    end
    local changed = affected ~= nil and affected > 0
    if changed then SocialPosts.bump(app, column, row.id, on and 1 or -1) end
    local counts = SocialPosts.countsOf(app, { row.id })[row.id]
    return on, counts and counts[kind == "like" and "likes" or "bookmarks"] or 0, changed
end

---@return boolean? on
---@return number count
---@return boolean changed
function SocialReactions.toggle(app, profileId, postId, kind)
    return SocialReactions.set(app, profileId, postId, kind, not SocialReactions.has(app, profileId, postId, kind))
end
-- built from reactions.tlua by cfx-lua-ls
