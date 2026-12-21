-- Social app moderation (reports, closed reports, accounts) inside the tgiann-lib admin panel of a phone resource.
-- The lib social core answers through its SocialAdmin* exports; these files run inside the script that shows the tabs:
--   shared_scripts: after "@tgiann-lib/adminPanel/init.lua" and the languages, before the schema files:
--                   "@tgiann-phone-lib/adminPanel/social/schema.lua"
--   server_scripts: "@tgiann-phone-lib/adminPanel/social/server.lua"
--   client_scripts: "@tgiann-phone-lib/adminPanel/social/client.lua"
-- A schema file of the script calls PhoneSocialAdmin.add(spec) before AdminPanel.Define.

---@class (exact) PhoneSocialAdminApp
---@field app string
---@field label string language key of the app name
---@field icon? string

---@class (exact) PhoneSocialAdminSpec
---@field id string prefix of the files, tabs and actions ("kiwitter", "social")
---@field apps PhoneSocialAdminApp[]
---@field order number sidebar place of the first tab, the other two follow
---@field files table<string, table> the script's schema files
---@field tab fun(order: number, tab: table) adds a tab to the script's schema
---@field labels? { reports?: string, history?: string, accounts?: string } tab names (language keys)
---@field badges? boolean the government and business badge switches (Kiwitter)
---@field accountFields? table[] more fields on the account's badge card (Kiwitter premium)
---@field actions? string[] app actions those fields run (def.actions of RegisterSocialAdminModule)
---@field stats? boolean fill the socialStats lookup (key = app) for a notice field of the script
---@field appSet? table<string, PhoneSocialAdminApp>

-- A global: tgiann-phone loads this file too (@tgiann-phone-lib/adminPanel/social/schema.lua).
---@type PhoneSocialAdminTable
PhoneSocialAdmin = { specs = {} --[=[@as PhoneSocialAdminSpec[]]=] }
---@alias PhoneSocialAdminTable typeof PhoneSocialAdmin

-- The texts of these tabs live in tgiann-phone-lib; keys the script does not have join its languages.
-- rawget: a language table writes "[KEY] Missing translation" for a key it lacks
do
    local ok, texts = pcall(function() return exports["tgiann-phone-lib"]:SocialAdminTexts() end)
    if ok and type(texts) == "table" then
        for code, list in pairs(texts) do
            local own = config.langs[code]
            if own then
                for key, text in pairs(list) do
                    if rawget(own, key) == nil then rawset(own, key, text) end
                end
            end
        end
    end
end

local KEY = { keyMax = 60, keyPattern = "^[%w_]+:%d+$" }

---@param max? number
---@return table
local function text(max) return { type = "text", max = max or 200, optional = true } end
local NUMBER = { type = "number", optional = true }
local BOOL = { type = "bool", optional = true }

local REPORT_SECTIONS = {
    app = text(40), appText = text(80), id = NUMBER, kind = text(20), kindText = text(80),
    reason = text(80), reasonKey = text(120), reasonText = text(160), note = text(400),
    status = text(20), statusText = text(120), open = BOOL, isPost = BOOL, canRemove = BOOL,
    createdAt = NUMBER, resolvedAt = NUMBER, resolvedBy = text(80),
    reporter = text(80), subject = text(80), subjectId = NUMBER, targetId = NUMBER,
    targetText = text(6000), targetGone = BOOL, media = text(500),
    banUntil = NUMBER, banPermanent = BOOL, banText = text(200),
}

local ACCOUNT_SECTIONS = {
    app = text(40), appText = text(80), id = NUMBER, handle = text(80), name = text(120), email = text(120),
    citizenid = text(128), verified = BOOL, premium = BOOL, premiumUntil = NUMBER, premiumLifetime = BOOL,
    premiumAdmin = BOOL, premiumText = text(120), government = BOOL, business = BOOL,
    banned = BOOL, banUntil = NUMBER, banPermanent = BOOL, banReason = text(200), banText = text(200),
    postsCount = NUMBER, followersCount = NUMBER, createdAt = NUMBER,
    hasPassword = BOOL, otherLogins = NUMBER, passwordText = text(160),
}

