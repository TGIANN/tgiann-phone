local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone-lib/server/social/discovery'] = __tlua_m; ---Post search, hashtag pages, trends and who-to-follow suggestions.
local SocialProfiles = __tlua['tgiann-phone-lib/server/social/profiles'].SocialProfiles;

;
local SocialBlocks = __tlua['tgiann-phone-lib/server/social/blocks'].SocialBlocks;

local SocialApp = __tlua['tgiann-phone-lib/server/social/app'].SocialApp;
local SocialPosts = __tlua['tgiann-phone-lib/server/social/posts'].SocialPosts;

---@class SocialDiscovery
local SocialDiscovery = {} __tlua_m.SocialDiscovery = SocialDiscovery;

local TAG_MAX = 40
local TREND_LIMIT = 10
local SUGGESTION_LIMIT = 10

local function escapeLike(value)
    return (value:gsub("[\\%%_]", "\\%0"))
end

---Lowercase tag without the leading "#", nil when invalid.
function SocialDiscovery.cleanTag(value)
    local tag = SocialApp.trim(value)
    if not tag then return nil end
    tag = tag:gsub("^#", ""):lower()
    if tag == "" or #tag > TAG_MAX or not tag:match("^[%w_]+$") then return nil end
    return tag
end

---Posts, quotes and replies whose text contains the query, newest first.
---@param before any post id cursor
---@return SocialPost[] items
---@return boolean hasMore
function SocialDiscovery.searchPosts(app, viewerId, query, before)
    local params = { app, "%" .. escapeLike(query) .. "%" }
    local sql = SocialPosts.SELECT .. " WHERE p.app = ? AND p.deleted = 0 AND p.kind IN ('post', 'quote', 'reply') AND p.body LIKE ?"
    sql = SocialBlocks.apply(sql, params, app, viewerId)
    sql = __tlua['tgiann-phone-lib/server/social/bans'].SocialBans.apply(sql, params, app)
    sql = SocialPosts.before(sql, params, "p.id", before)
    params[#params + 1] = SocialPosts.PAGE_SIZE + 1
    return SocialPosts.page(app, MySQL.query.await(sql .. " ORDER BY p.id DESC LIMIT ?", params) or {}, viewerId)
end

---Live posts carrying the tag.
---@param tag string clean tag
function SocialDiscovery.tagCount(app, tag)
    return MySQL.scalar.await([[
        SELECT COUNT(*) FROM tgiann_phone_social_hashtags h
        JOIN tgiann_phone_social_posts p ON p.app = h.app AND p.id = h.post_id AND p.deleted = 0
        WHERE h.app = ? AND h.tag = ?
    ]], { app, tag }) or 0
end

---Posts carrying the tag, newest first.
---@param tag string clean tag
---@param before any post id cursor
---@return SocialPost[] items
---@return boolean hasMore
function SocialDiscovery.hashtag(app, viewerId, tag, before)
    local params = { app, tag }
    local sql = SocialPosts.SELECT .. [[
        JOIN tgiann_phone_social_hashtags h ON h.app = p.app AND h.post_id = p.id
        WHERE p.app = ? AND h.tag = ? AND p.deleted = 0
    ]]
    sql = SocialBlocks.apply(sql, params, app, viewerId)
    sql = __tlua['tgiann-phone-lib/server/social/bans'].SocialBans.apply(sql, params, app)
    sql = SocialPosts.before(sql, params, "p.id", before)
    params[#params + 1] = SocialPosts.PAGE_SIZE + 1
    return SocialPosts.page(app, MySQL.query.await(sql .. " ORDER BY p.id DESC LIMIT ?", params) or {}, viewerId)
end

---Most used tags of the last days.
function SocialDiscovery.trends(app, days)
    local since = SocialApp.now() - math.max(1, tonumber(days) or 7) * 86400000
    local rows = MySQL.query.await([[
        SELECT h.tag, COUNT(*) AS c FROM tgiann_phone_social_hashtags h
        JOIN tgiann_phone_social_posts p ON p.app = h.app AND p.id = h.post_id AND p.deleted = 0
        WHERE h.app = ? AND h.created_at > ?
        GROUP BY h.tag ORDER BY c DESC LIMIT ?
    ]], { app, since, TREND_LIMIT }) or {}
    local list = {}
    for i, row in ipairs(rows) do list[i] = { tag = row.tag, count = row.c } end
    return list
end

---Most followed profiles the viewer does not follow yet (blocked pairs left out).
function SocialDiscovery.suggestions(app, viewerId)
    local params = { app, viewerId or 0, app, viewerId or 0 }
    local sql = [[
        SELECT pr.* FROM tgiann_phone_social_profiles pr
        WHERE pr.app = ? AND pr.id <> ?
        AND pr.id NOT IN (SELECT followee_id FROM tgiann_phone_social_follows WHERE app = ? AND follower_id = ?)
    ]]
    sql = SocialBlocks.apply(sql, params, app, viewerId, "pr.id")
    sql = __tlua['tgiann-phone-lib/server/social/bans'].SocialBans.apply(sql, params, app, "pr.id")
    params[#params + 1] = SUGGESTION_LIMIT
    local rows = MySQL.query.await(sql .. " ORDER BY pr.followers_count DESC, pr.id DESC LIMIT ?", params) or {}
    local list = {}
    for i, row in ipairs(rows) do list[i] = SocialProfiles.toSummary(row) end
    return list
end
-- built from discovery.tlua by cfx-lua-ls
