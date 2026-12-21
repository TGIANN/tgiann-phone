---Kiwitter social app on the social core. The snapshot is sent once per session, deltas keep it fresh.

---sources that loaded the kiwitter snapshot.
---@type table<number, boolean>
local loaded = {}
KiwitterService = { loaded = loaded }

local APP = "kiwitter"
local HANDLE_MIN, HANDLE_MAX = 3, 20
---@type table<string, true>
local FEED_MODES = { foryou = true, following = true }
---@type table<string, true>
local CREATE_KINDS = { post = true, reply = true, quote = true }
-- Kinds that reach the phone as a notification, with the notification type the player can mute
local PUSH_KINDS = { reply = "reply", quote = "reply", mention = "mention", follow = "follow" }
local VIEW_IDS_MAX = 50
local VIEW_RATE = 3000
local VIEW_THROTTLE = 10000
local REPOST_COOLDOWN = 1000
local SEARCH_MIN = 2
local PROFILES_MAX = 50
local TRENDS_TTL = 60000
---@type table<string, "accepted"|"declined">
local DM_ACTIONS = { accept = "accepted", decline = "declined" }
local PURGE_MAX = 500
---@type table<SocialPlanEvent, string>
local PLAN_NOTIFS = { renewed = "RENEWED", failed = "FAILED", expired = "EXPIRED", ended = "EXPIRED" }
local LOGIN_FAILS_MAX = 5
local LOGIN_COOLDOWN = 60000

---source -> GetGameTimer of the last kiwitterViewed call.
---@type table<number, number>
local lastViewed = {}
---profile id -> GetGameTimer of the last repost toggle.
---@type table<number, number>
local lastRepost = {}
---post ids waiting for a views counts delta.
---@type table<number, boolean>
local viewPending = {}
---post id -> GetGameTimer of the last views counts delta.
---@type table<number, number>
local viewSent = {}
local viewFlushQueued = false
---@type { at: number, list: SocialTrend[] }?
local trendsCache = nil
---}> source -> wrong password attempts.
---@type table<number, { count: number, blockedUntil: number? }>
local loginFails = {}

---@param source number
---@param delta SocialDelta
local function send(source, delta)
    TriggerClientEvent("tgiann-phone:kiwitterDelta", source, delta)
end

---@param delta SocialDelta
local function broadcast(delta)
    for source in pairs(loaded) do send(source, delta) end
end
KiwitterService.broadcast = broadcast

---@param accountId number
---@param delta SocialDelta
---@param exceptSource? number
local function pushToAccount(accountId, delta, exceptSource)
    Sessions.forEachOfAccount(accountId, function(session)
        if loaded[session.source] and session.source ~= exceptSource then send(session.source, delta) end
    end)
end

---@param source number
---@return number?
local function accountOfSource(source)
    local session = Sessions.getReady(source)
    return session and session.account.id or nil
end

---Profile the phone is signed into.
---@param source number
---@return number?
local function profileOfSource(source)
    local accountId = accountOfSource(source)
    return accountId and SocialLogins.activeOf(APP, accountId) or nil
end

---Every loaded phone signed into the profile.
---@param profileId number
---@param delta SocialDelta
local function pushToProfile(profileId, delta)
    for source in pairs(loaded) do
        if profileOfSource(source) == profileId then send(source, delta) end
    end
end

---Phone notification to every account signed into the profile.
---@param profileId number
---@param data PhoneNotificationData
local function notifyProfile(profileId, data)
    for _, accountId in ipairs(SocialLogins.accountsOf(APP, profileId)) do
        local account = Accounts.getById(accountId)
        if account then Notifications.add(account, table.clone(data)) end
    end
end

---Copy without the author's own viewer state, for other phones.
---@param post SocialPost
---@return SocialPost
local function neutral(post)
    local copy = table.clone(post)
    copy.viewer = { liked = false, reposted = false, bookmarked = false }
    if post.poll then
        copy.poll = table.clone(post.poll)
        copy.poll.myVote = nil
    end
    if post.quote then copy.quote = neutral(post.quote) end
    return copy
end

---@param receiverId number
---@param kind SocialNotificationKind
---@param actor SocialProfileRow
---@param post? { id: number }
local function notify(receiverId, kind, actor, post)
    local postId = post and post.id or nil
    local id = SocialNotifications.add(APP, receiverId, kind, actor.id, postId)
    if not id then return end
    local item = SocialNotifications.get(APP, receiverId, id)
    if item then
        pushToProfile(receiverId, { type = "notif", item = item, unread = SocialNotifications.unread(APP, receiverId) })
    end
    if not PUSH_KINDS[kind] then return end
    notifyProfile(receiverId, {
        app = APP,
        category = PUSH_KINDS[kind],
        title = t("KIWITTER_NOTIF_TITLE"),
        message = t("KIWITTER_NOTIF_" .. kind:upper(), actor.display_name),
        avatarUrl = actor.avatar_url or "",
        clickData = { app = APP, kind = kind, postId = postId, profileId = actor.id },
    })
end

---Player setting "posts from everyone": unset follows the panel's Kiwitter > Posting setting.
---@param account PhoneAccount
---@return boolean
local function wantsAllPosts(account)
    local value = account.settings.kiwitterAllPosts
    if value == nil then return GetKiwitterSettings().posting.notifyAllPosts == true end
    return value == true
end