---@param base table<string, any>
---@return table
local function file(base)
    ---@type table<string, any>
    local out = { store = "remote", keyMax = KEY.keyMax, keyPattern = KEY.keyPattern }
    for key, value in pairs(base) do out[key] = value end
    return out
end

---The ban form of a report and of an account.
---@param action string
---@return table
local function banButton(action)
    return {
        widget = "action", path = "id", action = action, button = "UI_ADMIN_SOCIAL_BAN", icon = "ban", tone = "danger", hint = "UI_ADMIN_SOCIAL_BAN_ANY_HINT",
        form = {
            title = "UI_ADMIN_SOCIAL_BAN", desc = "UI_ADMIN_SOCIAL_BAN_ANY_HINT",
            value = { duration = "permanent", days = 7, purgePosts = false },
            optional = { "reason" },
            fields = {
                { widget = "select", path = "duration", label = "UI_ADMIN_SOCIAL_BAN_DURATION", options = {
                    { value = "permanent", label = "UI_ADMIN_SOCIAL_BAN_PERMANENT" },
                    { value = "days", label = "UI_ADMIN_SOCIAL_PREMIUM_DAYS" },
                } },
                { widget = "number", path = "days", min = 1, max = 365, integer = true, label = "UI_ADMIN_SOCIAL_BAN_FOR_DAYS", hint = "UI_ADMIN_SOCIAL_BAN_FOR_DAYS_HINT", showIf = { path = "duration", equals = "days" } },
                { widget = "text", path = "reason", max = 200, label = "UI_ADMIN_SOCIAL_BAN_REASON" },
                { widget = "switch", path = "purgePosts", label = "UI_ADMIN_SOCIAL_BAN_PURGE", hint = "UI_ADMIN_SOCIAL_BAN_PURGE_HINT" },
            },
        },
    }
end

---Returns `cards`.
---@param spec PhoneSocialAdminSpec
---@param open boolean
---@return table[]
local function reportCards(spec, open)
    local multi = #spec.apps > 1
    local facts = {}
    if multi then facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_APP", path = "appText" } end
    facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_KIND", path = "kindText" }
    facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_REASON", path = "reasonText" }
    facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_NOTE", path = "note" }
    facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_REPORTED_BY", path = "reporter", mono = true }
    facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_SUBJECT", path = "subject", mono = true }
    facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_REPORTED_AT", path = "createdAt", format = "date" }
    if not open then
        facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_RESULT", path = "statusText" }
        facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_CLOSED_BY_LABEL", path = "resolvedBy" }
        facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_CLOSED_AT", path = "resolvedAt", format = "date" }
        facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_BAN_STATE", path = "banText" }
    end
    local cards = {
        { icon = "flag", title = "UI_ADMIN_SOCIAL_REPORT", fields = { { widget = "facts", path = "", rows = facts } } },
        { icon = "note-sticky", title = "UI_ADMIN_SOCIAL_CONTENT", fields = {
            { widget = "facts", path = "", rows = { { label = "UI_ADMIN_SOCIAL_CONTENT", path = "targetText" } } },
            { widget = "image", path = "", lookup = "socialMedia", showIf = { path = "media" } },
        } },
    }
    if open then
        local ban = banButton(spec.id .. "_reportBan")
        ban.showIf = { path = "subjectId" }
        cards[#cards + 1] = { icon = "scale-balanced", title = "UI_ADMIN_SOCIAL_DECIDE", fields = {
            { widget = "action", path = "id", action = spec.id .. "_reportDismiss", button = "UI_ADMIN_SOCIAL_NO_ACTION", icon = "check", hint = "UI_ADMIN_SOCIAL_NO_ACTION_HINT" },
            { widget = "action", path = "id", action = spec.id .. "_reportRemovePost", button = "UI_ADMIN_SOCIAL_REMOVE_POST", icon = "trash", tone = "danger",
              hint = "UI_ADMIN_SOCIAL_REMOVE_POST_HINT", confirm = "UI_ADMIN_SOCIAL_REMOVE_POST_CONFIRM", showIf = { path = "canRemove", equals = true } },
            ban,
        } }
    end
    return cards
