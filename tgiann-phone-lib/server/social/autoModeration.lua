---Report thresholds of config.reportModeration: deletes a post or bans an account once enough different people
---reported it. Apps with an admin module act through it (hooks fire as for an admin); others fall back to the core.

SocialAutoModeration = {}

local DAY_LIMIT = 365
---@type table<string, { removePost: fun(id: number):boolean, ban: fun(profileId: number, value: table, by: string) }>
local actions = {}

---@param app string
---@param handlers { removePost: fun(id: number):boolean, ban: fun(profileId: number, value: table, by: string) }
function SocialAutoModeration.register(app, handlers)
    actions[app] = handlers
end

---@param base table<string, any>
---@param override table<string, any>?
---@return table
local function merged(base, override)
    ---@type table<string, any>
    local rule = {}
    for key, value in pairs(base or {}) do rule[key] = value end
    for key, value in pairs(override or {}) do rule[key] = value end
    return rule
end

---`apps`: rows { app, deletePost, banAccount } of the admin panel.
---@param apps table[]
---@param app string
---@return table?
local function appRow(apps, app)
    for _, row in ipairs(apps or {}) do
        if row.app == app then return row end
    end
    return nil
end

---Returns `rule` (enabled rule with a valid threshold).
---@param app string
---@param key "deletePost"|"banAccount"
---@return table?
local function ruleOf(app, key)
    local settings = config.reportModeration
    if not settings then return nil end
    -- an app with its own row in the admin panel uses that row's rules instead of the general ones
    local row = appRow(settings.apps, app)
    local rule = merged(settings[key], row and row[key])
    local reports = math.floor(tonumber(rule.reports) or 0)
    if rule.enabled ~= true or reports < 1 then return nil end
    rule.reports = reports
    return rule
end

---@param app string
---@param postId number
---@return number
local function postReporters(app, postId)
    return tonumber(MySQL.scalar.await(
        "SELECT COUNT(DISTINCT reporter_id) FROM tgiann_phone_social_reports WHERE app = ? AND kind = 'post' AND target_id = ? AND status = 'open'",
        { app, postId }
    )) or 0
end

---Different people who reported the profile, its posts or its messages (open or already removed reports).
---@param app string
---@param profileId number
---@return number
local function profileReporters(app, profileId)
    return tonumber(MySQL.scalar.await([[
        SELECT COUNT(DISTINCT r.reporter_id) FROM tgiann_phone_social_reports r
        WHERE r.app = ? AND r.status IN ('open', 'removed') AND (
            (r.kind = 'profile' AND r.target_id = ?)
            OR (r.kind = 'post' AND r.target_id IN (SELECT id FROM tgiann_phone_social_posts WHERE app = ? AND profile_id = ?))
            OR (r.kind = 'message' AND r.target_id IN (
                SELECT m.id FROM tgiann_phone_messages m
                JOIN tgiann_phone_conversations c ON c.id = m.conversation_id
                WHERE c.app = ? AND m.sender = ?
            ))
        )
    ]], { app, profileId, app, profileId, app, app .. ":" .. profileId })) or 0
end

---@param app string
---@param postId number
---@param by string
local function deletePost(app, postId, by)
    local handlers = actions[app]
    local done
    if handlers then
        done = handlers.removePost(postId)
    else
        done = SocialPosts.adminDelete(app, postId) ~= nil
    end
    if done then SocialReports.closePost(app, postId, by, "removed") end
end

---@param app string
---@param profileId number
---@param rule table
---@param by string
local function ban(app, profileId, rule, by)
    if SocialBans.isBanned(app, profileId) then return end
    -- only the permanent switch bans for good: a broken day count (hand edited file) falls back to 7 days
    local days = rule.permanent ~= true and math.max(1, math.min(DAY_LIMIT, math.floor(tonumber(rule.days) or 7))) or nil
    local value = {
        reason = type(rule.reason) == "string" and rule.reason or nil,
        days = days,
        purgePosts = rule.purgePosts == true,
    }
    local handlers = actions[app]
    if handlers then
        handlers.ban(profileId, value, by)
    else
        SocialBans.set(app, profileId, { reason = value.reason, days = value.days, by = by })
    end
    SocialReports.closeProfile(app, profileId, by, "banned")
end

---Runs after a new report; quiet when every rule is off.
---@param app string
---@param kind SocialReportKind
---@param targetId number
function SocialAutoModeration.check(app, kind, targetId)
    local postRule, banRule = ruleOf(app, "deletePost"), ruleOf(app, "banAccount")
    if not postRule and not banRule then return end
    local by = tostring(config.reportModeration.by or "Auto moderation")
    CreateThread(function()
        local subjectId = banRule and SocialReports.subjectOf(app, { kind = kind, target_id = targetId }) or nil
        if postRule and kind == "post" and postReporters(app, targetId) >= postRule.reports then
            deletePost(app, targetId, by)
        end
        if banRule and subjectId and profileReporters(app, subjectId) >= banRule.reports then
            ban(app, subjectId, banRule, by)
        end
    end)
end
