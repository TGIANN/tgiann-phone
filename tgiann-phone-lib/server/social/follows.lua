---Follow graph between social profiles; keeps the profile counters in sync.

---@class (exact) SocialFollows
---@field isFollowing fun(app: string, followerId: number, followeeId: number):boolean
---@field follow fun(app: string, followerId: number, followeeId: number):boolean, string?, boolean?
---@field remove fun(app: string, followerId: number, followeeId: number)
---@field unfollow fun(app: string, followerId: number, followeeId: number):boolean, string?
---@field followers fun(app: string, id: number, viewerId: number?, offset: any):SocialFollowItem[], boolean
---@field following fun(app: string, id: number, viewerId: number?, offset: any):SocialFollowItem[], boolean
---@field followersAmong fun(app: string, followeeId: number, profileIds: number[]):number[]
SocialFollows = {} --@as SocialFollows

local PAGE_SIZE = 25
local COOLDOWN = 1000

---"app:profileId" -> GetGameTimer of the last follow change.
---@type table<string, number>
local lastChange = {}

---@param app string
---@param followerId number
---@return boolean
local function coolingDown(app, followerId)
    local key = app .. ":" .. followerId
    local time = GetGameTimer()
    if lastChange[key] and time - lastChange[key] < COOLDOWN then return true end
    lastChange[key] = time
    return false
end

---@param app string
---@param followerId number
---@param followeeId number
---@param delta 1|-1
local function bumpCounters(app, followerId, followeeId, delta)
    MySQL.update.await(
        "UPDATE tgiann_phone_social_profiles SET following_count = GREATEST(following_count + ?, 0) WHERE app = ? AND id = ?",
        { delta, app, followerId }
    )
    MySQL.update.await(
        "UPDATE tgiann_phone_social_profiles SET followers_count = GREATEST(followers_count + ?, 0) WHERE app = ? AND id = ?",
        { delta, app, followeeId }
    )
end

---@param app string
---@param followerId number
---@param followeeId number
---@return boolean
function SocialFollows.isFollowing(app, followerId, followeeId)
    return MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_social_follows WHERE app = ? AND follower_id = ? AND followee_id = ?",
        { app, followerId, followeeId }
    ) ~= nil
end

---Returns `ok`, `error`, `added` (false when the follow already existed).
---@param app string
---@param followerId number
---@param followeeId number
---@return boolean, string?, boolean?
function SocialFollows.follow(app, followerId, followeeId)
    if followerId == followeeId then return false, "UI_SOCIAL_MSG_FAILED" end
    if not SocialProfiles.getById(app, followeeId) then return false, "UI_SOCIAL_MSG_NOT_FOUND" end
    if SocialBlocks.eitherBlocked(app, followerId, followeeId) then return false, "UI_SOCIAL_MSG_BLOCKED" end
    if coolingDown(app, followerId) then return false, "UI_SOCIAL_MSG_COOLDOWN" end
    local affected = MySQL.update.await(
        "INSERT IGNORE INTO tgiann_phone_social_follows (app, follower_id, followee_id, created_at) VALUES (?, ?, ?, ?)",
        { app, followerId, followeeId, SocialApp.now() }
    )
    local added = affected ~= nil and affected > 0
    if added then bumpCounters(app, followerId, followeeId, 1) end
    return true, nil, added
end

---Removes a follow without the rate limit (blocks).
---@param app string
---@param followerId number
---@param followeeId number
function SocialFollows.remove(app, followerId, followeeId)
    local affected = MySQL.update.await(
        "DELETE FROM tgiann_phone_social_follows WHERE app = ? AND follower_id = ? AND followee_id = ?",
        { app, followerId, followeeId }
    )
    if affected and affected > 0 then bumpCounters(app, followerId, followeeId, -1) end
end

---Returns `ok`, `error`.
---@param app string
---@param followerId number
---@param followeeId number
---@return boolean, string?
function SocialFollows.unfollow(app, followerId, followeeId)
    if coolingDown(app, followerId) then return false, "UI_SOCIAL_MSG_COOLDOWN" end
    SocialFollows.remove(app, followerId, followeeId)
    return true
end

---`joinColumn`: follows column holding the listed profile.
---`whereColumn`: follows column holding the profile whose list it is.
---Returns `items`, `hasMore`.
---@param app string
---@param joinColumn string
---@param whereColumn string
---@param id number
---@param viewerId number?
---@param offset any
---@return SocialFollowItem[], boolean
local function page(app, joinColumn, whereColumn, id, viewerId, offset)
    local params = { app, viewerId or 0, app, app, id }
    local sql = ([[
        SELECT p.*, EXISTS(
            SELECT 1 FROM tgiann_phone_social_follows v WHERE v.app = ? AND v.follower_id = ? AND v.followee_id = p.id
        ) AS viewer_following
        FROM tgiann_phone_social_follows f
        JOIN tgiann_phone_social_profiles p ON p.app = ? AND p.id = f.%s
        WHERE f.app = ? AND f.%s = ?
    ]]):format(joinColumn, whereColumn)
    sql = SocialBlocks.apply(sql, params, app, viewerId, "p.id")
    sql = SocialBans.apply(sql, params, app, "p.id")
    params[#params + 1] = PAGE_SIZE + 1
    params[#params + 1] = math.max(0, math.floor(tonumber(offset) or 0))
    local rows = MySQL.query.await(sql .. " ORDER BY f.created_at DESC LIMIT ? OFFSET ?", params) or {}
    local hasMore = #rows > PAGE_SIZE
    ---@type table<integer, SocialFollowItem>
    local items = {}
    for i = 1, math.min(#rows, PAGE_SIZE) do
        local item = SocialProfiles.toSummary(rows[i]) --@as SocialFollowItem
        item.following = SocialApp.bool(rows[i].viewer_following)
        items[i] = item
    end
    return items, hasMore
end

---Returns `items`, `hasMore`.
---@param app string
---@param id number
---@param viewerId number?
---@param offset any
---@return SocialFollowItem[], boolean
function SocialFollows.followers(app, id, viewerId, offset)
    return page(app, "follower_id", "followee_id", id, viewerId, offset)
end

---Returns `items`, `hasMore`.
---@param app string
---@param id number
---@param viewerId number?
---@param offset any
---@return SocialFollowItem[], boolean
function SocialFollows.following(app, id, viewerId, offset)
    return page(app, "followee_id", "follower_id", id, viewerId, offset)
end

---Followers of the profile among the given profile ids (online pushes).
---@param app string
---@param followeeId number
---@param profileIds number[]
---@return number[]
function SocialFollows.followersAmong(app, followeeId, profileIds)
    if #profileIds == 0 then return {} end
    local params = { app, followeeId }
    for _, id in ipairs(profileIds) do params[#params + 1] = id end
    local rows = MySQL.query.await(
        ("SELECT follower_id FROM tgiann_phone_social_follows WHERE app = ? AND followee_id = ? AND follower_id IN (%s)"):format(SocialApp.placeholders(#profileIds)),
        params
    ) or {}
    local list = {}
    for i, row in ipairs(rows) do list[i] = row.follower_id end
    return list
end
