-- Kiwitter in the phone admin panel: app limits, the Premium and verified badge sale, what every badge unlocks
-- (data/kiwitter.json, server only, server/admin/kiwitter.lua) and the moderation tabs of tgiann-phone-lib (reports,
-- closed reports, accounts with Premium and badges).

---@param min number
---@param max number
---@return table
local function int(min, max) return { type = "number", min = min, max = max, integer = true } end

local FEATURES = {
    type = "object",
    fields = {
        edit = { type = "bool" }, editMinutes = int(1, 1440),
        longPosts = { type = "bool" }, bodyMax = int(1, 5000),
        moreMedia = { type = "bool" }, mediaMax = int(1, 10),
        highlight = { type = "bool" },
    },
}

local PLAN = {
    type = "object",
    fields = {
        active = { type = "bool" },
        price = int(0, 10000000),
        mode = { type = "enum", values = { "once", "timed", "subscription" } },
        periodDays = int(1, 365),
        graceDays = int(0, 30),
        moneyType = { type = "enum", values = { "bank", "cash", "custom" } },
        customAccount = { type = "text", max = 30, pattern = "^[%w_]*$" },
        currencySymbol = { type = "text", max = 8 },
        features = FEATURES,
    },
}

local REPORT_REASONS = { "spam", "harassment", "hate", "violence", "nudity", "scam", "other" }
PhoneAdmin.options.kiwitterReportReasons = {}
for _, reason in ipairs(REPORT_REASONS) do
    PhoneAdmin.options.kiwitterReportReasons[#PhoneAdmin.options.kiwitterReportReasons + 1] = { value = reason, label = "UI_SOCIAL_REPORT_" .. reason:upper() }
end

-- extra lines under the built-in perks of a plan page, one text per language
local PERKS = { type = "list", max = 10, of = { type = "object", fields = { text = { type = "langText", max = 120 } } } }
local HEX = { type = "name", max = 7, pattern = "^#%x%x%x%x%x%x$", err = "UI_ADMIN_ERR_HEX_COLOR" }
local URL = { type = "text", min = 0, max = 300 }

---@param on boolean
---@return table
local function features(on)
    return { edit = on, editMinutes = 60, longPosts = on, bodyMax = 1000, moreMedia = on, mediaMax = 4, highlight = on }
end

PhoneAdmin.files.kiwitter = {
    kind = "settings",
    path = "data/kiwitter.json",
    sync = "admin",
    defaults = {
        limits = { bodyMax = 280, mediaMax = 2, bioMax = 160, postCooldown = 10, pollMaxOptions = 4, pollMaxDays = 7, dmRequests = true, trendDays = 7, searchMax = 60, maxProfilesPerAccount = 3 },
        premium = { active = true, price = 2500, mode = "subscription", periodDays = 30, graceDays = 3, moneyType = "bank", customAccount = "", currencySymbol = "", features = features(true) },
        verified = { active = false, price = 500, mode = "once", periodDays = 30, graceDays = 3, moneyType = "bank", customAccount = "", currencySymbol = "", features = features(false) },
        government = features(false),
        business = features(false),
        posting = { reportReasons = { "spam", "harassment", "hate", "violence", "nudity", "scam", "other" }, notifyAllPosts = false },
        extraPerks = {
            premium = {},
            verified = { { text = { en = "Share ad posts for your business", tr = "İşletmen için reklam gönderisi paylaşabilme" } } },
        },
        discordFeed = {
            username = "Kiwitter", avatarUrl = "", footerText = "Kiwitter", iconUrl = "",
            color = "#1D9BF0", premiumColorActive = true, premiumColor = "#F4B400",
            includeReplies = false, includeQuotes = true, deleteOnPostDelete = true, deleteOnAccountDelete = true, deleteOnBan = true,
        },
    },
    sections = {
        limits = {
            type = "object",
            fields = {
                bodyMax = int(1, 5000), mediaMax = int(0, 10), bioMax = int(1, 160), postCooldown = int(1, 3600),
                pollMaxOptions = int(2, 10), pollMaxDays = int(1, 30), trendDays = int(1, 30), searchMax = int(1, 200),
                maxProfilesPerAccount = int(1, 20), dmRequests = { type = "bool" },
            },
        },
        premium = PLAN,
        verified = PLAN,
        government = FEATURES,
        business = FEATURES,
        posting = { type = "object", fields = {
            reportReasons = { type = "list", min = 1, max = #REPORT_REASONS, of = { type = "enum", values = REPORT_REASONS } },
            notifyAllPosts = { type = "bool" },
        } },
        extraPerks = { type = "object", fields = { premium = PERKS, verified = PERKS } },
        discordFeed = { type = "object", fields = {
            username = { type = "text", max = 80 }, avatarUrl = URL, footerText = { type = "text", min = 0, max = 80 }, iconUrl = URL,
            color = HEX, premiumColorActive = { type = "bool" }, premiumColor = HEX,
            includeReplies = { type = "bool" }, includeQuotes = { type = "bool" },
            deleteOnPostDelete = { type = "bool" }, deleteOnAccountDelete = { type = "bool" }, deleteOnBan = { type = "bool" },
        } },
    },
}

---Extra perk lines of a plan page: a list of texts per language.
---@param path string
---@param label string
---@return table
local function perksList(path, label)
    return { widget = "list", path = path, label = label, max = 10, addLabel = "UI_ADMIN_KIWI_PERK_ADD", empty = "UI_ADMIN_KIWI_PERKS_EMPTY", newRow = { text = "New perk" },
        rows = {}, rowTitle = "{text}",
        detail = { title = "{text}", cards = {
            { icon = "star", title = "UI_ADMIN_KIWI_PERK", fields = {
                { widget = "langText", path = "text", max = 120, label = "UI_ADMIN_KIWI_PERK_TEXT", hint = "UI_ADMIN_KIWI_PERK_TEXT_HINT" },
            } },
        } } }
end

local PREMIUM_COLOR = { path = "discordFeed.premiumColorActive", equals = true }

---What holding a badge unlocks, under `base` ("premium.features", "government").
---@param base string
---@return table[]
local function featureFields(base)
    ---@param name string
    ---@return string
    local function at(name) return base .. "." .. name end
    return {
        { widget = "switch", path = at("edit"), label = "UI_ADMIN_SOCIAL_FEATURE_EDIT", hint = "UI_ADMIN_SOCIAL_FEATURE_EDIT_HINT" },
        { widget = "number", path = at("editMinutes"), min = 1, max = 1440, integer = true, label = "UI_ADMIN_SOCIAL_EDIT_MINUTES", hint = "UI_ADMIN_SOCIAL_EDIT_MINUTES_HINT", showIf = { path = at("edit"), equals = true } },
        { widget = "switch", path = at("longPosts"), label = "UI_ADMIN_SOCIAL_FEATURE_LONG", hint = "UI_ADMIN_SOCIAL_FEATURE_LONG_HINT" },
        { widget = "number", path = at("bodyMax"), min = 1, max = 5000, integer = true, label = "UI_ADMIN_SOCIAL_FEATURE_BODY_MAX", hint = "UI_ADMIN_SOCIAL_FEATURE_BODY_MAX_HINT", showIf = { path = at("longPosts"), equals = true } },
        { widget = "switch", path = at("moreMedia"), label = "UI_ADMIN_SOCIAL_FEATURE_MEDIA", hint = "UI_ADMIN_SOCIAL_FEATURE_MEDIA_HINT" },
        { widget = "number", path = at("mediaMax"), min = 1, max = 10, integer = true, label = "UI_ADMIN_SOCIAL_FEATURE_MEDIA_MAX", hint = "UI_ADMIN_SOCIAL_FEATURE_MEDIA_MAX_HINT", showIf = { path = at("moreMedia"), equals = true } },
        { widget = "switch", path = at("highlight"), label = "UI_ADMIN_SOCIAL_FEATURE_HIGHLIGHT", hint = "UI_ADMIN_SOCIAL_FEATURE_HIGHLIGHT_HINT" },
    }
end

---Sale of a plan (premium, verified): price, how it is sold and paid, then what it unlocks.
---@param plan string
---@param activeLabel string
---@return table[]
local function planFields(plan, activeLabel)
    ---@param name string
    ---@return string
    local function at(name) return plan .. "." .. name end
    local fields = {
        { widget = "switch", path = at("active"), label = activeLabel },
        { widget = "number", path = at("price"), min = 0, max = 10000000, integer = true, label = "UI_ADMIN_SOCIAL_PRICE" },
        { widget = "select", path = at("mode"), label = "UI_ADMIN_SOCIAL_MODE", hint = "UI_ADMIN_SOCIAL_MODE_HINT", options = {
            { value = "once", label = "UI_ADMIN_SOCIAL_MODE_ONCE" },
            { value = "timed", label = "UI_ADMIN_SOCIAL_MODE_TIMED" },
            { value = "subscription", label = "UI_ADMIN_SOCIAL_MODE_SUB" },
        } },
        { widget = "number", path = at("periodDays"), min = 1, max = 365, integer = true, label = "UI_ADMIN_SOCIAL_PERIOD", hint = "UI_ADMIN_SOCIAL_PERIOD_ANY_HINT", showIf = { path = at("mode"), notEquals = "once" } },
        { widget = "number", path = at("graceDays"), min = 0, max = 30, integer = true, label = "UI_ADMIN_SOCIAL_GRACE", hint = "UI_ADMIN_SOCIAL_GRACE_HINT", showIf = { path = at("mode"), equals = "subscription" } },
        { widget = "select", path = at("moneyType"), label = "UI_ADMIN_SOCIAL_MONEY", hint = "UI_ADMIN_SOCIAL_MONEY_HINT", options = {
            { value = "bank", label = "UI_ADMIN_SOCIAL_MONEY_BANK" },
            { value = "cash", label = "UI_ADMIN_SOCIAL_MONEY_CASH" },
            { value = "custom", label = "UI_ADMIN_SOCIAL_MONEY_CUSTOM" },
        } },
        { widget = "text", path = at("customAccount"), max = 30, mono = true, label = "UI_ADMIN_SOCIAL_CUSTOM_ACCOUNT", hint = "UI_ADMIN_SOCIAL_CUSTOM_ACCOUNT_HINT", showIf = { path = at("moneyType"), equals = "custom" } },
        { widget = "text", path = at("currencySymbol"), max = 8, label = "UI_ADMIN_SOCIAL_CURRENCY_SYMBOL", hint = "UI_ADMIN_SOCIAL_CURRENCY_SYMBOL_HINT", showIf = { path = at("moneyType"), equals = "custom" } },
    }
    for _, field in ipairs(featureFields(at("features"))) do fields[#fields + 1] = field end
    return fields
end

PhoneAdmin.tab(20, {
    id = "kiwitter",
    file = "kiwitter",
    icon = "dove",
    label = "UI_ADMIN_MODULE_KIWITTER",
    desc = "UI_ADMIN_MODULE_KIWITTER_DESC",
    cards = {
        { icon = "chart-simple", title = "UI_ADMIN_SOCIAL_STATS", fields = {
            { widget = "notice", path = "", lookup = "socialStats", key = "kiwitter" },
        } },
        { icon = "sliders", title = "UI_ADMIN_SOCIAL_LIMITS", desc = "UI_ADMIN_SOCIAL_LIMITS_DESC", fields = {
            { widget = "number", path = "limits.bodyMax", min = 1, max = 5000, integer = true, label = "UI_ADMIN_SOCIAL_LIMIT_BODY_MAX", hint = "UI_ADMIN_SOCIAL_LIMIT_BODY_MAX_HINT" },
            { widget = "number", path = "limits.mediaMax", min = 0, max = 10, integer = true, label = "UI_ADMIN_SOCIAL_LIMIT_MEDIA_MAX", hint = "UI_ADMIN_SOCIAL_LIMIT_MEDIA_MAX_HINT" },
            { widget = "number", path = "limits.bioMax", min = 1, max = 160, integer = true, label = "UI_ADMIN_SOCIAL_LIMIT_BIO_MAX", hint = "UI_ADMIN_SOCIAL_LIMIT_BIO_MAX_HINT" },
            { widget = "number", path = "limits.postCooldown", min = 1, max = 3600, integer = true, label = "UI_ADMIN_SOCIAL_LIMIT_POST_COOLDOWN", hint = "UI_ADMIN_SOCIAL_LIMIT_POST_COOLDOWN_HINT" },
            { widget = "number", path = "limits.pollMaxOptions", min = 2, max = 10, integer = true, label = "UI_ADMIN_SOCIAL_LIMIT_POLL_OPTIONS", hint = "UI_ADMIN_SOCIAL_LIMIT_POLL_OPTIONS_HINT" },
            { widget = "number", path = "limits.pollMaxDays", min = 1, max = 30, integer = true, label = "UI_ADMIN_SOCIAL_LIMIT_POLL_DAYS", hint = "UI_ADMIN_SOCIAL_LIMIT_POLL_DAYS_HINT" },
            { widget = "number", path = "limits.trendDays", min = 1, max = 30, integer = true, label = "UI_ADMIN_SOCIAL_LIMIT_TREND_DAYS", hint = "UI_ADMIN_SOCIAL_LIMIT_TREND_DAYS_HINT" },
            { widget = "number", path = "limits.searchMax", min = 1, max = 200, integer = true, label = "UI_ADMIN_SOCIAL_LIMIT_SEARCH_MAX", hint = "UI_ADMIN_SOCIAL_LIMIT_SEARCH_MAX_HINT" },
            { widget = "number", path = "limits.maxProfilesPerAccount", min = 1, max = 20, integer = true, label = "UI_ADMIN_SOCIAL_LIMIT_MAX_PROFILES", hint = "UI_ADMIN_SOCIAL_LIMIT_MAX_PROFILES_HINT" },
            { widget = "switch", path = "limits.dmRequests", label = "UI_ADMIN_SOCIAL_LIMIT_DM_REQUESTS", hint = "UI_ADMIN_SOCIAL_LIMIT_DM_REQUESTS_HINT" },
        } },
        { icon = "flag", title = "UI_ADMIN_KIWI_POSTING", desc = "UI_ADMIN_KIWI_POSTING_DESC", fields = {
            { widget = "checklist", path = "posting.reportReasons", source = "options:kiwitterReportReasons", label = "UI_ADMIN_KIWI_REASONS", hint = "UI_ADMIN_KIWI_REASONS_HINT" },
            { widget = "switch", path = "posting.notifyAllPosts", label = "UI_ADMIN_KIWI_ALL_POSTS", hint = "UI_ADMIN_KIWI_ALL_POSTS_HINT" },
        } },
        { icon = "star", title = "UI_ADMIN_SOCIAL_PREMIUM", desc = "UI_ADMIN_SOCIAL_PREMIUM_DESC", fields = planFields("premium", "UI_ADMIN_SOCIAL_PREMIUM_ACTIVE") },
        { icon = "check", title = "UI_ADMIN_SOCIAL_VERIFIED_SALE", desc = "UI_ADMIN_SOCIAL_VERIFIED_SALE_DESC", fields = planFields("verified", "UI_ADMIN_SOCIAL_VERIFIED_SALE_ACTIVE") },
        { icon = "building-columns", title = "UI_ADMIN_SOCIAL_BADGE_GOVERNMENT_FEATURES", desc = "UI_ADMIN_SOCIAL_BADGE_FEATURES_DESC", fields = featureFields("government") },
        { icon = "briefcase", title = "UI_ADMIN_SOCIAL_BADGE_BUSINESS_FEATURES", desc = "UI_ADMIN_SOCIAL_BADGE_FEATURES_DESC", fields = featureFields("business") },
        { icon = "list-check", title = "UI_ADMIN_KIWI_PERKS", desc = "UI_ADMIN_KIWI_PERKS_DESC", fields = {
            perksList("extraPerks.premium", "UI_ADMIN_KIWI_PERKS_PREMIUM"),
            perksList("extraPerks.verified", "UI_ADMIN_KIWI_PERKS_VERIFIED"),
        } },
        { icon = "discord", title = "UI_ADMIN_KIWI_DISCORD", desc = "UI_ADMIN_KIWI_DISCORD_DESC", fields = {
            { widget = "text", path = "discordFeed.username", max = 80, label = "UI_ADMIN_KIWI_DISCORD_NAME" },
            { widget = "text", path = "discordFeed.avatarUrl", max = 300, mono = true, label = "UI_ADMIN_KIWI_DISCORD_AVATAR", hint = "UI_ADMIN_KIWI_DISCORD_AVATAR_HINT" },
            { widget = "text", path = "discordFeed.footerText", max = 80, label = "UI_ADMIN_KIWI_DISCORD_FOOTER" },
            { widget = "text", path = "discordFeed.iconUrl", max = 300, mono = true, label = "UI_ADMIN_KIWI_DISCORD_ICON", hint = "UI_ADMIN_KIWI_DISCORD_ICON_HINT" },
            { widget = "color", path = "discordFeed.color", css = true, label = "UI_ADMIN_KIWI_DISCORD_COLOR" },
            { widget = "switch", path = "discordFeed.premiumColorActive", label = "UI_ADMIN_KIWI_DISCORD_PREMIUM", hint = "UI_ADMIN_KIWI_DISCORD_PREMIUM_HINT" },
            { widget = "color", path = "discordFeed.premiumColor", css = true, label = "UI_ADMIN_KIWI_DISCORD_PREMIUM_COLOR", showIf = PREMIUM_COLOR },
            { widget = "switch", path = "discordFeed.includeReplies", label = "UI_ADMIN_KIWI_DISCORD_REPLIES" },
            { widget = "switch", path = "discordFeed.includeQuotes", label = "UI_ADMIN_KIWI_DISCORD_QUOTES" },
            { widget = "switch", path = "discordFeed.deleteOnPostDelete", label = "UI_ADMIN_KIWI_DISCORD_DEL_POST", hint = "UI_ADMIN_KIWI_DISCORD_DEL_POST_HINT" },
            { widget = "switch", path = "discordFeed.deleteOnAccountDelete", label = "UI_ADMIN_KIWI_DISCORD_DEL_ACCOUNT" },
            { widget = "switch", path = "discordFeed.deleteOnBan", label = "UI_ADMIN_KIWI_DISCORD_DEL_BAN", hint = "UI_ADMIN_KIWI_DISCORD_DEL_BAN_HINT" },
        } },
    },
})

PhoneSocialAdmin.add({
    id = "kiwitter",
    apps = { { app = "kiwitter", label = "UI_ADMIN_MODULE_KIWITTER", icon = "dove" } },
    order = 21,
    files = PhoneAdmin.files,
    tab = PhoneAdmin.tab,
    labels = { reports = "UI_ADMIN_KIWITTER_REPORTS", history = "UI_ADMIN_KIWITTER_HISTORY", accounts = "UI_ADMIN_KIWITTER_ACCOUNTS" },
    badges = true,
    stats = true,
    actions = { "setPremium" },
    accountFields = {
        { widget = "action", path = "id", action = "kiwitter_setPremium", button = "UI_ADMIN_SOCIAL_PREMIUM_SET", icon = "star",
          form = { title = "UI_ADMIN_SOCIAL_PREMIUM_SET", desc = "UI_ADMIN_SOCIAL_PREMIUM_SET_HINT", value = { mode = "permanent" }, fields = {
              { widget = "select", path = "mode", label = "UI_ADMIN_SOCIAL_PREMIUM_STATE", options = {
                  { value = "permanent", label = "UI_ADMIN_SOCIAL_PREMIUM_PERMANENT" },
                  { value = "days", label = "UI_ADMIN_SOCIAL_PREMIUM_DAYS" },
                  { value = "revoke", label = "UI_ADMIN_SOCIAL_PREMIUM_OFF" },
              } },
              { widget = "number", path = "days", min = 1, max = 365, integer = true, label = "UI_ADMIN_SOCIAL_PREMIUM_DAYS_COUNT", showIf = { path = "mode", equals = "days" } },
          } } },
    },
})
