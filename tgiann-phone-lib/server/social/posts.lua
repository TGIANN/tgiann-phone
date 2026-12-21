---Social posts: create, read, feeds, soft delete. Hashtags and mentions are indexed on create.

---@class (exact) SocialPosts
---@field SELECT string
---@field PAGE_SIZE integer
---@field page fun(app: string, rows: SocialPostRow[], viewerId: number?):SocialPost[], boolean
---@field before fun(sql: string, params: any[], column: string, before: any):string
---@field getRow fun(app: string, id: number):SocialPostRow?
---@field toPayload fun(row: SocialPostRow, viewerId: number?):SocialPost
---@field cursor fun(value: any):integer?
---@field getRowAny fun(app: string, id: number):SocialPostRow?
---@field getRowsAny fun(app: string, ids: number[]):table<number, SocialPostRow>
---@field get fun(app: string, id: number, viewerId: number?):SocialPost?
---@field byIds fun(app: string, ids: number[], viewerId: number?):table<number, SocialPost>
---@field listByProfile fun(app: string, profileId: number, viewerId: number?, before: any):SocialPost[], boolean
---@field feed fun(app: string, viewerId: number?, mode: "foryou"|"following", before: any):SocialPost[], boolean
---@field replies fun(app: string, parentId: number, viewerId: number?, after: any):SocialPost[], boolean
---@field reacted fun(app: string, profileId: number, kind: "bookmark"|"like", before: any):SocialPost[], boolean
---@field countsOf fun(app: string, ids: number[]):table<number, SocialPostCounts>
---@field addViews fun(app: string, profileId: number, ids: number[]):number[]
---@field repostOf fun(app: string, profileId: number, postId: number):number?
---@field bump fun(app: string, column: string, id: number?, delta: integer)
---@field create fun(app: string, profileId: number, data: SocialCreateInput):SocialPost?, string?
---@field delete fun(app: string, id: number, byProfileId: number):SocialPostRow?, string?
---@field adminDelete fun(app: string, id: number):SocialPostRow?
---@field edit fun(app: string, id: number, byProfileId: number, body: any):SocialPost?, string?
SocialPosts = {} --@as SocialPosts

local PAGE_SIZE = 20
local TAG_MAX = 40
local MENTION_MAX = 10
local KINDS = { post = true, reply = true, quote = true, repost = true }
local POLL_KINDS = { post = true, quote = true }
local COUNT_COLUMNS = {
    likes = "like_count",
    replies = "reply_count",
    reposts = "repost_count",
    quotes = "quote_count",
    views = "view_count",
    bookmarks = "bookmark_count",
}

local SELECT_POST = [[
    SELECT p.*, a.handle AS author_handle, a.display_name AS author_display_name, a.avatar_url AS author_avatar_url,
        a.verified AS author_verified, a.premium_until AS author_premium_until, a.premium_admin AS author_premium_admin,
        a.premium_auto AS author_premium_auto, a.premium_lifetime AS author_premium_lifetime, a.badge_government AS author_badge_government,
        a.badge_business AS author_badge_business, a.badge_pref AS author_badge_pref,
        CASE WHEN par.deleted = 0 THEN pa.handle ELSE NULL END AS parent_handle
    FROM tgiann_phone_social_posts p
    JOIN tgiann_phone_social_profiles a ON a.app = p.app AND a.id = p.profile_id
    LEFT JOIN tgiann_phone_social_posts par ON par.app = p.app AND par.id = p.parent_id
    LEFT JOIN tgiann_phone_social_profiles pa ON pa.app = par.app AND pa.id = par.profile_id
]]

SocialPosts.SELECT = SELECT_POST
SocialPosts.PAGE_SIZE = PAGE_SIZE

---"app:profileId" -> GetGameTimer of the last post.
---@type table<string, number>
local lastPost = {}

---@param raw string?
---@return string[]
local function decodeMedia(raw)
    if type(raw) ~= "string" or raw == "" then return {} end
    local list = json.decode(raw)
    return type(list) == "table" and list or {}
end