---New top-level post to the online phones signed into another profile: followers always, everyone else when their
---phone asked for every post. Live only: one query, one packed event, nothing stored per receiver.
---`skip`: profiles already notified about this post (quoted author, mentions).
---@param author SocialProfileRow
---@param post SocialPost
---@param skip table<number, true>
local function notifyNewPost(author, post, skip)
    ---@type table<number, PhoneAccount>, table<number, number[]>, number[]
    local accounts, sources, accountIds = {}, {}, {}
    for source, session in pairs(Sessions.bySource) do
        local account = session.status == "ready" and session.account
        if account then
            if not accounts[account.id] then
                accounts[account.id] = account
                sources[account.id] = {}
                accountIds[#accountIds + 1] = account.id
            end
            local list = sources[account.id]
            list[#list + 1] = source
        end
    end
    if #accountIds == 0 then return end

    -- Newest active login first: an account's first row is its signed-in profile (as SocialLogins.activeOf)
    local params = { author.id, author.id, author.id, APP }
    for i = 1, #accountIds do params[#params + 1] = accountIds[i] end
    local rows = MySQL.query.await(([[
        SELECT l.account_id, l.profile_id,
            EXISTS(SELECT 1 FROM tgiann_phone_social_follows f WHERE f.app = l.app AND f.follower_id = l.profile_id AND f.followee_id = ?) AS following,
            (EXISTS(SELECT 1 FROM tgiann_phone_social_blocks b WHERE b.app = l.app AND b.blocker_id = l.profile_id AND b.blocked_id = ?)
                OR EXISTS(SELECT 1 FROM tgiann_phone_social_blocks b WHERE b.app = l.app AND b.blocker_id = ? AND b.blocked_id = l.profile_id)) AS blocked
        FROM tgiann_phone_social_logins l
        WHERE l.app = ? AND l.active = 1 AND l.account_id IN (%s)
        ORDER BY l.used_at DESC
    ]]):format(SocialApp.placeholders(#accountIds)), params) or {}

    ---@type number[], table<number, boolean>
    local targets, seen = {}, {}
    for _, row in ipairs(rows) do
        local account = accounts[row.account_id]
        if account and not seen[account.id] then
            seen[account.id] = true
            local following = row.following == 1 or row.following == true
            local blocked = row.blocked == 1 or row.blocked == true
            if row.profile_id ~= author.id and not blocked and not skip[row.profile_id] and (following or wantsAllPosts(account)) then
                for _, source in ipairs(sources[account.id]) do targets[#targets + 1] = source end
            end
        end
    end

    local data = {
        app = APP,
        category = "post",
        title = t("KIWITTER_NOTIF_TITLE"),
        message = t("KIWITTER_NOTIF_NEWPOST", author.display_name),
        avatarUrl = author.avatar_url or "",
        clickData = { app = APP, kind = "newpost", postId = post.id, profileId = author.id },
    }
    if #targets > 0 then Notifications.addLive(targets, data) end
end

---Price the phone and notifications show: a custom currency gets its own sign, bank and cash the money format.
---@param plan SocialPlan
---@param amount number
---@return string
local function planMoney(plan, amount)
    local settings = GetKiwitterPlanSettings(plan)
    if settings.moneyType == "custom" and type(settings.currencySymbol) == "string" and settings.currencySymbol ~= "" then
        return ("%s%d"):format(settings.currencySymbol, math.floor(amount))
    end
    return FormatMoney(amount)
end

---@param plan SocialPlan
---@param profileId number
---@param event SocialPlanEvent
---@param amount? number
local function onPlan(plan, profileId, event, amount)
    KiwitterService.badgeChanged(profileId)
    local suffix = PLAN_NOTIFS[event]
    local row = suffix and SocialProfiles.getById(APP, profileId)
    local account = row and Accounts.getById(row.account_id)
    if not account then return end
    local key = ("KIWITTER_NOTIF_%s_%s"):format(plan:upper(), suffix)
    Notifications.add(account, {
        app = APP,
        category = "account",
        title = t("KIWITTER_NOTIF_TITLE"),
        message = event == "renewed" and t(key, planMoney(plan, amount or 0)) or t(key),
        clickData = { app = APP, kind = plan },
    })
end

---@type SocialHooks
local kiwitterHooks = {
    limits = function()
        local limits = GetKiwitterLimits()
        return {
            bodyMax = limits.bodyMax,
            mediaMax = limits.mediaMax,
            bioMax = limits.bioMax,
            handleMin = HANDLE_MIN,
            handleMax = HANDLE_MAX,
            postCooldown = limits.postCooldown,
            pollMaxOptions = limits.pollMaxOptions,
            pollMaxDays = limits.pollMaxDays,
        }
    end,
    badgeFeatures = function(badge)
        return GetKiwitterBadgeFeatures(badge)
    end,
    notify = notify,
    reportReasons = function()
        return GetKiwitterSettings().posting.reportReasons
    end,
    plan = function(plan)
        local settings = GetKiwitterPlanSettings(plan)
        if type(settings) ~= "table" then return nil end
        return {
            plan = plan,
            active = settings.active == true,
            price = tonumber(settings.price) or 0,
            mode = settings.mode or "subscription",
            periodDays = tonumber(settings.periodDays) or 30,
            graceDays = tonumber(settings.graceDays) or 0,
            moneyType = settings.moneyType or "bank",
            customAccount = settings.customAccount or "",
            features = settings.features,
            reason = t(("KIWITTER_%s_REASON"):format(plan:upper())),
        }
    end,
    onPlan = onPlan,
    payerOf = function(accountId)
        local citizenid = nil
        Sessions.forEachOfAccount(accountId, function(session)
            citizenid = citizenid or session.citizenid
        end)
        if citizenid then return citizenid end
        return MySQL.scalar.await("SELECT citizenid FROM tgiann_phone_citizen_devices WHERE account_id = ? LIMIT 1", { accountId })
    end,
    onRevenue = function(amount)
        if PhoneApps.isEnabled("billing") and BillingStore then BillingStore.addLedger("tax", amount, nil, nil) end
    end,
    authSettings = function()
        return config.socialAuth
    end,
    imageAllowed = function(url)
        return IsImageUrlAllowed(url)
    end,
}
PhoneLib:RegisterSocialApp(APP, kiwitterHooks)

---Kiwitter's side of the social core: hooks stay callable here, notifications go through the lib.
local Kiwitter = { hooks = kiwitterHooks }

---Phone account the session uses inside Kiwitter (nil = app unavailable).
---@param session PhoneSession
---@return number?
function Kiwitter:accountOf(session)
    return session.account and session.account.id
end

---@param receiverId number
---@param kind SocialNotificationKind
---@param actor SocialProfileRow
---@param post? { id: number }
function Kiwitter:notify(receiverId, kind, actor, post)
    SocialApp.notify(APP, receiverId, kind, actor, post)
end

---Limits the NUI needs (no server-only fields).
---@return SocialLimits
local function publicLimits()
    local limits = Kiwitter.hooks.limits()
    return {
        bodyMax = limits.bodyMax,
        mediaMax = limits.mediaMax,
        bioMax = limits.bioMax,
        handleMin = limits.handleMin,
        handleMax = limits.handleMax,
        pollMaxOptions = limits.pollMaxOptions,
        pollMaxDays = limits.pollMaxDays,
    }
end

---`profile` is the one the phone is signed into (nil while signed out). A banned profile gets
---UI_SOCIAL_MSG_BANNED unless allowBanned is set; cb then receives the ban row.
---@param source number
---@param cb fun(session: PhoneSession, accountId: number, profile: SocialProfileRow?, ban: SocialBanRow?):table
---@param allowBanned? boolean
---@return table
local function withSession(source, cb, allowBanned)
    if not PhoneApps.isEnabled("kiwitter") then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
    local session = Sessions.getReady(source)
    if not session then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
    local accountId = Kiwitter:accountOf(session)
    if not accountId then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
    local activeId = SocialLogins.activeOf(APP, accountId)
    local profile = activeId and SocialProfiles.getById(APP, activeId) or nil
    local ban = profile and SocialBans.get(APP, profile.id)
    if ban and not allowBanned then return { ok = false, error = "UI_SOCIAL_MSG_BANNED", ban = SocialBans.payload(ban) } end
    return cb(session, accountId, profile, ban or nil)
end

---@param source number
---@param cb fun(session: PhoneSession, profile: SocialProfileRow, accountId: number):table
---@return table
local function withProfile(source, cb)
    return withSession(source, function(session, accountId, profile)
        if not profile then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
        return cb(session, profile, accountId)
    end)
end

---Owner-only actions (premium, password, deletion); phones logged in with the password are refused.
---@param source number
---@param cb fun(session: PhoneSession, profile: SocialProfileRow, accountId: number):table
---@return table
local function withOwner(source, cb)
    return withProfile(source, function(session, profile, accountId)
        if profile.account_id ~= accountId then return { ok = false, error = "UI_KIWITTER_ERR_OWNER_ONLY" } end
        return cb(session, profile, accountId)
    end)
end

---@param data any
---@return number?
local function idOf(data)
    return type(data) == "table" and SocialPosts.cursor(data.id) or nil
end

---Signed-in view of the profile; the e-mail is masked unless accountId is the owner's.
---@param row SocialProfileRow
---@param accountId number?
---@return SocialProfile
local function ownProfile(row, accountId)
    local profile = SocialProfiles.toPayload(row)
    profile.mine = true
    profile.premiumUntil = tonumber(row.premium_until)
    profile.premiumAdmin = SocialApp.bool(row.premium_admin)
    profile.premiumAuto = SocialApp.bool(row.premium_auto)
    profile.premiumSince = tonumber(row.premium_since)
    profile.premiumLifetime = SocialApp.bool(row.premium_lifetime)
    profile.verifiedAdmin = SocialApp.bool(row.verified_admin)
    profile.verifiedLifetime = SocialApp.bool(row.verified_lifetime)
    profile.verifiedUntil = tonumber(row.verified_until)
    profile.badgePref = row.badge_pref or false
    profile.hasPassword = SocialLogins.hasPassword(row)
    profile.hasEmail = type(row.email) == "string" and row.email ~= ""
    profile.email = profile.hasEmail and (accountId == row.account_id and row.email or SocialAuthFlow.mask(row.email)) or nil
    return profile
end

---Profile as one viewer sees it; a viewer blocked by the profile only gets the summary.
---`accountId`: viewer phone account, shows the owner the full e-mail.
---@param row SocialProfileRow
---@param viewerId number?
---@param accountId? number
---@return SocialProfile
local function profileFor(row, viewerId, accountId)
    if viewerId == row.id then
        local profile = ownProfile(row, accountId)
        profile.viewer = { following = false, followedBy = false, blocked = false, blockedBy = false }
        return profile
    end
    local blocked = viewerId ~= nil and SocialBlocks.isBlocked(APP, viewerId, row.id)
    local blockedBy = viewerId ~= nil and SocialBlocks.isBlocked(APP, row.id, viewerId)
    local profile = (blockedBy and SocialProfiles.toSummary(row) or SocialProfiles.toPayload(row)) --@as SocialProfile
    profile.viewer = {
        following = viewerId ~= nil and SocialFollows.isFollowing(APP, viewerId, row.id),
        followedBy = viewerId ~= nil and SocialFollows.isFollowing(APP, row.id, viewerId),
        blocked = blocked,
        blockedBy = blockedBy,
    }
    return profile
end

---Own profile delta to every loaded phone signed into it.
---@param profileId number
function KiwitterService.pushProfile(profileId)
    local row = SocialProfiles.getById(APP, profileId)
    if not row then return end
    ---@type SocialDelta?, SocialDelta?
    local owner, other
    for source in pairs(loaded) do
        if profileOfSource(source) == profileId then
            if accountOfSource(source) == row.account_id then
                owner = owner or { type = "profile", profile = ownProfile(row, row.account_id) }
                send(source, owner)
            else
                other = other or { type = "profile", profile = ownProfile(row) }
                send(source, other)
            end
        end
    end
end

---Public profile (badges) to every other loaded phone, so author summaries refresh in feeds.
---@param profileId number
function KiwitterService.pushBadge(profileId)
    local row = SocialProfiles.getById(APP, profileId)
    if not row then return end
    local delta = { type = "profile", profile = SocialProfiles.toPayload(row) }
    for source in pairs(loaded) do
        if profileOfSource(source) ~= profileId then send(source, delta) end
    end
end

---Ban screen to every loaded phone signed into the banned profile.
---@param profileId number
---@param ban SocialBan
function KiwitterService.pushBanned(profileId, ban)
    pushToProfile(profileId, { type = "banned", ban = ban })
end

---@param profileId number
function KiwitterService.pushUnbanned(profileId)
    pushToProfile(profileId, { type = "unbanned" })
end

---Accounts a new password signed out of their profile.
---@param accountIds number[]
function KiwitterService.pushSignedOut(accountIds)
    for _, accountId in ipairs(accountIds) do
        pushToAccount(accountId, { type = "signedOut", reason = "password" })
    end
end

---Premium, verified or badge choice changed: own profile to the owner, badge to everyone else.
---@param profileId number
function KiwitterService.badgeChanged(profileId)
    KiwitterService.pushBadge(profileId)
    KiwitterService.pushProfile(profileId)
end

---New post: replies go to every loaded phone; other kinds go to the author's phones and the online
---followers, every other signed-in phone gets a feedHint for top-level posts.
---@param post SocialPost
function KiwitterService.pushPost(post)
    local authorId = post.author.id
    local shared = { type = "post", post = neutral(post) }
    if post.kind == "reply" then
        for source in pairs(loaded) do
            send(source, profileOfSource(source) == authorId and { type = "post", post = post } or shared)
        end
        return
    end

    ---@type table<number, boolean>, number[]
    local seen, profileIds = {}, {}
    for source in pairs(loaded) do
        local profileId = profileOfSource(source)
        if profileId and not seen[profileId] and profileId ~= authorId then
            seen[profileId] = true
            profileIds[#profileIds + 1] = profileId
        end
    end
    ---@type table<number, boolean>
    local followers = {}
    for _, id in ipairs(SocialFollows.followersAmong(APP, authorId, profileIds)) do
        followers[id] = true
    end
    local hint = (post.kind == "post" or post.kind == "quote") and { type = "feedHint", id = post.id } or nil
    for source in pairs(loaded) do
        local profileId = profileOfSource(source)
        if profileId == authorId then
            send(source, { type = "post", post = post })
        elseif profileId and followers[profileId] then
            send(source, shared)
        elseif profileId and hint then
            send(source, hint)
        end
    end
end

---Removed post to every loaded phone (it can sit in anyone's For you feed).
---@param id number
function KiwitterService.pushRemoved(id)
    broadcast({ type = "postRemoved", id = id })
end

---Removed post side effects: removal, author counters and the counters of the post it pointed at.
---`row`: the deleted row.
---@param row SocialPostRow
function KiwitterService.postRemoved(row)
    KiwitterService.pushRemoved(row.id)
    KiwitterService.pushProfile(row.profile_id)
    if row.kind == "reply" then KiwitterService.pushCount(row.parent_id, "replies") end
    if row.kind == "quote" then KiwitterService.pushCount(row.quote_id, "quotes") end
    if row.kind == "repost" then KiwitterService.pushCount(row.quote_id, "reposts") end
end

---Moderator purge of a banned profile's live posts (newest PURGE_MAX): removals, the author's counters
---and the counters of the posts they replied to / quoted / reposted.
---Returns `ids` (the removed post ids).
---@param profileId number
---@return number[]
function KiwitterService.purgePosts(profileId)
    local rows = SocialProfiles.purgePosts(APP, profileId, PURGE_MAX)
    ---@type table<integer, number>, table<number, boolean>
    local ids, purged = {}, {}
    for i, row in ipairs(rows) do
        ids[i] = row.id
        purged[row.id] = true
    end
    if #ids == 0 then return ids end
    ---@type number[], table<number, boolean>
    local targets, seen = {}, {}
    for _, row in ipairs(rows) do
        KiwitterService.pushRemoved(row.id)
        local target = row.kind == "reply" and row.parent_id or ((row.kind == "quote" or row.kind == "repost") and row.quote_id) or nil
        if target and not purged[target] and not seen[target] then
            seen[target] = true
            targets[#targets + 1] = target
        end
    end
    for id, counts in pairs(SocialPosts.countsOf(APP, targets)) do
        broadcast({ type = "counts", id = id, counts = counts })
    end
    KiwitterService.pushProfile(profileId)
    return ids
end

---Current value of one counter to every loaded phone.
---@param id number?
---@param key "likes"|"replies"|"reposts"|"quotes"|"views"|"bookmarks"
function KiwitterService.pushCount(id, key)
    if not id then return end
    local counts = SocialPosts.countsOf(APP, { id })[id]
    if counts then broadcast({ type = "counts", id = id, counts = { [key] = counts[key] } }) end
end

---Sends the views counters that are due, at most one delta per post per VIEW_THROTTLE.
local function flushViews()
    viewFlushQueued = false
    local now = GetGameTimer()
    ---@type number[]
    local ready, wait = {}, nil
    for id in pairs(viewPending) do
        local elapsed = viewSent[id] and now - viewSent[id] or VIEW_THROTTLE
        if elapsed >= VIEW_THROTTLE then
            ready[#ready + 1] = id
            viewPending[id] = nil
            viewSent[id] = now
        else
            wait = math.min(wait or VIEW_THROTTLE, VIEW_THROTTLE - elapsed)
        end
    end
    for id, time in pairs(viewSent) do
        if not viewPending[id] and now - time >= VIEW_THROTTLE then viewSent[id] = nil end
    end
    for id, counts in pairs(SocialPosts.countsOf(APP, ready)) do
        broadcast({ type = "counts", id = id, counts = { views = counts.views } })
    end
    if wait then
        viewFlushQueued = true
        SetTimeout(wait, flushViews)
    end
end

---@param ids number[]
local function queueViews(ids)
    for _, id in ipairs(ids) do viewPending[id] = true end
    if not viewFlushQueued then flushViews() end
end

---Sign the phone shows next to a plan price: only a custom currency has one, bank and cash use the money format.
---@param plan SocialPlan
---@return string?
local function planCurrencySymbol(plan)
    local settings = GetKiwitterPlanSettings(plan)
    if settings.moneyType ~= "custom" or type(settings.currencySymbol) ~= "string" or settings.currencySymbol == "" then return nil end
    return settings.currencySymbol
end

---@param plan SocialPlan
---@return SocialPlanConfig
local function planConfig(plan)
    local settings = GetKiwitterPlanSettings(plan)
    return {
        active = settings.active == true,
        price = tonumber(settings.price) or 0,
        mode = settings.mode or "subscription",
        periodDays = tonumber(settings.periodDays) or 30,
        features = settings.features,
        currencySymbol = planCurrencySymbol(plan),
    }
end

---@return table<SocialPlan, SocialPlanConfig>
local function planConfigs()
    return { premium = planConfig("premium"), verified = planConfig("verified") }
end

---What every badge unlocks, for the phone's editor limits, edit menu and reply highlight.
---@return table<SocialBadge, SocialBadgeFeatures>
local function badgeFeatures()
    return {
        premium = GetKiwitterBadgeFeatures("premium") --[[@as SocialBadgeFeatures]],
        verified = GetKiwitterBadgeFeatures("verified") --[[@as SocialBadgeFeatures]],
        government = GetKiwitterBadgeFeatures("government") --[[@as SocialBadgeFeatures]],
        business = GetKiwitterBadgeFeatures("business") --[[@as SocialBadgeFeatures]],
    }
end

---Limits, plan offers and badge features to every loaded phone after an admin change.
function KiwitterService.pushAppConfig()
    broadcast({ type = "config", limits = publicLimits(), plans = planConfigs(), features = badgeFeatures() })
end

---Remembered profiles of the phone account (switcher and signed-out list).
---@param accountId number
---@return SocialLoginAccount[]
local function accountsOf(accountId)
    ---@type table<integer, SocialLoginAccount>
    local list = {}
    for i, row in ipairs(SocialLogins.rowsOf(APP, accountId)) do
        local item = SocialProfiles.toSummary(row) --@as SocialLoginAccount
        item.owned = row.account_id == accountId
        item.active = SocialApp.bool(row.active)
        list[i] = item
    end
    return list
end

---Most profiles one phone account may create.
---@return number
local function profileLimit()
    return math.max(math.floor(tonumber(GetKiwitterLimits().maxProfilesPerAccount) or 1), 1)
end

---@param accountId number
---@return boolean
local function ownsBannedProfile(accountId)
    return MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_social_bans b JOIN tgiann_phone_social_profiles p ON p.id = b.profile_id AND p.app = b.app WHERE b.app = ? AND p.account_id = ? AND (b.`until` IS NULL OR b.`until` > ?) LIMIT 1",
        { APP, accountId, SocialApp.now() }
    ) ~= nil
end

---@param accountId number
---@return boolean
local function canCreateFor(accountId)
    return SocialProfiles.countByAccount(APP, accountId) < profileLimit()
end

---Session snapshot; signed out = the remembered accounts. Both carry whether another profile can be created.
---@param source number
---@param accountId number
---@param profile SocialProfileRow?
---@param ban SocialBanRow?
---@return table
local function snapshot(source, accountId, profile, ban)
    loaded[source] = true
    KiwitterPresence.track(source, profile and profile.id or nil)
    local plans = planConfigs()
    local features = badgeFeatures()
    local accounts = accountsOf(accountId)
    local canCreate = canCreateFor(accountId)
    if not profile then
        return {
            ok = true,
            signedOut = true,
            accounts = accounts,
            canCreate = canCreate,
            profileLimit = profileLimit(),
            limits = publicLimits(),
            feed = { items = {}, hasMore = false },
            unread = 0,
            plans = plans,
            features = features,
            online = {},
        }
    end
    local viewerId = profile.id
    local items, hasMore = {}, false
    if not ban then items, hasMore = SocialPosts.feed(APP, viewerId, "foryou", nil) end
    return {
        ok = true,
        profile = ownProfile(profile, accountId),
        owned = profile.account_id == accountId,
        accounts = accounts,
        canCreate = canCreate,
        profileLimit = profileLimit(),
        banned = ban and SocialBans.payload(ban) or nil,
        limits = publicLimits(),
        feed = { items = items, hasMore = hasMore },
        unread = not ban and SocialNotifications.unread(APP, viewerId) or 0,
        plans = plans,
        features = features,
        online = not ban and KiwitterPresence.onlineFor(viewerId) or {},
    }
end

---Signs the phone into the profile and answers with its snapshot; other phones of the account reload.
---@param source number
---@param accountId number
---@param row SocialProfileRow
---@return table
local function signInto(source, accountId, row)
    SocialLogins.activate(APP, accountId, row.id)
    pushToAccount(accountId, { type = "signedOut" }, source)
    return snapshot(source, accountId, row, nil)
end

---@param source number
---@return boolean
local function loginBlocked(source)
    local entry = loginFails[source]
    if not entry or not entry.blockedUntil then return false end
    if GetGameTimer() < entry.blockedUntil then return true end
    loginFails[source] = nil
    return false
end

---Counts a wrong password; the LOGIN_FAILS_MAX-th starts the cooldown.
---@param source number
---@param errorKey string
---@return table
local function loginFailed(source, errorKey)
    local entry = loginFails[source] or { count = 0 }
    entry.count = entry.count + 1
    loginFails[source] = entry
    if entry.count < LOGIN_FAILS_MAX then return { ok = false, error = errorKey } end
    entry.count = 0
    entry.blockedUntil = GetGameTimer() + LOGIN_COOLDOWN
    return { ok = false, error = "UI_KIWITTER_ERR_TOO_MANY_ATTEMPTS" }
end

---`ref`: profile id or handle (with or without @).
---@param ref any
---@return SocialProfileRow?
local function profileByRef(ref)
    if type(ref) == "number" then return SocialProfiles.getById(APP, ref) end
    if type(ref) == "string" then return SocialProfiles.getByHandle(APP, (ref:gsub("^@", ""))) end
    return nil
end

---Sets or clears (nil / "") a profile password. Every phone but the owner's is signed out of the
---profile and forgets it. Server API for other resources (lb-phone compat).
---`ref`: profile id or handle.
---Returns `ok`, `error` (lang key).
---@param ref number|string
---@param password string?
---@return boolean, string?
function KiwitterService.setPassword(ref, password)
    local row = profileByRef(ref)
    if not row then return false, "UI_SOCIAL_MSG_NOT_FOUND" end
    local value = nil
    if password ~= nil and password ~= "" then
        value = SocialLogins.cleanPassword(password)
        if not value then return false, "UI_KIWITTER_ERR_PASSWORD_INVALID" end
    end
    SocialLogins.setPassword(APP, row.id, value)
    KiwitterService.pushSignedOut(SocialLogins.dropOthers(APP, row.id, row.account_id))
    KiwitterPresence.refresh(row.id)
    KiwitterService.pushProfile(row.id)
    return true
end

---Handle of the profile the number's phone is signed into (nil when signed out or unknown).
---@param phoneNumber string
---@return string?
function KiwitterService.getHandleByNumber(phoneNumber)
    if type(phoneNumber) ~= "string" or phoneNumber == "" then return nil end
    local account = Accounts.getByNumber(phoneNumber)
    local id = account and SocialLogins.activeOf(APP, account.id)
    local row = id and SocialProfiles.getById(APP, id)
    return row and row.handle or nil
end

---`ref`: profile id or handle (with or without @).
---@param ref any
---@return SocialProfileRow?
function KiwitterService.getProfile(ref)
    return profileByRef(ref)
end

local GRANT_MODES = { permanent = true, days = true, revoke = true }
local MAX_GRANT_DAYS = 3650

---Grants a plan (premium, verified) for good or for extra days, or takes it back with any purchase. Server API for
---other resources and the admin panel; never charged.
---`ref`: profile id or handle.
---`days`: extra days for mode "days", added on top of a running period.
---`by`: who granted it, for the plan log (defaults to the calling resource).
---Returns `ok`, `error` (lang key).
---@param ref number|string
---@param plan SocialPlan
---@param mode "permanent"|"days"|"revoke"
---@param days? number
---@param by? string
---@return boolean, string?
function KiwitterService.setPlan(ref, plan, mode, days, by)
    local row = profileByRef(ref)
    if not row then return false, "UI_SOCIAL_MSG_NOT_FOUND" end
    if not SocialPlans.isPlan(plan) or not GRANT_MODES[mode] then return false, "UI_SOCIAL_MSG_FAILED" end
    if mode == "days" then
        days = math.floor(tonumber(days) or 0)
        if days < 1 or days > MAX_GRANT_DAYS then return false, "UI_SOCIAL_MSG_FAILED" end
    else
        days = nil
    end
    local wasVerified = SocialApp.bool(row.verified)
    SocialPlans.adminSet(APP, plan, row.id, mode, days, by or GetInvokingResource() or "script")
    KiwitterService.badgeChanged(row.id)
    if plan == "verified" then
        local updated = SocialProfiles.getById(APP, row.id)
        local verified = updated ~= nil and SocialApp.bool(updated.verified)
        if verified ~= wasVerified then TriggerEvent("tgiann-phone:hook:socialVerified", APP, row.handle, verified) end
    end
    return true
end

---Sets or clears the verified badge for good. Server API for other resources.
---`ref`: profile id or handle.
---Returns `ok`, `error` (lang key).
---@param ref number|string
---@param verified boolean
---@return boolean, string?
function KiwitterService.setVerified(ref, verified)
    return KiwitterService.setPlan(ref, "verified", verified and "permanent" or "revoke")
end

---Plan state of a profile, nil when the profile or plan is unknown.
---`ref`: profile id or handle.
---@param ref number|string
---@param plan SocialPlan
---@return SocialPlanStatus?
function KiwitterService.getPlan(ref, plan)
    local row = profileByRef(ref)
    if not row or not SocialPlans.isPlan(plan) then return nil end
    return SocialPlans.status(row, plan)
end

---Turns the government / business badges on or off; a nil field keeps its value.
---`ref`: profile id or handle.
---Returns `ok`, `error` (lang key).
---@param ref number|string
---@param patch { government?: boolean, business?: boolean }
---@return boolean, string?
function KiwitterService.setBadges(ref, patch)
    local row = profileByRef(ref)
    if not row then return false, "UI_SOCIAL_MSG_NOT_FOUND" end
    if type(patch) ~= "table" then return false, "UI_SOCIAL_MSG_FAILED" end
    if patch.government ~= nil and type(patch.government) ~= "boolean" then return false, "UI_SOCIAL_MSG_FAILED" end
    if patch.business ~= nil and type(patch.business) ~= "boolean" then return false, "UI_SOCIAL_MSG_FAILED" end
    local government = patch.government
    local business = patch.business
    if government == nil then government = SocialApp.bool(row.badge_government) end
    if business == nil then business = SocialApp.bool(row.badge_business) end
    MySQL.update.await(
        "UPDATE tgiann_phone_social_profiles SET badge_government = ?, badge_business = ? WHERE app = ? AND id = ?",
        { government and 1 or 0, business and 1 or 0, APP, row.id }
    )
    KiwitterService.badgeChanged(row.id)
    return true
end

lib.callback.register("tgiann-phone:kiwitterData", function(source)
    return withSession(source, function(_, accountId, profile, ban)
        return snapshot(source, accountId, profile, ban)
    end, true)
end)

lib.callback.register("tgiann-phone:kiwitterSignOut", function(source)
    return withSession(source, function(_, accountId, profile)
        if not profile then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
        SocialLogins.deactivate(APP, accountId)
        KiwitterPresence.track(source, nil)
        pushToAccount(accountId, { type = "signedOut" }, source)
        return { ok = true }
    end, true)
end)

lib.callback.register("tgiann-phone:kiwitterLogin",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, accountId, current)
            if loginBlocked(source) then return { ok = false, error = "UI_KIWITTER_ERR_TOO_MANY_ATTEMPTS" } end
            local login = type(data) == "table" and (data.login or data.handle) or nil
            local row = SocialAuthFlow.findByLogin(APP, login)
            if not row or not SocialLogins.passwordMatches(row, data.password) then return loginFailed(source, "UI_KIWITTER_ERR_WRONG_LOGIN") end
            loginFails[source] = nil
            if SocialBans.isBanned(APP, row.id) then return { ok = false, error = "UI_SOCIAL_MSG_BANNED" } end
            if current and current.id == row.id then return snapshot(source, accountId, row, nil) end
            return signInto(source, accountId, row)
        end, true)
    end)

lib.callback.register("tgiann-phone:kiwitterSwitchAccount",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, accountId, current)
            local id = idOf(data)
            local row = id and SocialProfiles.getById(APP, id)
            if not row or (row.account_id ~= accountId and not SocialLogins.isRemembered(APP, accountId, row.id)) then
                if id then SocialLogins.forget(APP, accountId, id) end
                return { ok = false, error = "UI_KIWITTER_ERR_LOGIN_EXPIRED", accounts = accountsOf(accountId) }
            end
            if SocialBans.isBanned(APP, row.id) then return { ok = false, error = "UI_SOCIAL_MSG_BANNED" } end
            if current and current.id == row.id then return snapshot(source, accountId, row, nil) end
            return signInto(source, accountId, row)
        end, true)
    end)

lib.callback.register("tgiann-phone:kiwitterForgetAccount",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, accountId, current)
            local id = idOf(data)
            if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local row = SocialProfiles.getById(APP, id)
            if (row and row.account_id == accountId) or (current and current.id == id) then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            SocialLogins.forget(APP, accountId, id)
            return { ok = true, accounts = accountsOf(accountId) }
        end, true)
    end)

lib.callback.register("tgiann-phone:kiwitterSetPassword",
    ---@param data any
    function(source, data)
        return withOwner(source, function(_, profile, accountId)
            if type(data) ~= "table" then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            if not SocialLogins.cleanPassword(data.password) then return { ok = false, error = "UI_KIWITTER_ERR_PASSWORD_INVALID" } end
            if SocialLogins.hasPassword(profile) then
                if loginBlocked(source) then return { ok = false, error = "UI_KIWITTER_ERR_TOO_MANY_ATTEMPTS" } end
                if not SocialLogins.passwordMatches(profile, data.current) then return loginFailed(source, "UI_KIWITTER_ERR_WRONG_PASSWORD") end
                loginFails[source] = nil
            end
            KiwitterService.setPassword(profile.id, data.password)
            local row = SocialProfiles.getById(APP, profile.id) or profile
            return { ok = true, message = "UI_KIWITTER_PASSWORD_SAVED", profile = ownProfile(row, accountId) }
        end)
    end)

---Own profile delta to every loaded phone whose profile is in `ids`.
---@param ids number[]
local function pushProfilesOf(ids)
    ---@type table<number, boolean>, table<number, boolean>
    local wanted, seen = {}, {}
    for _, id in ipairs(ids) do wanted[id] = true end
    for target in pairs(loaded) do
        local profileId = profileOfSource(target)
        if profileId and wanted[profileId] and not seen[profileId] then
            seen[profileId] = true
            KiwitterService.pushProfile(profileId)
        end
    end
end

---Permanent removal with its pushes: every phone drops the profile, counters refresh.
---@param profile SocialProfileRow
---@return boolean
local function removeProfile(profile)
    local ok, counterparts, affected = SocialProfiles.remove(APP, profile.id)
    if not ok then return false end
    SocialLogins.dropProfile(APP, profile.id)
    broadcast({ type = "profileDeleted", id = profile.id })
    pushProfilesOf(counterparts)
    for id, counts in pairs(SocialPosts.countsOf(APP, affected)) do
        broadcast({ type = "counts", id = id, counts = counts })
    end
    KiwitterPresence.refresh(profile.id)
    return true
end

---Deletes a profile like the in-app "Delete account". Server API for other resources (lb-phone compat).
---`ref`: profile id or handle.
---Returns `ok`, `error` (lang key).
---@param ref number|string
---@return boolean, string?
function KiwitterService.deleteProfile(ref)
    local row = profileByRef(ref)
    if not row then return false, "UI_SOCIAL_MSG_NOT_FOUND" end
    if not removeProfile(row) then return false, "UI_SOCIAL_MSG_FAILED" end
    return true
end

lib.callback.register("tgiann-phone:kiwitterDeleteAccount",
    ---@param data any
    function(source, data)
        return withOwner(source, function(_, profile)
            local typed = type(data) == "table" and type(data.handle) == "string" and data.handle:gsub("^@", ""):lower() or nil
            if typed ~= profile.handle then return { ok = false, error = "UI_SOCIAL_MSG_HANDLE_MISMATCH" } end
            if not removeProfile(profile) then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            return { ok = true, message = "UI_SOCIAL_MSG_ACCOUNT_DELETED" }
        end)
    end)

SocialAuthFlow.register(APP, {
    name = "Kiwitter",
    mail = SocialAccountMail.mailer(APP, "Kiwitter"),
    context = function(source)
        if not PhoneApps.isEnabled("kiwitter") then return nil, "UI_SOCIAL_MSG_FAILED" end
        local session = Sessions.getReady(source)
        local accountId = session and Kiwitter:accountOf(session)
        if not accountId then return nil, "UI_SOCIAL_MSG_FAILED" end
        local activeId = SocialLogins.activeOf(APP, accountId)
        local profile = activeId and SocialProfiles.getById(APP, activeId) or nil
        return {
            accountId = accountId,
            profile = profile,
            owner = profile ~= nil and profile.account_id == accountId,
            banned = profile ~= nil and SocialBans.isBanned(APP, profile.id),
        }
    end,
    canSignup = function(accountId)
        if not canCreateFor(accountId) then return "UI_KIWITTER_ERR_PROFILE_LIMIT" end
        if ownsBannedProfile(accountId) then return "UI_SOCIAL_MSG_BANNED" end
        return nil
    end,
    signedUp = function(source, accountId, row)
        return signInto(source, accountId, row)
    end,
    signIn = function(source, accountId, row)
        if SocialLogins.activeOf(APP, accountId) == row.id then return snapshot(source, accountId, row, nil) end
        return signInto(source, accountId, row)
    end,
    suggestName = function(source)
        local session = Sessions.getReady(source)
        if not session then return nil end
        local profileName = session.account.settings.profileName
        if type(profileName) == "string" and profileName ~= "" then return profileName end
        return tgiLib.getCharacterName(session.xPlayer)
    end,
    setPassword = function(row, password)
        KiwitterService.setPassword(row.id, password)
    end,
    emailChanged = function(row)
        KiwitterService.pushProfile(row.id)
    end,
})

lib.callback.register("tgiann-phone:kiwitterUpdateProfile",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile, accountId)
            if type(data) ~= "table" then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            local row, err = SocialProfiles.update(APP, profile.id, {
                displayName = data.displayName,
                bio = data.bio,
                avatarUrl = data.avatarUrl,
                bannerUrl = data.bannerUrl,
                location = data.location,
            })
            if not row then return { ok = false, error = err } end
            KiwitterService.pushProfile(row.id)
            return { ok = true, profile = ownProfile(row, accountId) }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterSetBadgePref",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile, accountId)
            if type(data) ~= "table" then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            local row, err = SocialProfiles.setBadgePref(APP, profile, data.badge)
            if not row then return { ok = false, error = err } end
            KiwitterService.badgeChanged(row.id)
            return { ok = true, profile = ownProfile(row, accountId) }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterProfile",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, accountId, viewer)
            if type(data) ~= "table" then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local id = tonumber(data.id)
            local row = id and SocialProfiles.getById(APP, id) or SocialProfiles.getByHandle(APP, data.handle)
            local viewerId = viewer and viewer.id or nil
            if not row or (row.id ~= viewerId and SocialBans.isBanned(APP, row.id)) then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local profile = profileFor(row, viewerId, accountId)
            if profile.viewer.blockedBy then return { ok = true, profile = profile, posts = { items = {}, hasMore = false } } end
            local items, hasMore = SocialPosts.listByProfile(APP, row.id, viewerId, nil)
            return { ok = true, profile = profile, posts = { items = items, hasMore = hasMore } }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterProfilePosts",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, _, viewer)
            local id = idOf(data)
            if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local items, hasMore = SocialPosts.listByProfile(APP, id, viewer and viewer.id or nil, data.before)
            return { ok = true, items = items, hasMore = hasMore }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterFeed",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, _, viewer)
            if type(data) ~= "table" then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            ---@type "foryou"|"following"
            local mode = FEED_MODES[data.mode] and data.mode or "foryou"
            local items, hasMore = SocialPosts.feed(APP, viewer and viewer.id or nil, mode, data.before)
            return { ok = true, items = items, hasMore = hasMore }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterPost",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, _, viewer)
            local id = idOf(data)
            local viewerId = viewer and viewer.id or nil
            local post = id and SocialPosts.get(APP, id, viewerId)
            if not post or (post.author.id ~= viewerId and SocialBans.isBanned(APP, post.author.id)) then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local items, hasMore = SocialPosts.replies(APP, post.id, viewerId, nil)
            return { ok = true, post = post, replies = { items = items, hasMore = hasMore } }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterReplies",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, _, viewer)
            local id = idOf(data)
            if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local items, hasMore = SocialPosts.replies(APP, id, viewer and viewer.id or nil, data.after)
            return { ok = true, items = items, hasMore = hasMore }
        end)
    end)

---Posts as the profile: hook, validation and limits, pushes and notifications.
---`source`: posting phone, 0 for server calls.
---`data`: { body?, media?, kind?, parentId?, quoteId?, poll? }.
---Returns `post`, `error` (lang key).
---@param source number
---@param profile SocialProfileRow
---@param data table
---@return SocialPost?, string?
local function createPostAs(source, profile, data)
    ---@type SocialPostKind
    local kind = CREATE_KINDS[data.kind] and data.kind or "post"
    TriggerEvent("tgiann-phone:hook:socialPostCheck", APP, source, profile.handle, data.body, data.media)
    if WasEventCanceled() then return nil, "UI_SOCIAL_MSG_FAILED" end
    local post, err = SocialPosts.create(APP, profile.id, {
        body = data.body,
        media = data.media,
        kind = kind,
        parentId = data.parentId,
        quoteId = data.quoteId,
        poll = data.poll,
    })
    if not post then return nil, err end
    KiwitterService.pushPost(post)
    KiwitterService.pushProfile(profile.id)

    local targetId = nil
    if kind == "reply" then
        KiwitterService.pushCount(post.parentId, "replies")
        local parent = SocialPosts.getRow(APP, post.parentId)
        targetId = parent and parent.profile_id or nil
        if targetId then Kiwitter:notify(targetId, "reply", profile, post) end
    elseif kind == "quote" and post.quote then
        KiwitterService.pushCount(post.quote.id, "quotes")
        targetId = post.quote.author.id
        Kiwitter:notify(targetId, "quote", profile, post)
    end
    ---@type table<number, boolean>
    local skip = {}
    if targetId then skip[targetId] = true end
    for _, mention in ipairs(post.mentions) do
        if mention.id ~= targetId then Kiwitter:notify(mention.id, "mention", profile, post) end
        skip[mention.id] = true
    end
    if kind ~= "reply" then
        CreateThread(function()
            notifyNewPost(profile, post, skip)
        end)
    end
    return post
end

---Posts as a profile with the same rules as the app. Server API for other resources (lb-phone compat).
---`ref`: profile id or handle.
---Returns `ok`, `postIdOrError` (post id, or an error lang key).
---@param ref number|string
---@param data { body?: string, media?: string[], kind?: "post"|"reply"|"quote", parentId?: number, quoteId?: number, poll?: table }
---@return boolean, number|string
function KiwitterService.createPost(ref, data)
    if not PhoneApps.isEnabled("kiwitter") or type(data) ~= "table" then return false, "UI_SOCIAL_MSG_FAILED" end
    local profile = profileByRef(ref)
    if not profile then return false, "UI_SOCIAL_MSG_NOT_FOUND" end
    if SocialBans.isBanned(APP, profile.id) then return false, "UI_SOCIAL_MSG_BANNED" end
    local post, err = createPostAs(0, profile, data)
    if not post then return false, err or "UI_SOCIAL_MSG_FAILED" end
    return true, post.id
end

lib.callback.register("tgiann-phone:kiwitterNotifySettings", function(source)
    return withSession(source, function(session)
        return { ok = true, allPosts = wantsAllPosts(session.account) }
    end)
end)

lib.callback.register("tgiann-phone:kiwitterSetNotifySettings",
    ---@param data any
    function(source, data)
        return withSession(source, function(session)
            if type(data) ~= "table" or type(data.allPosts) ~= "boolean" then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            local settings = session.account.settings
            if settings.kiwitterAllPosts == data.allPosts then return { ok = true } end
            settings.kiwitterAllPosts = data.allPosts
            session.account:saveSettings(settings)
            return { ok = true }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterCreatePost",
    ---@param data any
    ---@return table
    function(source, data)
        return withProfile(source, function(_, profile)
            if type(data) ~= "table" then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            local post, err = createPostAs(source, profile, data)
            if not post then return { ok = false, error = err } end
            return { ok = true, post = post, message = post.kind == "reply" and "UI_SOCIAL_MSG_REPLIED" or "UI_SOCIAL_MSG_POSTED" }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterDeletePost",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local id = idOf(data)
            if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local row, err = SocialPosts.delete(APP, id, profile.id)
            if not row then return { ok = false, error = err } end
            KiwitterService.postRemoved(row)
            return { ok = true }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterRepost",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local id = idOf(data)
            local target = id and SocialPosts.getRow(APP, id)
            if target and target.kind == "repost" and target.quote_id then target = SocialPosts.getRow(APP, target.quote_id) end
            if not target then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local time = GetGameTimer()
            if lastRepost[profile.id] and time - lastRepost[profile.id] < REPOST_COOLDOWN then return { ok = false, error = "UI_SOCIAL_MSG_COOLDOWN" } end
            lastRepost[profile.id] = time

            local existing = SocialPosts.repostOf(APP, profile.id, target.id)
            local reposted
            if existing then
                local row, err = SocialPosts.delete(APP, existing, profile.id)
                if not row then return { ok = false, error = err } end
                KiwitterService.pushRemoved(existing)
                reposted = false
            else
                local post, err = SocialPosts.create(APP, profile.id, { kind = "repost", quoteId = target.id })
                if not post then return { ok = false, error = err } end
                KiwitterService.pushPost(post)
                if post.quote then Kiwitter:notify(target.profile_id, "repost", profile, post.quote) end
                reposted = true
            end
            KiwitterService.pushProfile(profile.id)
            KiwitterService.pushCount(target.id, "reposts")
            local counts = SocialPosts.countsOf(APP, { target.id })[target.id]
            return { ok = true, reposted = reposted, repostsCount = counts and counts.reposts or 0 }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterLike",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local id = idOf(data)
            local row = id and SocialPosts.getRow(APP, id)
            if not row then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local on = data.on == true
            local liked, count, changed = SocialReactions.set(APP, profile.id, row.id, "like", on)
            if liked == nil then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            if changed then
                broadcast({ type = "counts", id = row.id, counts = { likes = count } })
                if on then Kiwitter:notify(row.profile_id, "like", profile, { id = row.id }) end
            end
            return { ok = true, liked = liked, likesCount = count }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterBookmark",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local id = idOf(data)
            if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local bookmarked = SocialReactions.set(APP, profile.id, id, "bookmark", data.on == true)
            if bookmarked == nil then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            return { ok = true, bookmarked = bookmarked }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterBookmarks",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local items, hasMore = SocialPosts.reacted(APP, profile.id, "bookmark", type(data) == "table" and data.before or nil)
            return { ok = true, items = items, hasMore = hasMore }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterVote",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local id = idOf(data)
            if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local poll, err, counted = SocialPolls.vote(APP, profile.id, id, data.choice)
            if not poll then return { ok = false, error = err } end
            if counted then
                local shared = table.clone(poll)
                shared.myVote = nil
                broadcast({ type = "poll", id = id, poll = shared })
            end
            return { ok = true, poll = poll }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterViewed",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local time = GetGameTimer()
            if lastViewed[source] and time - lastViewed[source] < VIEW_RATE then return { ok = false, error = "UI_SOCIAL_MSG_COOLDOWN" } end
            if type(data) ~= "table" or type(data.ids) ~= "table" then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            lastViewed[source] = time
            ---@type integer[], table<integer, true>
            local ids, seen = {}, {}
            ---@type any[]
            local rawIds = data.ids
            for _, value in ipairs(rawIds) do
                local id = SocialPosts.cursor(value)
                if id and not seen[id] then
                    seen[id] = true
                    ids[#ids + 1] = id
                    if #ids >= VIEW_IDS_MAX then break end
                end
            end
            local newIds = SocialPosts.addViews(APP, profile.id, ids)
            if #newIds > 0 then queueViews(newIds) end
            return { ok = true }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterNotifications",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local items, hasMore = SocialNotifications.list(APP, profile.id, type(data) == "table" and data.before or nil)
            return { ok = true, items = items, hasMore = hasMore, unread = SocialNotifications.unread(APP, profile.id) }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterNotificationsSeen", function(source)
    return withProfile(source, function(_, profile)
        SocialNotifications.markSeen(APP, profile.id)
        return { ok = true }
    end)
end)

lib.callback.register("tgiann-phone:kiwitterFollow",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local id = idOf(data)
            if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local ok, err, added
            if data.follow == true then
                ok, err, added = SocialFollows.follow(APP, profile.id, id)
            else
                ok, err = SocialFollows.unfollow(APP, profile.id, id)
            end
            if not ok then return { ok = false, error = err } end
            local target = SocialProfiles.getById(APP, id)
            if not target then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            KiwitterService.pushProfile(profile.id)
            KiwitterService.pushProfile(target.id)
            if added then Kiwitter:notify(target.id, "follow", profile, nil) end
            return { ok = true, following = SocialFollows.isFollowing(APP, profile.id, id), followersCount = target.followers_count }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterSearchProfiles",
    ---@param data any
    function(source, data)
        return withSession(source, function()
            local query = type(data) == "table" and data.query or nil
            return { ok = true, items = SocialProfiles.search(APP, query) }
        end)
    end)

---@param data any
---@param key string
---@return any
local function field(data, key)
    return type(data) == "table" and data[key] or nil
end

---@param viewerId number?
---@param tag string
---@param before any
---@return table
local function hashtagResult(viewerId, tag, before)
    local items, hasMore = SocialDiscovery.hashtag(APP, viewerId, tag, before)
    return { ok = true, items = items, hasMore = hasMore, count = SocialDiscovery.tagCount(APP, tag) }
end

lib.callback.register("tgiann-phone:kiwitterSearchPosts",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, _, viewer)
            local query = SocialApp.trim(field(data, "query")) or ""
            local length = SocialApp.length(query) or 0
            if length < SEARCH_MIN then return { ok = false, error = "UI_SOCIAL_MSG_SEARCH_SHORT" } end
            if length > GetKiwitterLimits().searchMax then return { ok = false, error = "UI_SOCIAL_MSG_TOO_LONG" } end
            local viewerId = viewer and viewer.id or nil
            if query:sub(1, 1) == "#" then
                local tag = SocialDiscovery.cleanTag(query)
                if not tag then return { ok = true, items = {}, hasMore = false, count = 0 } end
                return hashtagResult(viewerId, tag, field(data, "before"))
            end
            local items, hasMore = SocialDiscovery.searchPosts(APP, viewerId, query, field(data, "before"))
            return { ok = true, items = items, hasMore = hasMore }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterHashtag",
    ---@param data any
    function(source, data)
        return withSession(source, function(_, _, viewer)
            local tag = SocialDiscovery.cleanTag(field(data, "tag"))
            if not tag then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            return hashtagResult(viewer and viewer.id or nil, tag, field(data, "before"))
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterExplore", function(source)
    return withSession(source, function(_, _, viewer)
        local now = GetGameTimer()
        if not trendsCache or now - trendsCache.at > TRENDS_TTL then
            trendsCache = { at = now, list = SocialDiscovery.trends(APP, GetKiwitterLimits().trendDays) }
        end
        return { ok = true, trends = trendsCache.list, suggestions = SocialDiscovery.suggestions(APP, viewer and viewer.id or nil) }
    end)
end)

---@param source number
---@param data any
---@param list fun(app: string, id: number, viewerId: number?, offset: any):SocialFollowItem[], boolean
---@return table
local function followList(source, data, list)
    return withSession(source, function(_, _, viewer)
        local id = idOf(data)
        if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
        local items, hasMore = list(APP, id, viewer and viewer.id or nil, field(data, "offset"))
        return { ok = true, items = items, hasMore = hasMore }
    end)
end

lib.callback.register("tgiann-phone:kiwitterFollowers",
    ---@param data any
    function(source, data)
        return followList(source, data, SocialFollows.followers)
    end)

lib.callback.register("tgiann-phone:kiwitterFollowing",
    ---@param data any
    function(source, data)
        return followList(source, data, SocialFollows.following)
    end)

lib.callback.register("tgiann-phone:kiwitterProfiles",
    ---@param data any
    function(source, data)
        return withSession(source, function()
            local raw = field(data, "ids")
            if type(raw) ~= "table" then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            ---@type any[]
            local rawIds = raw
            ---@type integer[], table<integer, true>
            local ids, seen = {}, {}
            for _, value in ipairs(rawIds) do
                local id = SocialPosts.cursor(value)
                if id and not seen[id] then
                    seen[id] = true
                    ids[#ids + 1] = id
                    if #ids >= PROFILES_MAX then break end
                end
            end
            local map = SocialProfiles.summariesOf(APP, ids)
            ---@type SocialProfileSummary[]
            local items = {}
            for _, id in ipairs(ids) do
                if map[id] then items[#items + 1] = map[id] end
            end
            return { ok = true, items = items }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterBlock",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local id = idOf(data)
            if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local on = field(data, "on") == true
            local ok, err = SocialBlocks.set(APP, profile.id, id, on)
            if not ok then return { ok = false, error = err } end
            local target = SocialProfiles.getById(APP, id)
            local me = SocialProfiles.getById(APP, profile.id)
            if not target or not me then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            pushToProfile(me.id, { type = "profile", profile = profileFor(target, me.id) })
            pushToProfile(target.id, { type = "profile", profile = profileFor(me, target.id) })
            KiwitterService.pushProfile(me.id)
            KiwitterService.pushProfile(target.id)
            return { ok = true, blocked = on, message = on and "UI_SOCIAL_MSG_BLOCKED_OK" or "UI_SOCIAL_MSG_UNBLOCKED" }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterBlocked", function(source)
    return withProfile(source, function(_, profile)
        return { ok = true, items = SocialBlocks.listOf(APP, profile.id) }
    end)
end)

lib.callback.register("tgiann-phone:kiwitterReport",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            if type(data) ~= "table" then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            local id, err, summary = SocialReports.add(APP, profile.id, data.kind, data.id, data.reason, data.note)
            if err == "UI_SOCIAL_MSG_REPORTED_ALREADY" then return { ok = true, message = err } end
            if not id then return { ok = false, error = err } end
            local note = SocialApp.trim(data.note)
            tgiLib.Log("kiwitterReports", t("LOG_KIWITTER_REPORT", id), {
                source = source,
                metadata = {
                    profile = ("@%s (#%d)"):format(profile.handle, profile.id),
                    reason = data.reason,
                    target = summary,
                    note = note ~= "" and note or nil,
                },
            })
            return { ok = true, message = "UI_SOCIAL_MSG_REPORTED" }
        end)
    end)

---Profile id inside a kiwitter address ("kiwitter:12" or "12").
---@param address any
---@return number?
local function profileIdOf(address)
    if type(address) ~= "string" then return nil end
    return SocialPosts.cursor(address:match("^kiwitter:(%d+)$") or address:match("^(%d+)$"))
end

---@param id number
---@return string
local function addressOf(id)
    return "kiwitter:" .. id
end

---`ownerId`: receiver of the request.
---`otherId`: sender.
---@param ownerId number
---@param otherId number
---@return "pending"|"accepted"|"declined"|nil
local function dmStatus(ownerId, otherId)
    return MySQL.scalar.await(
        "SELECT status FROM tgiann_phone_social_dm_requests WHERE app = ? AND owner_id = ? AND other_id = ?",
        { APP, ownerId, otherId }
    )
end

---@param ownerId number
---@param otherId number
---@param conversationId number
---@param status "pending"|"accepted"|"declined"
local function setDmStatus(ownerId, otherId, conversationId, status)
    MySQL.update.await(
        "INSERT INTO tgiann_phone_social_dm_requests (app, owner_id, other_id, conversation_id, status, created_at) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status)",
        { APP, ownerId, otherId, conversationId, status, SocialApp.now() }
    )
end

local kiwitterMessenger = CreatePhoneMessenger(APP, {
    resolveAddress = function(source)
        if not PhoneApps.isEnabled("kiwitter") then return nil end
        local profileId = profileOfSource(source)
        if not profileId or SocialBans.isBanned(APP, profileId) then return nil end
        return addressOf(profileId)
    end,
    resolveTarget = function(fromAddress, target)
        local fromId, id = profileIdOf(fromAddress), profileIdOf(target)
        if not fromId or not id or id == fromId then return nil end
        if not SocialProfiles.getById(APP, id) or SocialBlocks.eitherBlocked(APP, fromId, id) or SocialBans.isBanned(APP, id) then return nil end
        return addressOf(id)
    end,
    sourcesOf = function(address)
        ---@type number[]
        local sources = {}
        local id = profileIdOf(address)
        if not id then return sources end
        for _, accountId in ipairs(SocialLogins.accountsOf(APP, id)) do
            Sessions.forEachOfAccount(accountId, function(session)
                sources[#sources + 1] = session.source
            end)
        end
        return sources
    end,
    canMessage = function(fromAddress, toAddress)
        local fromId, toId = profileIdOf(fromAddress), profileIdOf(toAddress)
        if not fromId or not toId then return false, "UI_SOCIAL_MSG_FAILED" end
        if SocialBans.isBanned(APP, fromId) then return false, "UI_SOCIAL_MSG_BANNED" end
        if SocialBans.isBanned(APP, toId) then return false, "UI_SOCIAL_MSG_NOT_FOUND" end
        if SocialBlocks.eitherBlocked(APP, fromId, toId) then return false, "UI_SOCIAL_MSG_BLOCKED" end
        if dmStatus(toId, fromId) == "declined" then return false, "UI_SOCIAL_MSG_DM_DECLINED" end
        return true
    end,
    onSent = function(fromAddress, toAddress, message, isFirst)
        local fromId, toId = profileIdOf(fromAddress), profileIdOf(toAddress)
        if not fromId or not toId then return end
        local own = dmStatus(fromId, toId)
        if own and own ~= "accepted" then
            setDmStatus(fromId, toId, message.conversationId, "accepted")
        end
        if not isFirst or not GetKiwitterLimits().dmRequests or own then return end
        if dmStatus(toId, fromId) or SocialFollows.isFollowing(APP, toId, fromId) then return end
        MySQL.update.await(
            "INSERT IGNORE INTO tgiann_phone_social_dm_requests (app, owner_id, other_id, conversation_id, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)",
            { APP, toId, fromId, message.conversationId, SocialApp.now() }
        )
    end,
    decorateConversation = function(address, conversation)
        local ownerId, otherId = profileIdOf(address), profileIdOf(conversation.address)
        if not ownerId or not otherId then return conversation end
        local status = dmStatus(ownerId, otherId)
        if status == "pending" then conversation.request = true end
        if status == "declined" then conversation.declined = true end
        return conversation
    end,
    notify = function(address, message)
        local receiverId, senderId = profileIdOf(address), profileIdOf(message.sender)
        if not receiverId or not senderId then return end
        local status = dmStatus(receiverId, senderId)
        if status == "pending" or status == "declined" then return end
        local sender = SocialProfiles.getById(APP, senderId)
        if not sender then return end
        notifyProfile(receiverId, {
            app = APP,
            category = "message",
            title = sender.display_name,
            avatarUrl = sender.avatar_url or "",
            message = NotificationTextOf(message),
            clickData = { app = APP, conversationId = message.conversationId, tab = "messages" },
        })
    end,
})

lib.callback.register("tgiann-phone:kiwitterDmRequest",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local conversationId = SocialPosts.cursor(field(data, "conversationId"))
            local status = DM_ACTIONS[field(data, "action")]
            if not conversationId or not status then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            local address = addressOf(profile.id)
            if not kiwitterMessenger.isMember(address, conversationId) then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local otherId = profileIdOf(kiwitterMessenger.getOtherMember(address, conversationId))
            if not otherId then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            setDmStatus(profile.id, otherId, conversationId, status)
            return { ok = true }
        end)
    end)

---Extra perk lines of a plan from the admin panel, every language kept so the phone picks its own.
---@param plan SocialPlan
---@return table<string, string>[]
local function planExtraPerks(plan)
    ---@type table<string, string>[]
    local list = {}
    for _, entry in ipairs(GetKiwitterSettings().extraPerks[plan] or {}) do
        if type(entry.text) == "table" then list[#list + 1] = entry.text end
    end
    return list
end

---@param data any
---@return SocialPlan?
local function planOf(data)
    local plan = type(data) == "table" and data.plan or nil
    return SocialPlans.isPlan(plan) and plan or nil
end

lib.callback.register("tgiann-phone:kiwitterPlanInfo",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local plan = planOf(data)
            if not plan then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            local offer = planConfig(plan)
            return {
                ok = true,
                plan = plan,
                active = offer.active,
                price = offer.price,
                mode = offer.mode,
                periodDays = offer.periodDays,
                graceDays = tonumber(GetKiwitterPlanSettings(plan).graceDays) or 0,
                features = offer.features,
                extraPerks = planExtraPerks(plan),
                currencySymbol = offer.currencySymbol,
                status = SocialPlans.status(profile, plan),
            }
        end)
    end)

lib.callback.register("tgiann-phone:kiwitterPlanBuy",
    ---@param data any
    function(source, data)
        return withOwner(source, function(session, profile, accountId)
            local plan = planOf(data)
            if not plan or not session.citizenid then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
            local ok, err = SocialPlans.buy(APP, plan, profile, session.citizenid)
            if not ok then return { ok = false, error = err } end
            local row = SocialProfiles.getById(APP, profile.id) or profile
            KiwitterService.badgeChanged(row.id)
            if plan == "verified" then TriggerEvent("tgiann-phone:hook:socialVerified", APP, row.handle, true) end
            return { ok = true, message = ("UI_SOCIAL_MSG_%s_BOUGHT"):format(plan:upper()), status = SocialPlans.status(row, plan), profile = ownProfile(row, accountId) }
        end)
    end)

---@param source number
---@param data any
---@param action fun(app: string, plan: SocialPlan, row: SocialProfileRow):boolean, string?
---@param message string
---@return table
local function toggleRenewal(source, data, action, message)
    return withOwner(source, function(_, profile)
        local plan = planOf(data)
        if not plan then return { ok = false, error = "UI_SOCIAL_MSG_FAILED" } end
        local ok, err = action(APP, plan, profile)
        if not ok then return { ok = false, error = err } end
        local row = SocialProfiles.getById(APP, profile.id) or profile
        KiwitterService.badgeChanged(row.id)
        return { ok = true, message = message, status = SocialPlans.status(row, plan) }
    end)
end

lib.callback.register("tgiann-phone:kiwitterPlanCancel",
    ---@param data any
    function(source, data)
        return toggleRenewal(source, data, SocialPlans.cancel, "UI_SOCIAL_MSG_PLAN_CANCELLED")
    end)

lib.callback.register("tgiann-phone:kiwitterPlanResume",
    ---@param data any
    function(source, data)
        return toggleRenewal(source, data, SocialPlans.resume, "UI_SOCIAL_MSG_PLAN_RESUMED")
    end)

lib.callback.register("tgiann-phone:kiwitterEditPost",
    ---@param data any
    function(source, data)
        return withProfile(source, function(_, profile)
            local id = idOf(data)
            if not id then return { ok = false, error = "UI_SOCIAL_MSG_NOT_FOUND" } end
            local post, err = SocialPosts.edit(APP, id, profile.id, data.body)
            if not post then return { ok = false, error = err } end
            local shared = { type = "post", post = neutral(post) }
            for target in pairs(loaded) do
                send(target, profileOfSource(target) == profile.id and { type = "post", post = post } or shared)
            end
            return { ok = true, post = post, message = "UI_SOCIAL_MSG_EDITED" }
        end)
    end)

AddEventHandler("playerDropped", function()
    loaded[source] = nil
    lastViewed[source] = nil
    loginFails[source] = nil
end)
