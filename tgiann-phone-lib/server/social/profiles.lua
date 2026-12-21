---Social profiles; a phone account may own several per app.

---@class (exact) SocialProfiles
---@field isPremium fun(row: SocialProfileRow):boolean
---@field premiumSql fun(app: string, alias: string):string, any[]
---@field perksOf fun(row: SocialProfileRow):SocialPerks
---@field highlightSql fun(app: string, alias: string):string, any[]
---@field badgesOf fun(row: SocialProfileRow):SocialBadge[]
---@field primaryBadge fun(badges: SocialBadge[], pref?: string):SocialBadge?
---@field toSummary fun(row: SocialProfileRow|table):SocialProfileSummary
---@field toPayload fun(row: SocialProfileRow):SocialProfile
---@field countByAccount fun(app: string, accountId: number):number
---@field getById fun(app: string, id: number):SocialProfileRow?
---@field getByHandle fun(app: string, handle: string):SocialProfileRow?
---@field cleanHandle fun(app: string, handle: any):string?
---@field validateNew fun(app: string, data: { handle: any, displayName: any, avatarUrl?: any }):{ handle: string, name: string, avatar: string? }?, string?
---@field create fun(app: string, accountId: number, data: { handle: string, displayName: string, avatarUrl?: string, password?: string, email?: string }):SocialProfileRow?, string?
---@field getByEmail fun(app: string, email: any):SocialProfileRow?
---@field setEmail fun(app: string, id: number, email: string):boolean
---@field update fun(app: string, id: number, patch: { displayName?: string, bio?: string, avatarUrl?: string, bannerUrl?: string, location?: string }):SocialProfileRow?, string?
---@field search fun(app: string, query: any, limit?: number, includeBanned?: boolean, withEmail?: boolean):SocialProfileSummary[]
---@field summariesOf fun(app: string, ids: number[]):table<number, SocialProfileSummary>
---@field setBadgePref fun(app: string, row: SocialProfileRow, badge: any):SocialProfileRow?, string?
---@field remove fun(app: string, id: number):boolean, number[], number[]
---@field purgePosts fun(app: string, id: number, max: number):{ id: number, kind: SocialPostKind, parent_id: number?, quote_id: number? }[]
SocialProfiles = {} --@as SocialProfiles

local SEARCH_LIMIT = 25
local NAME_MAX = 40
local LOCATION_MAX = 40

---@param row SocialProfileRow
---@return boolean
function SocialProfiles.isPremium(row)
    return SocialPlans.holds(row, "premium")
end

---SQL condition (1/0) matching isPremium for a profiles alias.
---`alias`: profiles table alias.
---Returns `sql`, `params`.
---@param app string
---@param alias string
---@return string, any[]
function SocialProfiles.premiumSql(app, alias)
    return SocialPlans.holdsSql(app, "premium", alias)
end

---Badge -> SQL condition (1/0) that the profile behind a profiles alias holds it.
---@type table<SocialBadge, fun(app: string, alias: string):string, any[]>
local BADGE_SQL = {
    government = function(_, alias) return alias .. ".badge_government = 1", {} end,
    business = function(_, alias) return alias .. ".badge_business = 1", {} end,
    verified = function(_, alias) return alias .. ".verified = 1", {} end,
    premium = function(app, alias) return SocialPlans.holdsSql(app, "premium", alias) end,
}

---@param app string
---@param badge SocialBadge
---@return SocialBadgeFeatures?
local function featuresOf(app, badge)
    local instance = SocialApp.get(app)
    local hook = instance and instance.hooks.badgeFeatures
    return hook and hook(badge) or nil
end

---What the profile's badges unlock: the widest edit window and limits any held badge gives.
---@param row SocialProfileRow
---@return SocialPerks
function SocialProfiles.perksOf(row)
    local perks = { edit = nil, bodyMax = nil, mediaMax = nil, highlight = false }
    if not row.app then return perks end
    for _, badge in ipairs(SocialProfiles.badgesOf(row)) do
        local features = featuresOf(row.app, badge)
        if features then
            if features.edit then perks.edit = math.max(perks.edit or 0, features.editMinutes) end
            if features.longPosts then perks.bodyMax = math.max(perks.bodyMax or 0, features.bodyMax) end
            if features.moreMedia then perks.mediaMax = math.max(perks.mediaMax or 0, features.mediaMax) end
            perks.highlight = perks.highlight or features.highlight == true
        end
    end
    return perks
end