---@param row SocialPostRow
---@return SocialProfileSummary
local function authorOf(row)
    if row.author_handle then
        return SocialProfiles.toSummary({
            id = row.profile_id,
            app = row.app,
            handle = row.author_handle,
            display_name = row.author_display_name,
            avatar_url = row.author_avatar_url,
            verified = row.author_verified,
            premium_until = row.author_premium_until,
            premium_admin = row.author_premium_admin,
            premium_auto = row.author_premium_auto,
            premium_lifetime = row.author_premium_lifetime,
            badge_government = row.author_badge_government,
            badge_business = row.author_badge_business,
            badge_pref = row.author_badge_pref,
        })
    end
    local profile = SocialProfiles.getById(row.app, row.profile_id)
    return profile and SocialProfiles.toSummary(profile) or { id = row.profile_id, handle = "", displayName = "", avatarUrl = nil, verified = false, premium = false, badges = {} }
end

---`extra`: params placed before the ids.
---@param ids number[]
---@param extra any[]
---@return any[]
local function withIds(ids, extra)
    local params = {}
    for _, value in ipairs(extra) do params[#params + 1] = value end
    for _, id in ipairs(ids) do params[#params + 1] = id end
    return params
end

---Mentioned profile summaries keyed by post id.
---@param app string
---@param postIds number[]
---@return table<number, SocialProfileSummary[]>
local function mentionsOf(app, postIds)
    ---@type table<number, SocialProfileSummary[]>
    local map = {}
    if #postIds == 0 then return map end
    local rows = MySQL.query.await(
        ([[
            SELECT m.post_id AS mention_post_id, pr.* FROM tgiann_phone_social_mentions m
            JOIN tgiann_phone_social_profiles pr ON pr.app = ? AND pr.id = m.profile_id
            WHERE m.app = ? AND m.post_id IN (%s)
        ]]):format(SocialApp.placeholders(#postIds)),
        withIds(postIds, { app, app })
    ) or {}
    for _, row in ipairs(rows) do
        local list = map[row.mention_post_id] or {}
        list[#list + 1] = SocialProfiles.toSummary(row)
        map[row.mention_post_id] = list
    end
    return map
end

---Liked / bookmarked / reposted flags of the viewer keyed by post id.
---@param app string
---@param postIds number[]
---@param viewerId number?
---@return table<number, SocialViewerFlags>
local function viewerFlags(app, postIds, viewerId)
    ---@type table<number, SocialViewerFlags>
    local map = {}
    if not viewerId or #postIds == 0 then return map end
    local holders = SocialApp.placeholders(#postIds)
    local params = withIds(postIds, { app, viewerId })
    params[#params + 1] = app
    params[#params + 1] = viewerId
    for _, id in ipairs(postIds) do params[#params + 1] = id end
    local rows = MySQL.query.await(
        ([[
            SELECT post_id, kind FROM tgiann_phone_social_reactions WHERE app = ? AND profile_id = ? AND post_id IN (%s)
            UNION ALL
            SELECT quote_id AS post_id, 'repost' AS kind FROM tgiann_phone_social_posts
            WHERE app = ? AND profile_id = ? AND kind = 'repost' AND deleted = 0 AND quote_id IN (%s)
        ]]):format(holders, holders),
        params
    ) or {}
    for _, row in ipairs(rows) do
        local flags = map[row.post_id] or { liked = false, reposted = false, bookmarked = false }
        if row.kind == "like" then flags.liked = true end
        if row.kind == "bookmark" then flags.bookmarked = true end
        if row.kind == "repost" then flags.reposted = true end
        map[row.post_id] = flags
    end
    return map
end

---Live quoted/reposted originals keyed by id.
---@param app string
---@param rows SocialPostRow[]
---@return table<number, SocialPostRow>
local function quotesOf(app, rows)
    ---@type table<number, SocialPostRow>, number[], table<number, true>
    local map, ids, seen = {}, {}, {}
    for _, row in ipairs(rows) do
        local id = row.quote_id
        if id and (row.kind == "quote" or row.kind == "repost") and not seen[id] then
            seen[id] = true
            ids[#ids + 1] = id
        end
    end
    if #ids == 0 then return map end
    local quoted = MySQL.query.await(
        SELECT_POST .. (" WHERE p.app = ? AND p.deleted = 0 AND p.id IN (%s)"):format(SocialApp.placeholders(#ids)),
        withIds(ids, { app })
    ) or {}
    for _, row in ipairs(quoted) do map[row.id] = row end
    return map
end

---@param row SocialPostRow
---@param ctx SocialPostContext
---@param quote? SocialPost
---@return SocialPost
local function build(row, ctx, quote)
    local replyTo = nil
    if row.kind == "reply" and row.parent_id then
        replyTo = { id = row.parent_id, handle = row.parent_handle or "" }
    end
    return {
        id = row.id,
        kind = row.kind,
        author = authorOf(row),
        body = row.body,
        media = decodeMedia(row.media),
        createdAt = row.created_at,
        editedAt = row.edited_at,
        editCount = row.edit_count or 0,
        parentId = row.parent_id,
        replyTo = replyTo,
        quote = quote,
        poll = ctx.polls[row.id],
        counts = {
            likes = row.like_count,
            replies = row.reply_count,
            reposts = row.repost_count,
            quotes = row.quote_count,
            views = row.view_count,
            bookmarks = row.bookmark_count,
        },
        viewer = ctx.flags[row.id] or { liked = false, reposted = false, bookmarked = false },
        mentions = ctx.mentions[row.id] or {},
    }
end

---Payloads for a list of rows with every batch loader run once over the rows and their quoted posts.
---@param app string
---@param rows SocialPostRow[]
---@param viewerId number?
---@return SocialPost[]
local function payloads(app, rows, viewerId)
    if #rows == 0 then return {} end
    local quotes = quotesOf(app, rows)
    ---@type SocialPostRow[], number[]
    local all, ids = {}, {}
    for _, row in ipairs(rows) do
        all[#all + 1] = row
        ids[#ids + 1] = row.id
    end
    for id, row in pairs(quotes) do
        all[#all + 1] = row
        ids[#ids + 1] = id
    end
    local ctx = {
        mentions = mentionsOf(app, ids),
        flags = viewerFlags(app, ids, viewerId),
        polls = SocialPolls.payloadsOf(app, all, viewerId),
    }
    ---@type table<integer, SocialPost>
    local items = {}
    for i, row in ipairs(rows) do
        local quoteRow = row.quote_id and (row.kind == "quote" or row.kind == "repost") and quotes[row.quote_id] or nil
        items[i] = build(row, ctx, quoteRow and build(quoteRow, ctx, nil) or nil)
    end
    return items
end

---@param row SocialPostRow
---@param viewerId number?
---@return SocialPost
function SocialPosts.toPayload(row, viewerId)
    return payloads(row.app, { row }, viewerId)[1]
end

---Returns `items`, `hasMore`.
---@param app string
---@param rows SocialPostRow[]
---@param viewerId number?
---@return SocialPost[], boolean
local function toPage(app, rows, viewerId)
    local hasMore = #rows > PAGE_SIZE
    if hasMore then rows[#rows] = nil end
    return payloads(app, rows, viewerId), hasMore
end
SocialPosts.page = toPage

---Positive integer cursor or nil.
---@param value any
---@return integer?
function SocialPosts.cursor(value)
    local number = tonumber(value)
    if not number or number < 1 then return nil end
    return math.floor(number)
end

---@param sql string
---@param params any[]
---@param column string
---@param before any
---@return string
local function beforeClause(sql, params, column, before)
    local cursor = SocialPosts.cursor(before)
    if not cursor then return sql end
    params[#params + 1] = cursor
    return sql .. (" AND %s < ?"):format(column)
end
SocialPosts.before = beforeClause

---@param app string
---@param id number
---@return SocialPostRow?
local function getRow(app, id)
    return MySQL.single.await(SELECT_POST .. " WHERE p.app = ? AND p.id = ? AND p.deleted = 0", { app, id })
end
SocialPosts.getRow = getRow

---Row by id, deleted or not.
---@param app string
---@param id number
---@return SocialPostRow?
function SocialPosts.getRowAny(app, id)
    return MySQL.single.await(SELECT_POST .. " WHERE p.app = ? AND p.id = ?", { app, id })
end

---Rows by id, deleted or not, in one query (admin report pages).
---Returns `id` (-> row).
---@param app string
---@param ids number[]
---@return table<number, SocialPostRow>
function SocialPosts.getRowsAny(app, ids)
    ---@type table<number, SocialPostRow>
    local out = {}
    if #ids == 0 then return out end
    for _, row in ipairs(MySQL.query.await(SELECT_POST .. " WHERE p.app = ? AND p.id IN (?)", { app, ids }) or {}) do
        out[row.id] = row
    end
    return out
end

---@param app string
---@param id number
---@param viewerId number?
---@return SocialPost?
function SocialPosts.get(app, id, viewerId)
    local row = getRow(app, tonumber(id) or 0)
    return row and SocialPosts.toPayload(row, viewerId) or nil
end

---Live posts keyed by id.
---@param app string
---@param ids number[]
---@param viewerId number?
---@return table<number, SocialPost>
function SocialPosts.byIds(app, ids, viewerId)
    ---@type table<number, SocialPost>
    local map = {}
    if #ids == 0 then return map end
    local rows = MySQL.query.await(
        SELECT_POST .. (" WHERE p.app = ? AND p.deleted = 0 AND p.id IN (%s)"):format(SocialApp.placeholders(#ids)),
        withIds(ids, { app })
    ) or {}
    for _, post in ipairs(payloads(app, rows, viewerId)) do map[post.id] = post end
    return map
end

---Every kind the profile wrote, newest first.
---`before`: post id cursor.
---Returns `items`, `hasMore`.
---@param app string
---@param profileId number
---@param viewerId number?
---@param before any
---@return SocialPost[], boolean
function SocialPosts.listByProfile(app, profileId, viewerId, before)
    local params = { app, profileId }
    local sql = SELECT_POST .. " WHERE p.app = ? AND p.profile_id = ? AND p.deleted = 0"
    if viewerId ~= profileId then sql = SocialBlocks.apply(sql, params, app, viewerId) end
    sql = SocialBans.apply(sql, params, app)
    sql = beforeClause(sql, params, "p.id", before)
    params[#params + 1] = PAGE_SIZE + 1
    return toPage(app, MySQL.query.await(sql .. " ORDER BY p.id DESC LIMIT ?", params) or {}, viewerId)
end

---`before`: post id cursor.
---Returns `items`, `hasMore`.
---@param app string
---@param viewerId number?
---@param mode "foryou"|"following"
---@param before any
---@return SocialPost[], boolean
function SocialPosts.feed(app, viewerId, mode, before)
    local params, sql
    if mode == "following" then
        if not viewerId then return {}, false end
        params = { app, viewerId, app, viewerId }
        sql = SELECT_POST .. [[
            WHERE p.app = ? AND p.deleted = 0 AND p.kind IN ('post', 'quote')
            AND (p.profile_id = ? OR p.profile_id IN (SELECT followee_id FROM tgiann_phone_social_follows WHERE app = ? AND follower_id = ?))
        ]]
    else
        params = { app }
        sql = SELECT_POST .. " WHERE p.app = ? AND p.deleted = 0 AND p.kind IN ('post', 'quote')"
    end
    sql = SocialBlocks.apply(sql, params, app, viewerId)
    sql = SocialBans.apply(sql, params, app)
    sql = beforeClause(sql, params, "p.id", before)
    params[#params + 1] = PAGE_SIZE + 1
    return toPage(app, MySQL.query.await(sql .. " ORDER BY p.id DESC LIMIT ?", params) or {}, viewerId)
end

---@param target any[]
---@param source any[]
local function append(target, source)
    for _, value in ipairs(source) do target[#target + 1] = value end
end

---Highlight flag (1/0) of the author of a post, deleted posts included.
---@param app string
---@param id number
---@return integer?
local function authorHighlightOf(app, id)
    local premium, params = SocialProfiles.highlightSql(app, "a")
    local sqlParams = {}
    append(sqlParams, params)
    append(sqlParams, { app, id })
    local value = MySQL.scalar.await(
        ("SELECT %s FROM tgiann_phone_social_posts p JOIN tgiann_phone_social_profiles a ON a.app = p.app AND a.id = p.profile_id WHERE p.app = ? AND p.id = ?"):format(premium),
        sqlParams
    )
    return value ~= nil and (tonumber(value) == 1 and 1 or 0) or nil
end

---Replies of a post: authors whose plan highlights replies first, then oldest first. The `after` reply id is a keyset cursor over (highlight, id).
---`after`: reply id cursor.
---Returns `items`, `hasMore`.
---@param app string
---@param parentId number
---@param viewerId number?
---@param after any
---@return SocialPost[], boolean
function SocialPosts.replies(app, parentId, viewerId, after)
    local params = { app, parentId }
    local sql = SocialBlocks.apply(SELECT_POST .. " WHERE p.app = ? AND p.parent_id = ? AND p.kind = 'reply' AND p.deleted = 0", params, app, viewerId)
    sql = SocialBans.apply(sql, params, app)
    local cursor = SocialPosts.cursor(after)
    local cursorPremium = cursor and authorHighlightOf(app, cursor)
    if cursor and cursorPremium then
        local premium, premiumParams = SocialProfiles.highlightSql(app, "a")
        sql = sql .. (" AND (%s < ? OR (%s = ? AND p.id > ?))"):format(premium, premium)
        append(params, premiumParams)
        params[#params + 1] = cursorPremium
        append(params, premiumParams)
        append(params, { cursorPremium, cursor })
    elseif cursor then
        sql = sql .. " AND p.id > ?"
        params[#params + 1] = cursor
    end
    local premium, premiumParams = SocialProfiles.highlightSql(app, "a")
    append(params, premiumParams)
    params[#params + 1] = PAGE_SIZE + 1
    local order = premium == "0" and "p.id ASC" or premium .. " DESC, p.id ASC"
    return toPage(app, MySQL.query.await(sql .. (" ORDER BY %s LIMIT ?"):format(order), params) or {}, viewerId)
end

---Posts the profile bookmarked or liked, newest post first.
---`before`: post id cursor.
---Returns `items`, `hasMore`.
---@param app string
---@param profileId number
---@param kind "bookmark"|"like"
---@param before any
---@return SocialPost[], boolean
function SocialPosts.reacted(app, profileId, kind, before)
    local params = { kind, app, profileId }
    local sql = SocialBlocks.apply(SELECT_POST .. [[
        JOIN tgiann_phone_social_reactions r ON r.app = p.app AND r.post_id = p.id AND r.kind = ?
        WHERE p.app = ? AND r.profile_id = ? AND p.deleted = 0
    ]], params, app, profileId)
    sql = SocialBans.apply(sql, params, app)
    sql = beforeClause(sql, params, "p.id", before)
    params[#params + 1] = PAGE_SIZE + 1
    return toPage(app, MySQL.query.await(sql .. " ORDER BY p.id DESC LIMIT ?", params) or {}, profileId)
end

---Current counters keyed by post id.
---@param app string
---@param ids number[]
---@return table<number, SocialPostCounts>
function SocialPosts.countsOf(app, ids)
    ---@type table<number, SocialPostCounts>
    local map = {}
    if #ids == 0 then return map end
    local rows = MySQL.query.await(
        ("SELECT id, like_count, reply_count, repost_count, quote_count, view_count, bookmark_count FROM tgiann_phone_social_posts WHERE app = ? AND id IN (%s)")
            :format(SocialApp.placeholders(#ids)),
        withIds(ids, { app })
    ) or {}
    for _, row in ipairs(rows) do
        local counts = {} --@as SocialPostCounts
        for key, column in pairs(COUNT_COLUMNS) do counts[key] = row[column] end
        map[row.id] = counts
    end
    return map
end

---Records first views of live posts not written by the viewer and bumps their view counters.
---Returns `newIds` (posts whose counter went up).
---@param app string
---@param profileId number
---@param ids number[]
---@return number[]
function SocialPosts.addViews(app, profileId, ids)
    if #ids == 0 then return {} end
    local params = withIds(ids, { app })
    params[#params + 1] = profileId
    params[#params + 1] = profileId
    local rows = MySQL.query.await(
        ([[
            SELECT p.id FROM tgiann_phone_social_posts p
            WHERE p.app = ? AND p.id IN (%s) AND p.deleted = 0 AND p.profile_id <> ?
            AND NOT EXISTS (SELECT 1 FROM tgiann_phone_social_views v WHERE v.app = p.app AND v.post_id = p.id AND v.profile_id = ?)
        ]]):format(SocialApp.placeholders(#ids)),
        params
    ) or {}
    if #rows == 0 then return {} end
    local newIds, values = {}, {}
    for i, row in ipairs(rows) do
        newIds[i] = row.id
        values[#values + 1] = app
        values[#values + 1] = row.id
        values[#values + 1] = profileId
    end
    MySQL.update.await(
        "INSERT IGNORE INTO tgiann_phone_social_views (app, post_id, profile_id) VALUES " .. ("(?, ?, ?), "):rep(#newIds):sub(1, -3),
        values
    )
    MySQL.update.await(
        ("UPDATE tgiann_phone_social_posts SET view_count = view_count + 1 WHERE app = ? AND id IN (%s)"):format(SocialApp.placeholders(#newIds)),
        withIds(newIds, { app })
    )
    return newIds
end

---Live repost row id of the profile for a post.
---@param app string
---@param profileId number
---@param postId number
---@return number?
function SocialPosts.repostOf(app, profileId, postId)
    return MySQL.scalar.await(
        "SELECT id FROM tgiann_phone_social_posts WHERE app = ? AND kind = 'repost' AND quote_id = ? AND profile_id = ? AND deleted = 0 LIMIT 1",
        { app, postId, profileId }
    )
end

---Unique lowercase words after the marker ("#" or "@") that start a word.
---@param body string
---@param marker string
---@param maxLength number
---@return string[]
local function collectTokens(body, marker, maxLength)
    ---@type table<string, boolean>, string[]
    local seen, list = {}, {}
    for rawWord in (" " .. body):gmatch("[^%w_]" .. marker .. "([%w_]+)") do
        local word = rawWord:lower()
        if #word <= maxLength and not seen[word] then
            seen[word] = true
            list[#list + 1] = word
        end
    end
    return list
end

---@param app string
---@param postId number
---@param body string
---@param now number
local function indexBody(app, postId, body, now)
    local tags = collectTokens(body, "#", TAG_MAX)
    if #tags > 0 then
        ---@type (string|number)[]
        local params = {}
        for _, tag in ipairs(tags) do
            params[#params + 1] = app
            params[#params + 1] = tag
            params[#params + 1] = postId
            params[#params + 1] = now
        end
        MySQL.insert.await(
            "INSERT IGNORE INTO tgiann_phone_social_hashtags (app, tag, post_id, created_at) VALUES " .. ("(?, ?, ?, ?), "):rep(#tags):sub(1, -3),
            params
        )
    end

    local handles = collectTokens(body, "@", SocialApp.limitsOf(app).handleMax)
    if #handles == 0 then return end
    while #handles > MENTION_MAX do table.remove(handles) end
    local lookup = { app }
    for _, handle in ipairs(handles) do lookup[#lookup + 1] = handle end
    local rows = MySQL.query.await(
        ("SELECT id FROM tgiann_phone_social_profiles WHERE app = ? AND handle IN (%s)"):format(SocialApp.placeholders(#handles)),
        lookup
    ) or {}
    if #rows == 0 then return end
    local params = {}
    for _, row in ipairs(rows) do
        params[#params + 1] = app
        params[#params + 1] = postId
        params[#params + 1] = row.id
    end
    MySQL.insert.await(
        "INSERT IGNORE INTO tgiann_phone_social_mentions (app, post_id, profile_id) VALUES " .. ("(?, ?, ?), "):rep(#rows):sub(1, -3),
        params
    )
end

---Returns `list`, `error`.
---@param app string
---@param media any
---@param max number
---@return string[]?, string?
local function cleanMedia(app, media, max)
    if media == nil then return {} end
    if type(media) ~= "table" then return nil, "UI_SOCIAL_MSG_FAILED" end
    if #media > max then return nil, "UI_SOCIAL_MSG_TOO_LONG" end
    ---@type string[]
    local list = {}
    for _, url in ipairs(media --[=[@as any[]]=]) do
        local allowed = SocialApp.imageAllowed(app, url)
        if not allowed or allowed == "" then return nil, "UI_SOCIAL_MSG_IMAGE_BLOCKED" end
        list[#list + 1] = allowed
    end
    return list
end

---@param app string
---@param column string
---@param id number?
---@param delta integer
function SocialPosts.bump(app, column, id, delta)
    if not id then return end
    MySQL.update.await(
        ("UPDATE tgiann_phone_social_posts SET %s = GREATEST(%s + ?, 0) WHERE app = ? AND id = ?"):format(column, column),
        { delta, app, id }
    )
end
local bumpPost = SocialPosts.bump

---@param app string
---@param profileId number
---@param delta 1|-1
local function bumpProfilePosts(app, profileId, delta)
    MySQL.update.await(
        "UPDATE tgiann_phone_social_profiles SET posts_count = GREATEST(posts_count + ?, 0) WHERE app = ? AND id = ?",
        { delta, app, profileId }
    )
end

---Target row for a reply/quote/repost; a repost resolves to its original.
---@param app string
---@param id number?
---@return SocialPostRow?
local function targetRow(app, id)
    if not id then return nil end
    local row = getRow(app, id)
    if row and row.kind == "repost" and row.quote_id then row = getRow(app, row.quote_id) end
    return row
end

---Returns `post`, `error`.
---@param app string
---@param profileId number
---@param data SocialCreateInput
---@return SocialPost?, string?
function SocialPosts.create(app, profileId, data)
    if type(data) ~= "table" then return nil, "UI_SOCIAL_MSG_FAILED" end
    local profile = SocialProfiles.getById(app, profileId)
    if not profile then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
    local kind = data.kind or "post"
    if not KINDS[kind] then return nil, "UI_SOCIAL_MSG_FAILED" end

    local limits = SocialApp.limitsOf(app)
    local perks = SocialProfiles.perksOf(profile)
    local body = SocialApp.trim(data.body)
    if body == "" then body = nil end
    if body then
        local length = SocialApp.length(body)
        if not length or length > math.max(limits.bodyMax, perks.bodyMax or 0) then return nil, "UI_SOCIAL_MSG_TOO_LONG" end
    end
    local media, mediaError = cleanMedia(app, data.media, math.max(limits.mediaMax, perks.mediaMax or 0))
    if not media then return nil, mediaError end
    if kind ~= "repost" and not body and #media == 0 then return nil, "UI_SOCIAL_MSG_EMPTY_POST" end

    local poll = nil
    if data.poll ~= nil then
        if not POLL_KINDS[kind] or #media > 0 then return nil, "UI_SOCIAL_MSG_POLL_INVALID" end
        local pollError
        poll, pollError = SocialPolls.clean(app, data.poll)
        if not poll then return nil, pollError end
    end

    local parentId, quoteId = nil, nil
    if kind == "reply" then
        local parent = targetRow(app, tonumber(data.parentId))
        if not parent then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
        parentId = parent.id
    elseif kind == "quote" or kind == "repost" then
        local quoted = targetRow(app, tonumber(data.quoteId))
        if not quoted then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
        quoteId = quoted.id
    end

    -- Comments keep their own short wait: a conversation under a post must not wait for the post cooldown
    local reply = kind == "reply"
    local key = app .. ":" .. profileId .. (reply and ":reply" or "")
    local cooldown = reply and (limits.replyCooldown or 3) or (limits.postCooldown or 10)
    local time = GetGameTimer()
    -- Taken before the insert waits: parallel calls of one profile must not all pass the cooldown
    local previous = lastPost[key]
    if kind ~= "repost" then
        if previous and time - previous < cooldown * 1000 then return nil, "UI_SOCIAL_MSG_COOLDOWN" end
        lastPost[key] = time
    end

    local now = SocialApp.now()
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_social_posts (app, profile_id, kind, parent_id, quote_id, body, media, poll, created_at) VALUES (?, ?, ?, NULLIF(?, 0), NULLIF(?, 0), NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), ?)",
        {
            app, profileId, kind, parentId or 0, quoteId or 0, body or "",
            #media > 0 and json.encode(media) or "",
            poll and json.encode(poll) or "",
            now,
        }
    )
    if not id then
        if kind ~= "repost" then lastPost[key] = previous end
        return nil, "UI_SOCIAL_MSG_FAILED"
    end

    if body then indexBody(app, id, body, now) end
    bumpProfilePosts(app, profileId, 1)
    if kind == "reply" then bumpPost(app, "reply_count", parentId, 1) end
    if kind == "quote" then bumpPost(app, "quote_count", quoteId, 1) end
    if kind == "repost" then bumpPost(app, "repost_count", quoteId, 1) end

    local row = getRow(app, id)
    if not row then return nil, "UI_SOCIAL_MSG_FAILED" end
    local post = SocialPosts.toPayload(row, profileId)
    TriggerEvent("tgiann-phone:hook:socialPostCreated", app, post)
    return post
end

---@param app string
---@param row SocialPostRow
local function softDelete(app, row)
    MySQL.update.await("UPDATE tgiann_phone_social_posts SET deleted = 1 WHERE app = ? AND id = ?", { app, row.id })
    bumpProfilePosts(app, row.profile_id, -1)
    if row.kind == "reply" then bumpPost(app, "reply_count", row.parent_id, -1) end
    if row.kind == "quote" then bumpPost(app, "quote_count", row.quote_id, -1) end
    if row.kind == "repost" then bumpPost(app, "repost_count", row.quote_id, -1) end
    TriggerEvent("tgiann-phone:hook:socialPostDeleted", app, row.id)
end

---Soft delete by the author.
---Returns `row` (the deleted row), `error`.
---@param app string
---@param id number
---@param byProfileId number
---@return SocialPostRow?, string?
function SocialPosts.delete(app, id, byProfileId)
    local row = getRow(app, tonumber(id) or 0)
    if not row or row.profile_id ~= byProfileId then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
    softDelete(app, row)
    return row
end

---Soft delete by a moderator, whoever wrote the post.
---Returns `row` (the deleted row).
---@param app string
---@param id number
---@return SocialPostRow?
function SocialPosts.adminDelete(app, id)
    local row = getRow(app, tonumber(id) or 0)
    if not row then return nil end
    softDelete(app, row)
    return row
end

local EDIT_KINDS = { post = true, quote = true, reply = true }

---Edit of the body of an own post inside the edit window a held plan (or the app's limits.editMinutes) gives. Hashtags and mentions are indexed again.
---Returns `post`, `error`.
---@param app string
---@param id number
---@param byProfileId number
---@param body any
---@return SocialPost?, string?
function SocialPosts.edit(app, id, byProfileId, body)
    local row = getRow(app, tonumber(id) or 0)
    if not row or row.profile_id ~= byProfileId or not EDIT_KINDS[row.kind] then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
    local profile = SocialProfiles.getById(app, byProfileId)
    local perks = profile and SocialProfiles.perksOf(profile)
    local limits = SocialApp.limitsOf(app)
    local minutes = math.max(perks and perks.edit or 0, limits.editMinutes or 0)
    if minutes <= 0 then return nil, "UI_SOCIAL_MSG_EDIT_NOT_ALLOWED" end
    local now = SocialApp.now()
    if now > row.created_at + minutes * 60000 then return nil, "UI_SOCIAL_MSG_EDIT_EXPIRED" end

    local text = SocialApp.trim(body)
    if text == "" then text = nil end
    if text then
        local length = SocialApp.length(text)
        if not length or length > math.max(limits.bodyMax, perks.bodyMax or 0) then return nil, "UI_SOCIAL_MSG_TOO_LONG" end
    end
    if not text and #decodeMedia(row.media) == 0 and not row.poll then return nil, "UI_SOCIAL_MSG_EMPTY_POST" end

    MySQL.update.await(
        "UPDATE tgiann_phone_social_posts SET body = NULLIF(?, ''), edited_at = ?, edit_count = edit_count + 1 WHERE app = ? AND id = ?",
        { text or "", now, app, row.id }
    )
    MySQL.update.await("DELETE FROM tgiann_phone_social_hashtags WHERE app = ? AND post_id = ?", { app, row.id })
    MySQL.update.await("DELETE FROM tgiann_phone_social_mentions WHERE app = ? AND post_id = ?", { app, row.id })
    if text then indexBody(app, row.id, text, row.created_at) end

    local fresh = getRow(app, row.id)
    if not fresh then return nil, "UI_SOCIAL_MSG_FAILED" end
    local post = SocialPosts.toPayload(fresh, byProfileId)
    TriggerEvent("tgiann-phone:hook:socialPostUpdated", app, post)
    return post
end
