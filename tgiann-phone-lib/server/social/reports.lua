---Reports on posts, profiles and direct messages. Social apps address DMs as "<app>:<profileId>".

---@class (exact) SocialReports
---@field add fun(app: string, reporterId: number, kind: any, targetId: any, reason: any, note: any):number?, string|false|nil, string?
---@field listOpen fun(app: string, before: any):SocialReport[], boolean
---@field listClosed fun(app: string, before: any):SocialReport[], boolean
---@field resolve fun(app: string, id: number, by: string, status: "dismissed"|"removed"|"banned"):boolean
---@field closePost fun(app: string, postId: number, by: string, status: "dismissed"|"removed"|"banned"):number[]
---@field closeProfile fun(app: string, profileId: number, by: string, status: "dismissed"|"removed"|"banned"):number[]
---@field subjectOf fun(app: string, report: { kind: SocialReportKind, target_id: number }):number?
---@field countOpen fun(app: string):number
---@field get fun(app: string, id: number):{ id: number, kind: SocialReportKind, target_id: number, status: string }?
SocialReports = {} --@as SocialReports

local PAGE_SIZE = 20
local NOTE_MAX = 200
local KINDS = { post = true, profile = true, message = true }
local CLOSED = { dismissed = true, removed = true, banned = true }

---Tells the admin panels (server event, same machine) that reports opened or closed, so their badge and open list follow.
---`opened`: the new report id.
---`closed`: the closed report ids.
---@param app string
---@param opened number?
---@param closed number[]?
local function changed(app, opened, closed)
    TriggerEvent("tgiann-phone-lib:social:reports", app, { opened = opened, closed = closed })
end

---@param app string
---@param reason any
---@return boolean
local function validReason(app, reason)
    if type(reason) ~= "string" then return false end
    local def = SocialApp.get(app)
    if not def then return false end
    local hooks = def.hooks
    for _, value in ipairs(hooks.reportReasons and hooks.reportReasons() or {}) do
        if value == reason then return true end
    end
    return false
end

---Checks the target and returns a one-line description of it for logs.
---Returns `summary`.
---@param app string
---@param reporterId number
---@param kind SocialReportKind
---@param targetId number
---@return string?
local function describeTarget(app, reporterId, kind, targetId)
    if kind == "post" then
        local row = SocialPosts.getRow(app, targetId)
        if not row or row.profile_id == reporterId then return nil end
        return ("post #%d by @%s: %s"):format(row.id, row.author_handle or "?", (row.body or ""):sub(1, 200))
    elseif kind == "profile" then
        local row = SocialProfiles.getById(app, targetId)
        if not row or row.id == reporterId then return nil end
        return ("profile #%d @%s (%s)"):format(row.id, row.handle, row.display_name)
    end
    local address = app .. ":" .. reporterId
    local row = MySQL.single.await([[
        SELECT m.id, m.sender, m.body, m.conversation_id FROM tgiann_phone_messages m
        JOIN tgiann_phone_conversations c ON c.id = m.conversation_id
        WHERE m.id = ? AND c.app = ?
    ]], { targetId, app })
    if not row or row.sender == address then return nil end
    local member = MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_conversation_members WHERE conversation_id = ? AND address = ?",
        { row.conversation_id, address }
    )
    if not member then return nil end
    return ("message #%d from %s: %s"):format(row.id, row.sender, (row.body or ""):sub(1, 200))
end

