---Moderation of the social apps on the lib social core: report queue, accounts, verified badge, ban, password and
---post removal. An app registers with exports["tgiann-phone-lib"]:RegisterSocialAdminModule(app, def): label and lang
---(the admin login notice), enabled(), hooks, and actions = { name = fun(value, adminName): ok, errKey? } (its
---own account buttons, Kiwitter premium and badges; nothing after errKey: values after a nil are lost when a function
---of another resource returns, the panel reads the account again itself). The phone admin panel (tgiann-lib admin lib) shows it through the
---tabs adminPanel/social/*.lua builds inside tgiann-phone and tgiann-phone-apps, which read and act through the
---SocialAdmin* exports below. Every export trusts its caller: the panel checks the admin first.

---@type table<string, "dismissed"|"removed"|"banned">
local REPORT_ACTIONS = { dismiss = "dismissed", removePost = "removed", banAccount = "banned" }
local BAN_REASON_MAX = 200
local PURGE_MAX = 200
local PAGE = 20
local SEARCH_MAX = 30

---@class (exact) PhoneSocialAdminEntry
---@field def PhoneSocialAdminModule
---@field resource string
---@field api PhoneSocialAdminApi

---app -> registered moderation.
---@type table<string, PhoneSocialAdminEntry>
local socials = {}

---@param value any
---@param min number
---@param max number
---@return boolean
local function isInt(value, min, max)
    return type(value) == "number" and value == math.floor(value) and value >= min and value <= max
end

---@param def PhoneSocialAdminModule
---@param key string
---@param ... any
---@return any
local function hook(def, key, ...)
    local fn = def.hooks and def.hooks[key]
    if not fn then return nil end
    -- a hook of the app that throws (its resource restarted) must not stop a ban half way: the reports still close
    local ok, result = pcall(fn, ...)
    if ok then return result end
    print(("^1[tgiann-phone-lib] social hook %s failed: %s^7"):format(key, tostring(result)))
    return nil
end

---@param source number
---@return string
local function adminName(source)
    local xPlayer = source and tgiLib.getPlayer(source)
    local name = xPlayer and tgiLib.getCharacterName(xPlayer)
    if type(name) == "string" and name:match("%S") then return name:sub(1, 60) end
    return "admin:" .. tostring(source)
end

---Returns `ok`, `reason`.
---@param value table
---@return boolean, string?
local function validBan(value)
    if value.days ~= nil and not isInt(value.days, 1, 365) then return false, "days must be a whole number 1-365" end
    if value.purgePosts ~= nil and type(value.purgePosts) ~= "boolean" then return false, "purgePosts must be a boolean" end
    if value.reason ~= nil then
        if type(value.reason) ~= "string" then return false, "reason must be a string" end
        local length = SocialApp.length(value.reason)
        if not length or length > BAN_REASON_MAX then return false, "reason must be up to 200 chars" end
    end
    return true
end

---@param text string
---@return string
local function escapeLike(text)
    return (text:gsub("[\\%%_]", "\\%0"))
end

---Returns `apps` (that registered a moderation module).
---@param apps any
---@return string[]
local function knownApps(apps)
    ---@type string[]
    local list = {}
    if type(apps) ~= "table" then return list end
    for i = 1, #apps do
        ---@type any
        local app = apps[i]
        if type(app) == "string" and socials[app] then list[#list + 1] = app end
    end
    return list
end

---Language key of a report reason: Kiwitter keeps plain reasons ("spam" -> UI_SOCIAL_REPORT_SPAM), the other apps
---store the key itself.
---@param reason any
---@return string
local function reasonKey(reason)
    reason = tostring(reason or "other")
    if reason:sub(1, 3) == "UI_" then return reason end
    return "UI_SOCIAL_REPORT_" .. reason:upper()
end

---`media`: decoded post media.
---Returns `url` (of the first picture).
---@param media any
---@return string?
local function firstMedia(media)
    local first = type(media) == "table" and media[1]
    if type(first) == "string" then return first end
    if type(first) == "table" and type(first.url) == "string" then return first.url end
    return nil
end

---`profile`: profile summary.
---@param profile table?
---@return string
local function handleOf(profile)
    if type(profile) ~= "table" or type(profile.handle) ~= "string" then return "" end
    return "@" .. profile.handle
end

---What the moderation of one app runs on.
---@class (exact) PhoneSocialAdminApi
---@field adminProfile fun(row: SocialProfileRow):PhoneSocialAdminProfile
---@field profileRow fun(id: any):SocialProfileRow?
---@field profileResult fun(id: number):boolean, string?, table?
---@field withTargets fun(items: SocialReport[]):PhoneSocialAdminReportItem[]
---@field actions table<string, fun(value: table, source: number):boolean, string?, PhoneSocialAdminResult?>
---@field stats fun():PhoneSocialAdminStats

---@param app string
---@param def PhoneSocialAdminModule
---@return PhoneSocialAdminApi
local function build(app, def)
    ---@param row SocialProfileRow
    ---@return PhoneSocialAdminProfile
    local function adminProfile(row)
        -- the summary is the card's base: every field added below is optional
        local profile = SocialProfiles.toSummary(row) --@as PhoneSocialAdminProfile
        profile.premiumUntil = tonumber(row.premium_until)
        profile.premiumAdmin = SocialApp.bool(row.premium_admin)
        profile.premiumAuto = SocialApp.bool(row.premium_auto)
        profile.premiumLifetime = SocialApp.bool(row.premium_lifetime)
        profile.verifiedLifetime = SocialApp.bool(row.verified_lifetime)
        profile.verifiedUntil = tonumber(row.verified_until)
        profile.verifiedAdmin = SocialApp.bool(row.verified_admin)
        profile.badgeGovernment = SocialApp.bool(row.badge_government)
        profile.badgeBusiness = SocialApp.bool(row.badge_business)
        profile.postsCount = row.posts_count
        profile.followersCount = row.followers_count
        profile.createdAt = row.created_at
        profile.accountId = row.account_id
        profile.citizenid = hook(def, "citizenOf", row)
        profile.hasPassword = SocialLogins.hasPassword(row)
        profile.email = row.email
        profile.otherLogins = SocialLogins.countOthers(app, row.id, row.account_id)
        local ban = SocialBans.get(app, row.id)
        profile.ban = ban and SocialBans.payload(ban) or nil
        return profile
    end

    ---@param id any
    ---@return SocialProfileRow?
    local function profileRow(id)
        id = SocialPosts.cursor(id)
        return id and SocialProfiles.getById(app, id) or nil
    end

    ---Returns `ok`, `errKey`, `result`.
    ---@param id number
    ---@return boolean, string?, table?
    local function profileResult(id)
        local row = SocialProfiles.getById(app, id)
        if not row then return false, "UI_ADMIN_ERR_INVALID", nil end
        hook(def, "profileChanged", id)
        return true, nil, { profileId = id }
    end

    ---@param id number
    ---@return boolean
    local function removePost(id)
        local row = SocialPosts.adminDelete(app, id)
        if not row then return false end
        hook(def, "postRemoved", row)
        return true
    end

    ---@param profileId number
    local function purgePosts(profileId)
        if def.hooks and def.hooks.purgePosts then
            def.hooks.purgePosts(profileId)
            return
        end
        for _, row in ipairs(SocialProfiles.purgePosts(app, profileId, PURGE_MAX)) do hook(def, "postRemoved", row) end
        hook(def, "profileChanged", profileId)
    end

    ---@param profileId number
    ---@param value table
    ---@param by string
    local function ban(profileId, value, by)
        SocialBans.set(app, profileId, { reason = value.reason, days = value.days, by = by })
        local row = SocialBans.get(app, profileId)
        if row then hook(def, "banned", profileId, SocialBans.payload(row)) end
        if value.purgePosts == true then purgePosts(profileId) end
        hook(def, "presence", profileId)
    end

    SocialAutoModeration.register(app, { removePost = removePost, ban = ban })

    ---Adds what each report points at (the post, the account, the message) to the report items.
    ---@param items SocialReport[]
    ---@return PhoneSocialAdminReportItem[]
    local function withTargets(items)
        ---@type number[], number[], number[]
        local postIds, profileIds, messageIds = {}, {}, {}
        for _, item in ipairs(items) do
            if item.kind == "post" then postIds[#postIds + 1] = item.targetId end
            if item.kind == "profile" then profileIds[#profileIds + 1] = item.targetId end
            if item.kind == "message" then messageIds[#messageIds + 1] = item.targetId end
        end
        local posts = SocialPosts.byIds(app, postIds, nil)
        ---@type table<number, { body?: string, senderId?: number }>
        local messages = {}
        if #messageIds > 0 then
            local rows = MySQL.query.await(
                [[
                    SELECT m.id, m.sender, m.body FROM tgiann_phone_messages m
                    JOIN tgiann_phone_conversations c ON c.id = m.conversation_id
                    WHERE c.app = ? AND m.id IN (?)
                ]],
                { app, messageIds }
            ) or {}
            for _, row in ipairs(rows) do
                local senderId = SocialPosts.cursor(tostring(row.sender):match("^" .. app .. ":(%d+)$"))
                messages[row.id] = { body = row.body, senderId = senderId }
                if senderId then profileIds[#profileIds + 1] = senderId end
            end
        end
        local profiles = SocialProfiles.summariesOf(app, profileIds)
        -- posts already gone from the feed (removed / banned reports): one query for the page, not one per row
        ---@type number[]
        local goneIds = {}
        for _, item in ipairs(items) do
            if item.kind == "post" and not posts[item.targetId] and (item.status == "removed" or item.status == "banned") then
                goneIds[#goneIds + 1] = item.targetId
            end
        end
        local gone = SocialPosts.getRowsAny(app, goneIds)
        ---@type PhoneSocialAdminReportItem[]
        local list = {}
        for i, item in ipairs(items) do
            ---@type PhoneSocialAdminReportItem
            local report = item
            local post = item.kind == "post" and posts[item.targetId]
            if post then
                report.target = { kind = "post", post = post }
                report.subjectId = post.author and post.author.id
            elseif item.kind == "post" and (item.status == "removed" or item.status == "banned") then
                local row = gone[item.targetId]
                if row then
                    report.subjectId = row.profile_id
                    if item.status == "removed" then
                        local deleted = SocialPosts.toPayload(row, nil)
                        deleted.deleted = true
                        report.target = { kind = "post", post = deleted }
                    end
                end
            elseif item.kind == "profile" then
                report.subjectId = item.targetId
                if profiles[item.targetId] then report.target = { kind = "profile", profile = profiles[item.targetId] } end
            elseif item.kind == "message" and messages[item.targetId] then
                local message = messages[item.targetId]
                report.subjectId = message.senderId
                report.target = { kind = "message", body = message.body, sender = message.senderId and profiles[message.senderId] or nil }
            end
            list[i] = report
        end
        -- the bans of the banned subjects, one query
        ---@type number[], table<number, boolean>
        local bannedIds, seen = {}, {}
        for _, report in ipairs(list) do
            local subjectId = report.subjectId
            if report.status == "banned" and subjectId and not seen[subjectId] then
                seen[subjectId] = true
                bannedIds[#bannedIds + 1] = subjectId
            end
        end
        local bans = SocialBans.getMany(app, bannedIds)
        for _, report in ipairs(list) do
            local row = report.status == "banned" and report.subjectId and bans[report.subjectId]
            if row then report.ban = SocialBans.payload(row) end
        end
        return list
    end

    ---@type table<string, fun(value: table, source: number):boolean, string?, PhoneSocialAdminResult?>
    local actions = {
        resolveReport = function(value, source)
            local status = REPORT_ACTIONS[value.action]
            local id = SocialPosts.cursor(value.id)
            local report = id and SocialReports.get(app, id)
            if not status or not report or report.status ~= "open" then return false, "UI_ADMIN_ERR_INVALID", nil end
            local by = adminName(source)
            local ids, subjectId
            if value.action == "banAccount" then
                local ok = validBan(value)
                if not ok then return false, "UI_ADMIN_ERR_INVALID", nil end
                subjectId = SocialReports.subjectOf(app, report)
                if not subjectId or not SocialProfiles.getById(app, subjectId) then return false, "UI_ADMIN_SOCIAL_TARGET_GONE", nil end
                ban(subjectId, value, by)
                ids = SocialReports.closeProfile(app, subjectId, by, status)
            elseif value.action == "removePost" then
                if report.kind ~= "post" then return false, "UI_ADMIN_ERR_INVALID", nil end
                removePost(report.target_id)
                ids = SocialReports.closePost(app, report.target_id, by, status)
            else
                ids = SocialReports.resolve(app, report.id, by, status) and { report.id } or {}
            end
            return true, nil, { ids = ids, profileId = subjectId }
        end,
        setVerified = function(value, source)
            local row = profileRow(value.id)
            if not row or type(value.on) ~= "boolean" then return false, "UI_ADMIN_ERR_INVALID", nil end
            local was = SocialApp.bool(row.verified)
            SocialPlans.adminSet(app, "verified", row.id, value.on and "permanent" or "revoke", nil, adminName(source))
            local updated = SocialProfiles.getById(app, row.id)
            local now = updated ~= nil and SocialApp.bool(updated.verified)
            if now ~= was then hook(def, "verifiedChanged", row.id, row.handle, now) end
            return profileResult(row.id)
        end,
        banAccount = function(value, source)
            local row = profileRow(value.id)
            if not row then return false, "UI_ADMIN_ERR_INVALID", nil end
            if not validBan(value) then return false, "UI_ADMIN_ERR_INVALID", nil end
            local by = adminName(source)
            ban(row.id, value, by)
            local ids = SocialReports.closeProfile(app, row.id, by, "banned")
            return true, nil, { profileId = row.id, ids = ids }
        end,
        unbanAccount = function(value)
            local row = profileRow(value.id)
            if not row then return false, "UI_ADMIN_ERR_INVALID", nil end
            if SocialBans.lift(app, row.id) then hook(def, "unbanned", row.id) end
            hook(def, "presence", row.id)
            return true, nil, { profileId = row.id }
        end,
        setPassword = function(value)
            local row = profileRow(value.id)
            if not row or type(value.password) ~= "string" then return false, "UI_ADMIN_ERR_INVALID", nil end
            local password = nil
            if value.password ~= "" then
                password = SocialLogins.cleanPassword(value.password)
                if not password then return false, "UI_ADMIN_SOCIAL_PASSWORD_INVALID", nil end
            end
            SocialLogins.setPassword(app, row.id, password)
            hook(def, "loginsDropped", row.id, SocialLogins.dropOthers(app, row.id, row.account_id))
            hook(def, "presence", row.id)
            hook(def, "profileChanged", row.id)
            return true, nil, { profileId = row.id }
        end,
        removePost = function(value, source)
            local id = SocialPosts.cursor(value.id)
            if not id or not removePost(id) then return false, "UI_ADMIN_SOCIAL_TARGET_GONE", nil end
            local ids = SocialReports.closePost(app, id, adminName(source), "removed")
            return true, nil, { ids = ids }
        end,
        -- The login password is only read on demand and answered to the asking admin, never kept in a record
        password = function(value)
            local row = profileRow(value.id)
            if not row then return false, "UI_ADMIN_ERR_INVALID", nil end
            return true, nil, { password = SocialLogins.hasPassword(row) and row.password or false }
        end,
    }

    ---@return PhoneSocialAdminStats
    local function stats()
        local premium, params = SocialProfiles.premiumSql(app, "p")
        local premiumParams = { app }
        for _, value in ipairs(params) do premiumParams[#premiumParams + 1] = value end
        local today = os.date("*t")
        local dayStart = os.time({ year = today.year, month = today.month, day = today.day, hour = 0 }) * 1000
        return {
            profiles = tonumber(MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_social_profiles WHERE app = ?", { app })) or 0,
            -- the premium condition is a fixed SQL fragment of SocialProfiles.premiumSql, its values go in as parameters
            premiumActive = tonumber(MySQL.scalar.await(("SELECT COUNT(*) FROM tgiann_phone_social_profiles p WHERE p.app = ? AND %s"):format(premium), premiumParams)) or 0,
            postsToday = tonumber(MySQL.scalar.await(
                "SELECT COUNT(*) FROM tgiann_phone_social_posts WHERE app = ? AND deleted = 0 AND kind <> 'repost' AND created_at >= ?",
                { app, dayStart }
            )) or 0,
        }
    end

    ---@type PhoneSocialAdminApi
    local api = { adminProfile = adminProfile, profileRow = profileRow, profileResult = profileResult, withTargets = withTargets, actions = actions, stats = stats }
    return api
end

---A report as the panel shows it: flat values only (the export and the latent event to the panel carry it).
---@param app string
---@param r PhoneSocialAdminReportItem
---@return PhoneSocialAdminReport
local function flatReport(app, r)
    local target = r.target
    local text, media, subject = "", nil, nil
    if target and target.kind == "post" then
        text = target.post.body or ""
        media = firstMedia(target.post.media)
        subject = target.post.author
    elseif target and target.kind == "profile" then
        subject = target.profile
        text = handleOf(target.profile)
    elseif target and target.kind == "message" then
        text = target.body or ""
        subject = target.sender
    end
    return {
        app = app,
        id = r.id,
        kind = r.kind,
        reason = tostring(r.reason or ""),
        reasonKey = reasonKey(r.reason),
        note = r.note or "",
        status = r.status,
        open = r.status == "open",
        isPost = r.kind == "post",
        createdAt = r.createdAt,
        resolvedAt = r.resolvedAt,
        resolvedBy = r.resolvedBy or "",
        reporter = handleOf(r.reporter),
        subject = subject and handleOf(subject) or "",
        subjectId = r.subjectId,
        targetId = r.targetId,
        targetText = text,
        targetGone = target == nil or (target.kind == "post" and target.post.deleted == true),
        media = media,
        banUntil = r.ban and r.ban["until"] or nil,
        banPermanent = r.ban ~= nil and r.ban.permanent == true,
    }
end

---An account as the panel shows it.
---@param app string
---@param p PhoneSocialAdminProfile
---@return PhoneSocialAdminAccount
local function flatAccount(app, p)
    local ban = p.ban
    return {
        app = app,
        id = p.id,
        handle = "@" .. tostring(p.handle),
        name = p.displayName or "",
        email = p.email or "",
        citizenid = p.citizenid or "",
        verified = p.verified == true,
        premium = p.premium == true,
        premiumUntil = p.premiumUntil,
        premiumLifetime = p.premiumLifetime == true,
        premiumAdmin = p.premiumAdmin == true,
        government = p.badgeGovernment == true,
        business = p.badgeBusiness == true,
        banned = ban ~= nil,
        banUntil = ban and ban["until"] or nil,
        banPermanent = ban ~= nil and ban.permanent == true,
        banReason = ban and ban.reason or "",
        postsCount = p.postsCount or 0,
        followersCount = p.followersCount or 0,
        createdAt = p.createdAt,
        hasPassword = p.hasPassword == true,
        otherLogins = p.otherLogins or 0,
    }
end

---A report row joined with its reporter's profile.
---@class (exact) PhoneSocialReportJoinRow : SocialProfileRow
---@field report_app string
---@field report_id number
---@field report_kind SocialReportKind
---@field target_id number
---@field reason string
---@field note? string
---@field report_status "open"|"dismissed"|"removed"|"banned"
---@field report_created_at number
---@field report_resolved_at? number
---@field report_resolved_by? string

---Rows of the report list, newest first, of several apps at once.
---`before`: report id cursor.
---Returns `items`, `cursor` (of the next page).
---@param apps string[]
---@param closed boolean
---@param before any
---@return PhoneSocialAdminReport[], number?
local function listReports(apps, closed, before)
    if #apps == 0 then return {}, nil end
    local params = { apps }
    local sql = ([[
        SELECT r.app AS report_app, r.id AS report_id, r.kind AS report_kind, r.target_id, r.reason, r.note, r.status AS report_status,
            r.created_at AS report_created_at, r.resolved_at AS report_resolved_at, r.resolved_by AS report_resolved_by, p.*
        FROM tgiann_phone_social_reports r
        JOIN tgiann_phone_social_profiles p ON p.app = r.app AND p.id = r.reporter_id
        WHERE r.app IN (?) AND r.status %s 'open'
    ]]):format(closed and "<>" or "=")
    local cursor = SocialPosts.cursor(before)
    if cursor then
        sql = sql .. " AND r.id < ?"
        params[#params + 1] = cursor
    end
    params[#params + 1] = PAGE + 1
    ---@type PhoneSocialReportJoinRow[]
    local rows = MySQL.query.await(sql .. " ORDER BY r.id DESC LIMIT ?", params) or {}
    local hasMore = #rows > PAGE
    ---@type table<string, PhoneSocialAdminReportItem[]>, { app: string, item: PhoneSocialAdminReportItem }[]
    local byApp, order = {}, {}
    for i = 1, math.min(#rows, PAGE) do
        local row = rows[i]
        local status = row.report_status
        if closed and status ~= "removed" and status ~= "banned" then status = "dismissed" end
        ---@type PhoneSocialAdminReportItem
        local item = {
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
        byApp[row.report_app] = byApp[row.report_app] or {}
        table.insert(byApp[row.report_app], item)
        order[#order + 1] = { app = row.report_app, item = item }
    end
    for app, items in pairs(byApp) do socials[app].api.withTargets(items) end
    ---@type table<integer, PhoneSocialAdminReport>
    local list = {}
    for i, entry in ipairs(order) do list[i] = flatReport(entry.app, entry.item) end
    return list, hasMore and list[#list].id or nil
end

---Registers (or replaces) the moderation of a social app of the calling resource.
---`name`: app id unless def.app says otherwise.
exports("RegisterSocialAdminModule",
    ---@param name string
    ---@param def PhoneSocialAdminModule
    function(name, def)
        assert(type(def) == "table", "RegisterSocialAdminModule: definition table required")
        local app = def.app or name
        socials[app] = { def = def, resource = GetInvokingResource() or cache.resource, api = build(app, def) }
        -- the waiting reports go into the notice an admin gets after loading in
        PhoneLibAdmin.pendingExtra[app] = {
            ---@return string
            label = function()
                local texts = def.lang and (def.lang[config.lang] or def.lang.en)
                return texts and texts[def.label] or def.label or app
            end,
            ---@return number
            count = function()
                if def.enabled and not def.enabled() then return 0 end
                return SocialReports.countOpen(app)
            end,
        }
    end)

AddEventHandler("onResourceStop", function(resource)
    for app, entry in pairs(socials) do
        if entry.resource == resource then
            socials[app] = nil
            PhoneLibAdmin.pendingExtra[app] = nil
        end
    end
end)

---Open (closed = false) or closed reports of the apps, newest first, a page at a time.
---`before`: report id of the last row of the previous page.
---Returns `items`, `cursor`.
exports("SocialAdminReports",
    ---@param apps string[]
    ---@param closed boolean
    ---@param before any
    ---@return PhoneSocialAdminReport[], number?
    function(apps, closed, before)
        return listReports(knownApps(apps), closed == true, before)
    end)

---One report, fresh from the database.
exports("SocialAdminReport",
    ---@param app string
    ---@param id any
    ---@return PhoneSocialAdminReport?
    function(app, id)
        local entry = socials[app]
        id = SocialPosts.cursor(id)
        if not entry or not id then return nil end
        local row = MySQL.single.await(
            [[SELECT r.id AS report_id, r.kind AS report_kind, r.target_id, r.reason, r.note, r.status AS report_status,
            r.created_at AS report_created_at, r.resolved_at AS report_resolved_at, r.resolved_by AS report_resolved_by, p.*
          FROM tgiann_phone_social_reports r JOIN tgiann_phone_social_profiles p ON p.app = r.app AND p.id = r.reporter_id
          WHERE r.app = ? AND r.id = ?]],
            { app, id }
        )
        if not row then return nil end
        local status = row.report_status
        local closed = status ~= "open"
        if closed and status ~= "removed" and status ~= "banned" then status = "dismissed" end
        local item = {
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
        entry.api.withTargets({ item })
        return flatReport(app, item)
    end)

---Accounts of the apps matching a name, @handle or e-mail (light rows for the list).
exports("SocialAdminAccounts",
    ---@param apps string[]
    ---@param search string
    ---@return PhoneSocialAdminAccount[]
    function(apps, search)
        apps = knownApps(apps)
        local trimmed = TrimText(search)
        local text = trimmed and ClipText(TrimText((trimmed:gsub("^@", ""))) or "", 80) or ""
        if #apps == 0 or text == "" then return {} end
        local like = "%" .. escapeLike(text) .. "%"
        local rows = MySQL.query.await(
            "SELECT * FROM tgiann_phone_social_profiles WHERE app IN (?) AND (handle LIKE ? OR display_name LIKE ? OR email LIKE ?) ORDER BY (handle = ?) DESC, followers_count DESC LIMIT ?",
            { apps, like, like, like, text:lower(), SEARCH_MAX }
        ) or {}
        ---@type table<string, true>
        local banned = {}
        if #rows > 0 then
            local ids = {}
            for i, row in ipairs(rows) do ids[i] = row.id end
            for _, ban in ipairs(MySQL.query.await("SELECT app, profile_id FROM tgiann_phone_social_bans WHERE app IN (?) AND profile_id IN (?) AND (`until` IS NULL OR `until` > ?)", { apps, ids, SocialApp.now() }) or {}) do
                banned[ban.app .. ":" .. ban.profile_id] = true
            end
        end
        local list = {}
        for i, row in ipairs(rows) do
            local summary = SocialProfiles.toSummary(row)
            list[i] = {
                app = row.app,
                id = row.id,
                handle = "@" .. tostring(row.handle),
                name = summary.displayName or "",
                email = row.email or "",
                verified = summary.verified == true,
                premium = summary.premium == true,
                banned = banned[row.app .. ":" .. row.id] == true,
            }
        end
        return list
    end)

---One account with everything the account card shows.
exports("SocialAdminAccount",
    ---@param app string
    ---@param id any
    ---@return PhoneSocialAdminAccount?
    function(app, id)
        local entry = socials[app]
        local row = entry and entry.api.profileRow(id)
        if not row then return nil end
        return flatAccount(app, entry.api.adminProfile(row))
    end)

---}> one minute per app: every panel open reads it, the counts scan.
---@type table<string, { at: number, value: PhoneSocialAdminStats? }>
local statsCache = {}

---Overview numbers of an app (accounts, active premium, posts today), at most a minute old.
exports("SocialAdminStats",
    ---@param app string
    ---@return PhoneSocialAdminStats?
    function(app)
        local entry = socials[app]
        if not entry then return nil end
        local now = GetGameTimer()
        local cached = statsCache[app]
        if cached and now - cached.at < 60000 then return cached.value end
        local value = entry.api.stats()
        statsCache[app] = { at = now, value = value }
        return value
    end)

---Open reports of the apps (the sidebar badge).
exports("SocialAdminOpenReports",
    ---@param apps string[]
    ---@return number
    function(apps)
        apps = knownApps(apps)
        if #apps == 0 then return 0 end
        return tonumber(MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_social_reports WHERE app IN (?) AND status = 'open'", { apps })) or 0
    end)

---Runs a moderation button. The app's own actions (def.actions, Kiwitter premium and badges) get the admin name.
---`source`: the admin.
exports("SocialAdminAction",
    ---@param app string
    ---@param name string
    ---@param value table
    ---@param source number
    ---@return { ok: boolean, errKey?: string, ids?: number[], profileId?: number, password?: string|false }
    function(app, name, value, source)
        local entry = socials[app]
        if not entry or type(name) ~= "string" then return { ok = false, errKey = "UI_ADMIN_ERR_INVALID" } end
        value = type(value) == "table" and value or {}
        local action = entry.api.actions[name]
        ---@type boolean?, string?, PhoneSocialAdminResult?
        local ok, errKey, result
        if action then
            ok, errKey, result = action(value, source)
        elseif entry.def.actions and entry.def.actions[name] then
            ok, errKey = entry.def.actions[name](value, adminName(source))
        else
            return { ok = false, errKey = "UI_ADMIN_ERR_INVALID" }
        end
        if not ok then return { ok = false, errKey = errKey or "UI_ADMIN_ERR_INVALID" } end
        ---@type PhoneSocialAdminResult
        local out = type(result) == "table" and result or {}
        out.ok = true
        return out
    end)