end

---Returns `cards`.
---@param spec PhoneSocialAdminSpec
---@return table[]
local function accountCards(spec)
    local facts = {
        { label = "UI_ADMIN_SOCIAL_HANDLE", path = "handle", mono = true },
        { label = "UI_ADMIN_SOCIAL_NAME", path = "name" },
    }
    if #spec.apps > 1 then facts[#facts + 1] = { label = "UI_ADMIN_SOCIAL_APP", path = "appText" } end
    for _, row in ipairs({
        { label = "UI_ADMIN_SOCIAL_EMAIL", path = "email", mono = true },
        { label = "UI_ADMIN_SOCIAL_CITIZENID", path = "citizenid", mono = true },
        { label = "UI_ADMIN_SOCIAL_FOLLOWERS", path = "followersCount" },
        { label = "UI_ADMIN_SOCIAL_POSTS", path = "postsCount" },
        { label = "UI_ADMIN_SOCIAL_JOINED_AT", path = "createdAt", format = "date" },
        { label = "UI_ADMIN_SOCIAL_PREMIUM_STATE", path = "premiumText" },
        { label = "UI_ADMIN_SOCIAL_BAN_STATE", path = "banText" },
        { label = "UI_ADMIN_SOCIAL_PASSWORD", path = "passwordText" },
    }) do facts[#facts + 1] = row end

    local badges = { { widget = "switch", path = "verified", label = "UI_ADMIN_SOCIAL_VERIFIED", hint = "UI_ADMIN_SOCIAL_VERIFIED_HINT" } }
    if spec.badges then
        badges[#badges + 1] = { widget = "switch", path = "government", label = "UI_ADMIN_SOCIAL_BADGE_GOVERNMENT", hint = "UI_ADMIN_SOCIAL_BADGE_GOVERNMENT_HINT" }
        badges[#badges + 1] = { widget = "switch", path = "business", label = "UI_ADMIN_SOCIAL_BADGE_BUSINESS", hint = "UI_ADMIN_SOCIAL_BADGE_BUSINESS_HINT" }
    end
    for _, field in ipairs(spec.accountFields or {}) do badges[#badges + 1] = field end

    local ban = banButton(spec.id .. "_accountBan")
    ban.showIf = { path = "banned", notEquals = true }
    return {
        { icon = "user", title = "UI_ADMIN_SOCIAL_ACCOUNT", fields = { { widget = "facts", path = "", rows = facts } } },
        { icon = "check", title = "UI_ADMIN_SOCIAL_BADGES", fields = badges },
        { icon = "ban", title = "UI_ADMIN_SOCIAL_MODERATION", fields = {
            ban,
            { widget = "action", path = "id", action = spec.id .. "_accountUnban", button = "UI_ADMIN_SOCIAL_UNBAN", icon = "rotate-left",
              confirm = "UI_ADMIN_SOCIAL_UNBAN_ASK", showIf = { path = "banned", equals = true } },
            { widget = "notice", path = "", lookup = "socialPassword" },
            { widget = "action", path = "id", action = spec.id .. "_accountShowPassword", button = "UI_ADMIN_SOCIAL_PASSWORD_SHOW", icon = "eye", showIf = { path = "hasPassword", equals = true } },
            { widget = "action", path = "id", action = spec.id .. "_accountSetPassword", button = "UI_ADMIN_SOCIAL_PASSWORD_CHANGE", icon = "key",
              form = { title = "UI_ADMIN_SOCIAL_PASSWORD_CHANGE", desc = "UI_ADMIN_SOCIAL_PASSWORD_FORM_HINT", optional = { "password" }, fields = {
                  { widget = "text", path = "password", max = 40, mono = true, label = "UI_ADMIN_SOCIAL_PASSWORD_NEW" },
              } } },
        } },
    }
end

---Adds the reports, closed reports and accounts files and tabs of some social apps to the script's schema.
---@param spec PhoneSocialAdminSpec
function PhoneSocialAdmin.add(spec)
    assert(type(spec.id) == "string" and spec.id:match("^%a%w*$"), "PhoneSocialAdmin.add: id must be letters and digits")
    assert(type(spec.apps) == "table" and #spec.apps > 0, "PhoneSocialAdmin.add: apps required")
    spec.appSet = {}
    for _, entry in ipairs(spec.apps) do spec.appSet[entry.app] = entry end
    PhoneSocialAdmin.specs[#PhoneSocialAdmin.specs + 1] = spec

    local labels = spec.labels or {}
    -- several apps: the sidebar filter picks one of them ("" = all)
    local filter = nil
    if #spec.apps > 1 then
        local options = {}
        for i, entry in ipairs(spec.apps) do options[i] = { value = entry.app, label = entry.label, icon = entry.icon } end
        filter = { path = "app", options = options }
    end
    local multi = #spec.apps > 1
    ---Returns `the` (row lines, the app name only when there are several apps).
    ---@param ... string|false
    ---@return string[]
    local function sub(...)
        ---@type string[]
        local out = {}
        for _, line in ipairs({ ... }) do
            if line == "{appText}" and not multi then line = false end
            if line then out[#out + 1] = line end
        end
        return out
    end

    spec.files[spec.id .. "Reports"] = file({ labelPath = "reasonText", sections = REPORT_SECTIONS })
    spec.files[spec.id .. "History"] = file({ labelPath = "reasonText", sections = REPORT_SECTIONS })
    spec.files[spec.id .. "Accounts"] = file({ labelPath = "name", sections = ACCOUNT_SECTIONS })

    spec.tab(spec.order, {
        id = spec.id .. "Reports",
        file = spec.id .. "Reports",
        icon = "flag",
        label = labels.reports or "UI_ADMIN_SOCIAL_REPORTS",
        desc = "UI_ADMIN_SOCIAL_REPORTS_DESC",
        emptyText = "UI_ADMIN_SOCIAL_REPORT_PICK",
        noDelete = true,
        badge = { lookup = "socialBadges", key = spec.id .. "Reports" },
        list = {
            sub = sub("{appText}", "{kindText}", "{subject}"),
            filter = filter,
            chips = { { when = "targetGone", text = { lang = "UI_ADMIN_SOCIAL_GONE_CHIP" }, tone = "neutral" } },
        },
        cards = reportCards(spec, true),
    })
    spec.tab(spec.order + 0.1, {
        id = spec.id .. "History",
        file = spec.id .. "History",
        icon = "rotate-left",
        label = labels.history or "UI_ADMIN_SOCIAL_HISTORY",
        desc = "UI_ADMIN_SOCIAL_HISTORY_DESC",
        emptyText = "UI_ADMIN_SOCIAL_REPORT_PICK",
        noDelete = true,
        list = { sub = sub("{appText}", "{statusText}", "{subject}"), filter = filter },
        cards = reportCards(spec, false),
    })
    spec.tab(spec.order + 0.2, {
        id = spec.id .. "Accounts",
        file = spec.id .. "Accounts",
        icon = "users",
        label = labels.accounts or "UI_ADMIN_SOCIAL_ACCOUNTS",
        desc = "UI_ADMIN_SOCIAL_ACCOUNTS_DESC",
        emptyText = "UI_ADMIN_SOCIAL_ACCOUNT_PICK",
        noDelete = true,
        list = {
            minSearch = 2,
            sub = sub("{handle}", "{appText}", "{email}"),
            filter = filter,
            chips = {
                { when = "verified", text = { lang = "UI_ADMIN_SOCIAL_VERIFIED" }, tone = "accent" },
                { when = "premium", text = { lang = "UI_ADMIN_SOCIAL_PREMIUM" }, tone = "accent" },
                { when = "banned", text = { lang = "UI_ADMIN_SOCIAL_BANNED_CHIP" }, tone = "bad" },
            },
        },
        cards = accountCards(spec),
    })
end