---Returns `id`, `error` ("UI_SOCIAL_MSG_REPORTED_ALREADY" for a duplicate open report; false on success), `summary` (target description for logs; after a false, not a nil: values after a nil are lost when
---another resource calls this through the Social() table).
---@param app string
---@param reporterId number
---@param kind any
---@param targetId any
---@param reason any
---@param note any
---@return number?, string|false|nil, string?
function SocialReports.add(app, reporterId, kind, targetId, reason, note)
    targetId = SocialPosts.cursor(targetId)
    if not KINDS[kind] or not targetId then return nil, "UI_SOCIAL_MSG_FAILED" end
    if not validReason(app, reason) then return nil, "UI_SOCIAL_MSG_FAILED" end
    local text = SocialApp.trim(note)
    if text == "" then text = nil end
    if text then
        local length = SocialApp.length(text)
        if not length or length > NOTE_MAX then return nil, "UI_SOCIAL_MSG_TOO_LONG" end
    end
    local summary = describeTarget(app, reporterId, kind, targetId)
    if not summary then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
    local exists = MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_social_reports WHERE app = ? AND reporter_id = ? AND kind = ? AND target_id = ? AND status = 'open' LIMIT 1",
        { app, reporterId, kind, targetId }
    )
    if exists then return nil, "UI_SOCIAL_MSG_REPORTED_ALREADY" end
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_social_reports (app, reporter_id, kind, target_id, reason, note, created_at) VALUES (?, ?, ?, ?, ?, NULLIF(?, ''), ?)",
        { app, reporterId, kind, targetId, reason, text or "", SocialApp.now() }
    )
    if not id then return nil, "UI_SOCIAL_MSG_FAILED" end
    changed(app, id, nil)
    SocialAutoModeration.check(app, kind, targetId)
    return id, false, summary
end