---SQL condition (1/0): the author behind a profiles alias holds a badge whose replies are highlighted.
---`alias`: profiles table alias.
---Returns `sql`, `params`.
---@param app string
---@param alias string
---@return string, any[]
function SocialProfiles.highlightSql(app, alias)
    ---@type string[]
    local conditions, params = {}, {}
    for badge, toSql in pairs(BADGE_SQL) do
        local features = featuresOf(app, badge)
        if features and features.highlight then
            local sql, sqlParams = toSql(app, alias)
            conditions[#conditions + 1] = sql
            for _, value in ipairs(sqlParams) do params[#params + 1] = value end
        end
    end
    if #conditions == 0 then return "0", params end
    return "(" .. table.concat(conditions, " OR ") .. ")", params
end

---Badges the profile holds, in display order.
---@param row SocialProfileRow
---@return SocialBadge[]
function SocialProfiles.badgesOf(row)
    ---@type string[]
    local badges = {}
    if SocialApp.bool(row.badge_government) then badges[#badges + 1] = "government" end
    if SocialApp.bool(row.badge_business) then badges[#badges + 1] = "business" end
    if SocialApp.bool(row.verified) then badges[#badges + 1] = "verified" end
    if SocialProfiles.isPremium(row) then badges[#badges + 1] = "premium" end
    return badges
end

---Badge shown next to the name: the preferred one while it is held, else the first.
---@param badges SocialBadge[]
---@param pref? string
---@return SocialBadge?
function SocialProfiles.primaryBadge(badges, pref)
    if pref then
        for _, badge in ipairs(badges) do
            if badge == pref then return badge end
        end
    end
    return badges[1]
end

---@param row SocialProfileRow|table
---@return SocialProfileSummary
function SocialProfiles.toSummary(row)
    local badges = SocialProfiles.badgesOf(row)
    return {
        id = row.id,
        handle = row.handle,
        displayName = row.display_name,
        avatarUrl = row.avatar_url,
        verified = SocialApp.bool(row.verified),
        premium = SocialProfiles.isPremium(row),
        badges = badges,
        badge = SocialProfiles.primaryBadge(badges, row.badge_pref),
    }
end

---@param row SocialProfileRow
---@return SocialProfile
function SocialProfiles.toPayload(row)
    local profile = SocialProfiles.toSummary(row) --@as SocialProfile
    profile.bio = row.bio
    profile.bannerUrl = row.banner_url
    profile.location = row.location
    profile.createdAt = row.created_at
    profile.postsCount = row.posts_count
    profile.followersCount = row.followers_count
    profile.followingCount = row.following_count
    return profile
end

---Profiles the phone account created (owns).
---@param app string
---@param accountId number
---@return number
function SocialProfiles.countByAccount(app, accountId)
    return tonumber(MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_social_profiles WHERE app = ? AND account_id = ?", { app, accountId })) or 0
end

---@param app string
---@param id number
---@return SocialProfileRow?
function SocialProfiles.getById(app, id)
    return MySQL.single.await("SELECT * FROM tgiann_phone_social_profiles WHERE app = ? AND id = ?", { app, id })
end

---@param app string
---@param handle string
---@return SocialProfileRow?
function SocialProfiles.getByHandle(app, handle)
    if type(handle) ~= "string" then return nil end
    return MySQL.single.await("SELECT * FROM tgiann_phone_social_profiles WHERE app = ? AND handle = ?", { app, handle:lower() })
end

---Lowercased handle when it matches the handle rules.
---@param app string
---@param handle any
---@return string?
function SocialProfiles.cleanHandle(app, handle)
    if type(handle) ~= "string" then return nil end
    handle = handle:lower()
    local limits = SocialApp.limitsOf(app)
    if #handle < limits.handleMin or #handle > limits.handleMax then return nil end
    if not handle:match("^[a-z0-9_]+$") then return nil end
    return handle
end

---@param value any
---@return string?
local function cleanName(value)
    local name = SocialApp.trim(value)
    if not name or name == "" then return nil end
    local length = SocialApp.length(name)
    if not length or length > NAME_MAX then return nil end
    return name
end

---Optional text field: "" clears it, nil keeps it, false when too long.
---@param value any
---@param max number
---@return string|false|nil
local function cleanOptionalText(value, max)
    local text = SocialApp.trim(value)
    if text == nil then return nil end
    local length = SocialApp.length(text)
    if not length or length > max then return false end
    return text
end

---Image link through the blacklist: "" clears it, nil keeps it, false when blocked.
---@param app string
---@param value any
---@return string|false|nil
local function cleanImage(app, value)
    if value == nil then return nil end
    local url = SocialApp.imageAllowed(app, value)
    if url == nil then return false end
    return url
end

---Checks the fields of a new profile, the handle must be free.
---Returns `fields`, `error`.
---@param app string
---@param data { handle: any, displayName: any, avatarUrl?: any }
---@return { handle: string, name: string, avatar: string? }?, string?
function SocialProfiles.validateNew(app, data)
    if type(data) ~= "table" then return nil, "UI_SOCIAL_MSG_FAILED" end
    local handle = SocialProfiles.cleanHandle(app, data.handle)
    if not handle then return nil, "UI_SOCIAL_MSG_HANDLE_INVALID" end
    local name = cleanName(data.displayName)
    if not name then return nil, "UI_SOCIAL_MSG_NAME_INVALID" end
    local avatar = cleanImage(app, data.avatarUrl)
    if avatar == false then return nil, "UI_SOCIAL_MSG_IMAGE_BLOCKED" end
    if SocialProfiles.getByHandle(app, handle) then return nil, "UI_SOCIAL_MSG_HANDLE_TAKEN" end
    return { handle = handle, name = name, avatar = avatar ~= "" and avatar or nil }
end

---`data`: password and email already validated.
---Returns `row`, `error`.
---@param app string
---@param accountId number
---@param data { handle: string, displayName: string, avatarUrl?: string, password?: string, email?: string }
---@return SocialProfileRow?, string?
function SocialProfiles.create(app, accountId, data)
    local fields, err = SocialProfiles.validateNew(app, data)
    if not fields then return nil, err end

    local id = MySQL.insert.await(
        "INSERT IGNORE INTO tgiann_phone_social_profiles (app, account_id, handle, display_name, avatar_url, password, email, created_at) VALUES (?, ?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), ?)",
        { app, accountId, fields.handle, fields.name, fields.avatar or "", type(data.password) == "string" and data.password or "", type(data.email) == "string" and data.email or "", SocialApp.now() }
    )
    if not id or id == 0 then return nil, "UI_SOCIAL_MSG_HANDLE_TAKEN" end
    return SocialProfiles.getById(app, id)
end

---`email`: normalized address.
---@param app string
---@param email any
---@return SocialProfileRow?
function SocialProfiles.getByEmail(app, email)
    if type(email) ~= "string" or email == "" then return nil end
    return MySQL.single.await("SELECT * FROM tgiann_phone_social_profiles WHERE app = ? AND email = ? LIMIT 1", { app, email:lower() })
end

---Sets the profile e-mail unless another profile of the app already uses it.
---`email`: normalized address.
---@param app string
---@param id number
---@param email string
---@return boolean
function SocialProfiles.setEmail(app, id, email)
    local changed = MySQL.update.await(
        "UPDATE tgiann_phone_social_profiles SET email = ? WHERE app = ? AND id = ? AND NOT EXISTS (SELECT 1 FROM (SELECT id FROM tgiann_phone_social_profiles WHERE app = ? AND email = ? AND id <> ?) taken)",
        { email, app, id, app, email, id }
    )
    return (tonumber(changed) or 0) > 0 or (SocialProfiles.getById(app, id) or {}).email == email
end

---Returns `row`, `error`.
---@param app string
---@param id number
---@param patch { displayName?: string, bio?: string, avatarUrl?: string, bannerUrl?: string, location?: string }
---@return SocialProfileRow?, string?
function SocialProfiles.update(app, id, patch)
    if type(patch) ~= "table" then return nil, "UI_SOCIAL_MSG_FAILED" end
    local sets, values = {}, {}

    if patch.displayName ~= nil then
        local name = cleanName(patch.displayName)
        if not name then return nil, "UI_SOCIAL_MSG_NAME_INVALID" end
        sets[#sets + 1] = "display_name = ?"
        values[#values + 1] = name
    end

    local texts = {
        { key = "bio", column = "bio", max = SocialApp.limitsOf(app).bioMax },
        { key = "location", column = "location", max = LOCATION_MAX },
    }
    for _, field in ipairs(texts) do
        local text = cleanOptionalText(patch[field.key], field.max)
        if text == false then return nil, "UI_SOCIAL_MSG_TOO_LONG" end
        if text == "" then
            sets[#sets + 1] = field.column .. " = NULL"
        elseif text ~= nil then
            sets[#sets + 1] = field.column .. " = ?"
            values[#values + 1] = text
        end
    end

    local images = { { key = "avatarUrl", column = "avatar_url" }, { key = "bannerUrl", column = "banner_url" } }
    for _, field in ipairs(images) do
        local url = cleanImage(app, patch[field.key])
        if url == false then return nil, "UI_SOCIAL_MSG_IMAGE_BLOCKED" end
        if url == "" then
            sets[#sets + 1] = field.column .. " = NULL"
        elseif url ~= nil then
            sets[#sets + 1] = field.column .. " = ?"
            values[#values + 1] = url
        end
    end

    if #sets > 0 then
        values[#values + 1] = app
        values[#values + 1] = id
        MySQL.update.await(("UPDATE tgiann_phone_social_profiles SET %s WHERE app = ? AND id = ?"):format(table.concat(sets, ", ")), values)
    end
    return SocialProfiles.getById(app, id)
end

---@param value string
---@return string
local function escapeLike(value)
    return (value:gsub("[\\%%_]", "\\%0"))
end

---Profiles whose handle or display name contains the query, exact handle first. withEmail (admin only)
---also matches the e-mail and returns it.
---@param app string
---@param query any
---@param limit? number
---@param includeBanned? boolean
---@param withEmail? boolean
---@return SocialProfileSummary[]
function SocialProfiles.search(app, query, limit, includeBanned, withEmail)
    local text = SocialApp.trim(query)
    if not text then return {} end
    text = text:gsub("^@", ""):sub(1, withEmail and 80 or 40)
    if text == "" then return {} end
    local like = "%" .. escapeLike(text) .. "%"
    local params = { app, like, like }
    local sql = "SELECT * FROM tgiann_phone_social_profiles WHERE app = ? AND (handle LIKE ? OR display_name LIKE ?"
    if withEmail then
        sql = sql .. " OR email LIKE ?"
        params[#params + 1] = like
    end
    sql = sql .. ")"
    if not includeBanned then sql = SocialBans.apply(sql, params, app, "id") end
    params[#params + 1] = text:lower()
    params[#params + 1] = math.min(limit or SEARCH_LIMIT, SEARCH_LIMIT)
    local rows = MySQL.query.await(sql .. " ORDER BY (handle = ?) DESC, followers_count DESC LIMIT ?", params) or {}
    ---@type table<integer, SocialProfileSummary>
    local list = {}
    for i, row in ipairs(rows) do
        list[i] = SocialProfiles.toSummary(row)
        if withEmail then list[i].email = row.email end
    end
    return list
end

---Summaries keyed by profile id.
---@param app string
---@param ids number[]
---@return table<number, SocialProfileSummary>
function SocialProfiles.summariesOf(app, ids)
    ---@type table<number, SocialProfileSummary>
    local map = {}
    if #ids == 0 then return map end
    ---@type (string|number)[]
    local params = { app }
    for i, id in ipairs(ids) do params[i + 1] = id end
    local rows = MySQL.query.await(
        ("SELECT * FROM tgiann_phone_social_profiles WHERE app = ? AND id IN (%s)"):format(SocialApp.placeholders(#ids)),
        params
    ) or {}
    for _, row in ipairs(rows) do
        map[row.id] = SocialProfiles.toSummary(row)
    end
    return map
end

---Returns `row`, `error`.
---@param app string
---@param row SocialProfileRow
---@param badge any
---@return SocialProfileRow?, string?
function SocialProfiles.setBadgePref(app, row, badge)
    if badge ~= nil and type(badge) ~= "string" then return nil, "UI_SOCIAL_MSG_FAILED" end
    if badge and SocialProfiles.primaryBadge(SocialProfiles.badgesOf(row), badge) ~= badge then return nil, "UI_SOCIAL_MSG_FAILED" end
    MySQL.update.await("UPDATE tgiann_phone_social_profiles SET badge_pref = ? WHERE app = ? AND id = ?", { badge, app, row.id })
    return SocialProfiles.getById(app, row.id)
end

---Removal lives in server/social/profileRemoval.lua; the profile API other resources get (exports.lua `profiles`)
---keeps it under these names.
---Returns `ok`, `counterparts` (profiles whose follow counters changed), `affected` (posts whose counters changed (capped)).
---@param app string
---@param id number
---@return boolean, number[], number[]
function SocialProfiles.remove(app, id)
    return SocialProfileRemoval.remove(app, id)
end

---Returns `rows` (the deleted rows).
---@param app string
---@param id number
---@param max number
---@return { id: number, kind: SocialPostKind, parent_id: number?, quote_id: number? }[]
function SocialProfiles.purgePosts(app, id, max)
    return SocialProfileRemoval.purgePosts(app, id, max)
end