---`before`: report id cursor.
---Returns `items`, `hasMore`.
---@param app string
---@param before any
---@param closed boolean
---@return SocialReport[], boolean
local function list(app, before, closed)
    local params = { app }
    local sql = ([[
        SELECT r.id AS report_id, r.kind AS report_kind, r.target_id, r.reason, r.note, r.status AS report_status,
            r.created_at AS report_created_at, r.resolved_at AS report_resolved_at, r.resolved_by AS report_resolved_by, p.*
        FROM tgiann_phone_social_reports r
        JOIN tgiann_phone_social_profiles p ON p.app = r.app AND p.id = r.reporter_id
        WHERE r.app = ? AND r.status %s 'open'
    ]]):format(closed and "<>" or "=")
    local cursor = SocialPosts.cursor(before)
    if cursor then
        sql = sql .. " AND r.id < ?"
        params[#params + 1] = cursor
    end
    params[#params + 1] = PAGE_SIZE + 1
    ---@type table<string, any>[]
    local rows = MySQL.query.await(sql .. " ORDER BY r.id DESC LIMIT ?", params) or {}
    local hasMore = #rows > PAGE_SIZE
    local items = {}
    for i = 1, math.min(#rows, PAGE_SIZE) do
        local row = rows[i]
        local status = row.report_status
        if closed and status ~= "removed" and status ~= "banned" then status = "dismissed" end
        items[i] = {
            id = row.report_id,
            kind = row.report_kind,
            targetId = row.target_id,
            reason = row.reason,
            note = row.note,
            status = status,
            createdAt = row.report_created_at,
            resolvedAt = closed and row.report_resolved_at or nil,
            resolvedBy = closed and row.report_resolved_by or nil,
            reporter = SocialProfiles.toSummary(row),
        }
    end
    return items, hasMore
end

---Open reports, newest first.
---`before`: report id cursor.
---Returns `items`, `hasMore`.
---@param app string
---@param before any
---@return SocialReport[], boolean
function SocialReports.listOpen(app, before)
    return list(app, before, false)
end

---Closed reports, newest first. Legacy "resolved" rows come back as "dismissed".
---`before`: report id cursor.
---Returns `items`, `hasMore`.
---@param app string
---@param before any
---@return SocialReport[], boolean
function SocialReports.listClosed(app, before)
    return list(app, before, true)
end

---`by`: who closed it (admin name / identifier).
---@param app string
---@param id number
---@param by string
---@param status "dismissed"|"removed"|"banned"
---@return boolean
function SocialReports.resolve(app, id, by, status)
    if not CLOSED[status] then return false end
    local affected = MySQL.update.await(
        "UPDATE tgiann_phone_social_reports SET status = ?, resolved_at = ?, resolved_by = ? WHERE app = ? AND id = ? AND status = 'open'",
        { status, SocialApp.now(), tostring(by):sub(1, 60), app, id }
    )
    local done = affected ~= nil and affected > 0
    if done then changed(app, nil, { id }) end
    return done
end

---Closes every open report on a post.
---Returns `ids` (the closed report ids).
---@param app string
---@param postId number
---@param by string
---@param status "dismissed"|"removed"|"banned"
---@return number[]
function SocialReports.closePost(app, postId, by, status)
    if not CLOSED[status] then return {} end
    local rows = MySQL.query.await(
        "SELECT id FROM tgiann_phone_social_reports WHERE app = ? AND kind = 'post' AND target_id = ? AND status = 'open'",
        { app, postId }
    ) or {}
    local ids = {}
    for i, row in ipairs(rows) do ids[i] = row.id end
    if #ids == 0 then return ids end
    MySQL.update.await(
        "UPDATE tgiann_phone_social_reports SET status = ?, resolved_at = ?, resolved_by = ? WHERE app = ? AND status = 'open' AND id IN (?)",
        { status, SocialApp.now(), tostring(by):sub(1, 60), app, ids }
    )
    changed(app, nil, ids)
    return ids
end

---Closes every open report whose subject is the profile: reports on it, on its posts and on messages it sent.
---Returns `ids` (the closed report ids).
---@param app string
---@param profileId number
---@param by string
---@param status "dismissed"|"removed"|"banned"
---@return number[]
function SocialReports.closeProfile(app, profileId, by, status)
    if not CLOSED[status] then return {} end
    local rows = MySQL.query.await([[
        SELECT r.id FROM tgiann_phone_social_reports r
        WHERE r.app = ? AND r.status = 'open' AND (
            (r.kind = 'profile' AND r.target_id = ?)
            OR (r.kind = 'post' AND r.target_id IN (SELECT id FROM tgiann_phone_social_posts WHERE app = ? AND profile_id = ?))
            OR (r.kind = 'message' AND r.target_id IN (
                SELECT m.id FROM tgiann_phone_messages m
                JOIN tgiann_phone_conversations c ON c.id = m.conversation_id
                WHERE c.app = ? AND m.sender = ?
            ))
        )
    ]], { app, profileId, app, profileId, app, app .. ":" .. profileId }) or {}
    local ids = {}
    for i, row in ipairs(rows) do ids[i] = row.id end
    if #ids == 0 then return ids end
    MySQL.update.await(
        "UPDATE tgiann_phone_social_reports SET status = ?, resolved_at = ?, resolved_by = ? WHERE app = ? AND status = 'open' AND id IN (?)",
        { status, SocialApp.now(), tostring(by):sub(1, 60), app, ids }
    )
    changed(app, nil, ids)
    return ids
end

---Profile the report is about: the reported profile, the post author or the message sender.
---@param app string
---@param report { kind: SocialReportKind, target_id: number }
---@return number?
function SocialReports.subjectOf(app, report)
    if report.kind == "profile" then return report.target_id end
    if report.kind == "post" then
        local row = SocialPosts.getRowAny(app, report.target_id)
        return row and row.profile_id or nil
    end
    local sender = MySQL.scalar.await([[
        SELECT m.sender FROM tgiann_phone_messages m
        JOIN tgiann_phone_conversations c ON c.id = m.conversation_id
        WHERE m.id = ? AND c.app = ?
    ]], { report.target_id, app })
    return type(sender) == "string" and SocialPosts.cursor(sender:match("^" .. app .. ":(%d+)$")) or nil
end

---@param app string
---@return number
function SocialReports.countOpen(app)
    return tonumber(MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_social_reports WHERE app = ? AND status = 'open'", { app })) or 0
end

---@param app string
---@param id number
---@return { id: number, kind: SocialReportKind, target_id: number, status: string }?
function SocialReports.get(app, id)
    return MySQL.single.await("SELECT id, kind, target_id, status FROM tgiann_phone_social_reports WHERE app = ? AND id = ?", { app, id })
end
