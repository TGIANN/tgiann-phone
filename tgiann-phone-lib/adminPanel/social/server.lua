-- Server part of the social moderation tabs (adminPanel/social/schema.lua): database rows through the lib's
-- SocialAdmin* exports one page at a time, the buttons through <resource>:socialAdmin, the badge switches through
-- OnApplied. Only the asking admin sees what the buttons answer.

local LIB = "tgiann-phone-lib"

---A panel text in the server language, for lines the panel shows as they are ("Banned until {0}").
---rawget: the language table writes "[KEY] Missing translation" for a key it lacks
---@param key string
---@param ... any
---@return string
local function say(key, ...)
    local own, en = config.langs[config.lang] or {}, config.langs.en or {}
    local value = rawget(own, key) or rawget(en, key) or key
    local args = { ... }
    return (tostring(value):gsub("{(%d+)}",
        ---@param i string
        ---@return string
        function(i) return tostring(args[(tonumber(i) or 0) + 1] or "") end))
end

---`ms`: database time stamp in milliseconds.
---@param ms any
---@return string
local function dateOf(ms)
    local value = tonumber(ms)
    if not value then return "" end
    return os.date("%d.%m.%Y %H:%M", math.floor(value / 1000)) --@as string
end

---`key`: "<app>:<id>".
---Returns `app`, `id`.
---@param key any
---@return string?, number?
local function parseKey(key)
    if type(key) ~= "string" or #key > 60 then return nil, nil end
    local app, id = key:match("^([%w_]+):(%d+)$")
    id = math.tointeger(tonumber(id))
    if not id or id > 2147483647 then return nil, nil end
    return app, id
end

---@param spec PhoneSocialAdminSpec
---@param filter string
---@return string[]
local function appsOf(spec, filter)
    if filter ~= "" and spec.appSet[filter] then return { filter } end
    ---@type table<integer, string>
    local list = {}
    for i, entry in ipairs(spec.apps) do list[i] = entry.app end
    return list
end

---@param spec PhoneSocialAdminSpec
---@param app string
---@return string
local function appText(spec, app)
    local entry = spec.appSet[app]
    return entry and say(entry.label) or app
end

---@param ban { banUntil?: number, banPermanent?: boolean }
---@return string
local function banText(ban)
    if ban.banPermanent then return say("UI_ADMIN_SOCIAL_BANNED_PERMANENT") end
    if ban.banUntil then return say("UI_ADMIN_SOCIAL_BANNED_UNTIL", dateOf(ban.banUntil)) end
    return ""
end

---@param spec PhoneSocialAdminSpec
---@param key string
---@param r PhoneSocialAdminReport
---@return PhoneSocialAdminReport
local function reportRecord(spec, key, r)
    r.appText = appText(spec, r.app)
    r.kindText = say("UI_ADMIN_SOCIAL_KIND_" .. tostring(r.kind):upper())
    r.reasonText = say(r.reasonKey)
    r.statusText = say("UI_ADMIN_SOCIAL_STATUS_" .. tostring(r.status):upper())
    r.canRemove = r.isPost == true and r.targetGone ~= true
    if r.targetGone and (r.targetText or "") == "" then r.targetText = say("UI_ADMIN_SOCIAL_TARGET_GONE") end
    r.banText = r.status == "banned" and banText(r) or ""
    if r.media then AdminPanel.SetLookup("socialMedia", key, r.media) end
    return r
end

---@param spec PhoneSocialAdminSpec
---@param a PhoneSocialAdminAccount
---@return PhoneSocialAdminAccount
local function accountRecord(spec, a)
    a.appText = appText(spec, a.app)
    if (a.name or "") == "" then a.name = a.handle end
    if a.premiumLifetime then
        a.premiumText = say("UI_ADMIN_SOCIAL_PREMIUM_PERMANENT")
    elseif a.premium and a.premiumUntil then
        a.premiumText = say("UI_ADMIN_SOCIAL_PREMIUM_UNTIL", dateOf(a.premiumUntil))
    elseif a.premium ~= nil then
        a.premiumText = say(a.premium and "UI_ADMIN_SOCIAL_PREMIUM_ON" or "UI_ADMIN_SOCIAL_PREMIUM_OFF")
    end
    a.banText = a.banned and banText(a) or say("UI_ADMIN_SOCIAL_NOT_BANNED")
    if a.hasPassword ~= nil then
        a.passwordText = say(a.hasPassword and "UI_ADMIN_SOCIAL_PASSWORD_ON" or "UI_ADMIN_SOCIAL_PASSWORD_OFF")
        if (a.otherLogins or 0) > 0 then a.passwordText = a.passwordText .. ", " .. say("UI_ADMIN_SOCIAL_PASSWORD_OTHERS", a.otherLogins) end
    end
    return a
end

---After a button or switch changed an account: open panels get the fresh record.
---@param spec PhoneSocialAdminSpec
---@param app string
---@param id number
local function refreshAccount(spec, app, id)
    local file, key = spec.id .. "Accounts", app .. ":" .. id
    if not AdminPanel.Get(file, key) then return end
    local account = exports[LIB]:SocialAdminAccount(app, id)
    if account then AdminPanel.Commit({ file = file, action = "create", key = key, value = accountRecord(spec, account) }) end
end

---@param spec PhoneSocialAdminSpec
---@return number
local function openReports(spec)
    return exports[LIB]:SocialAdminOpenReports(appsOf(spec, ""))
end

AdminPanel.Lookup("socialBadges", function()
    ---@type table<string, number>
    local counts = {}
    for _, spec in ipairs(PhoneSocialAdmin.specs) do counts[spec.id .. "Reports"] = openReports(spec) end
    return counts
end)

-- the first picture of a reported post (record key -> url), filled as rows are read
AdminPanel.Lookup("socialMedia", function() return {} end)

-- Overview line of an app (accounts, active premium, posts today) for a notice field with key = the app
AdminPanel.Lookup("socialStats", function()
    ---@type table<string, { text: string, args: any[], tone: string }>
    local out = {}
    for _, spec in ipairs(PhoneSocialAdmin.specs) do
        if spec.stats then
            for _, entry in ipairs(spec.apps) do
                local stats = exports[LIB]:SocialAdminStats(entry.app)
                if stats then out[entry.app] = { text = "UI_ADMIN_SOCIAL_STATS_LINE", args = { stats.profiles, stats.premiumActive, stats.postsToday }, tone = "info" } end
            end
        end
    end
    return out
end)

-- Reports opened or closed anywhere (a player, the panel, auto moderation): the badge follows, closed ones leave the
-- open list of every panel
AddEventHandler("tgiann-phone-lib:social:reports", function(app, change)
    if not AdminPanel.ready or type(change) ~= "table" then return end
    for _, spec in ipairs(PhoneSocialAdmin.specs) do
        if spec.appSet[app] then
            local file = spec.id .. "Reports"
            ---@type any[]
            local closed = type(change.closed) == "table" and change.closed or {}
            for _, id in ipairs(closed) do
                local key = app .. ":" .. tostring(id)
                if AdminPanel.Get(file, key) then AdminPanel.Commit({ file = file, action = "delete", key = key }) end
            end
            if next(AdminPanel.watchers) then AdminPanel.SetLookup("socialBadges", file, openReports(spec)) end
        end
    end
end)

---@type table<string, PhoneSocialAdminSpec>
local specById = {}

for _, spec in ipairs(PhoneSocialAdmin.specs) do
    specById[spec.id] = spec
    local reports, history, accounts = spec.id .. "Reports", spec.id .. "History", spec.id .. "Accounts"

    ---@param closed boolean
    ---@return fun(src: number, query: table):table
    local function reportPage(closed)
        return function(_, query)
            local items, cursor = exports[LIB]:SocialAdminReports(appsOf(spec, query.filter), closed, query.cursor)
            local rows = {}
            for i, r in ipairs(items or {}) do
                local key = r.app .. ":" .. r.id
                rows[i] = { key = key, record = reportRecord(spec, key, r) }
            end
            return { rows = rows, cursor = cursor }
        end
    end

    ---@param closed boolean
    ---@return fun(src: number, key: string):table?
    local function reportFetch(closed)
        return function(_, key)
            local app, id = parseKey(key)
            if not app or not spec.appSet[app] then return nil end
            local r = exports[LIB]:SocialAdminReport(app, id)
            -- a report that changed list (closed meanwhile) is gone from this one
            if not r or r.open == closed then return nil end
            return reportRecord(spec, key, r)
        end
    end

    AdminPanel.OnQuery(reports, reportPage(false))
    AdminPanel.OnQuery(history, reportPage(true))
    AdminPanel.OnFetch(reports, reportFetch(false))
    AdminPanel.OnFetch(history, reportFetch(true))
    for _, file in ipairs({ reports, history }) do
        AdminPanel.Rule(file, function()
            return false, "ADMIN_ERR_INVALID", "reports are closed with the buttons only"
        end)
    end

    AdminPanel.OnQuery(accounts,
        ---@param _ number
        ---@param query AdminPanelQuery
        ---@return table
        function(_, query)
            local search = tgiLib.trim(query.search)
            if #search < 2 then return { rows = {} } end
            local rows = {}
            for i, a in ipairs(exports[LIB]:SocialAdminAccounts(appsOf(spec, query.filter), search) or {}) do
                rows[i] = { key = a.app .. ":" .. a.id, record = accountRecord(spec, a) }
            end
            return { rows = rows }
        end)

    AdminPanel.OnFetch(accounts,
        ---@param _ number
        ---@param key string
        ---@return table?
        function(_, key)
            local app, id = parseKey(key)
            if not app or not spec.appSet[app] then return nil end
            local account = exports[LIB]:SocialAdminAccount(app, id)
            return account and accountRecord(spec, account) or nil
        end)

    -- only the badge switches are edited by hand; the rest are buttons
    local switches = { verified = true, government = spec.badges == true, business = spec.badges == true }
    AdminPanel.Rule(accounts,
        ---@param _ table?
        ---@param key string
        ---@param patch AdminPanelPatch
        ---@return boolean, string?, string?
        function(_, key, patch)
            local app = parseKey(key)
            if not app or not spec.appSet[app] or patch.action ~= "set" or not switches[patch.section] or type(patch.value) ~= "boolean" then
                return false, "ADMIN_ERR_INVALID", "only the badge switches can be changed"
            end
            return true
        end)

    AdminPanel.OnApplied(accounts,
        ---@param patch AdminPanelPatch
        ---@param src number
        function(patch, src)
            local app, id = parseKey(patch.key)
            if not app or not id then return end
            local result
            if patch.section == "verified" then
                result = exports[LIB]:SocialAdminAction(app, "setVerified", { id = id, on = patch.value }, src)
            else
                -- only the badge that changed: the other one may have changed outside the panel since this record was read
                result = exports[LIB]:SocialAdminAction(app, "setBadges", { id = id, [patch.section] = patch.value == true }, src)
            end
            if not result or not result.ok then
                print(("^3[%s] social %s of %s failed: %s^7"):format(cache.resource, patch.section, patch.key, result and result.errKey or "?"))
            end
            -- the record shows what the database holds, also when the change was refused
            refreshAccount(spec, app, id)
        end)
end

---Returns `ok` (false = a bad duration (a timed ban must never turn into a permanent one)), `days` (of a timed ban, nil = permanent).
---@param form table
---@return boolean, number?
local function daysOf(form)
    if form.duration == "permanent" then return true, nil end
    if form.duration ~= "days" then return false, nil end
    local days = math.tointeger(tonumber(form.days))
    if not days or days < 1 or days > 365 then return false, nil end
    return true, days
end

---@param form table
---@return string?
local function reasonOf(form)
    local reason = type(form.reason) == "string" and tgiLib.trim(form.reason) or ""
    return reason ~= "" and reason or nil
end

-- button -> lib action and its value
---@type table<string, fun(id: integer, form: table<string, any>):string?, table<string, any>?>
local BUTTONS = {
    ---@param id integer
    reportDismiss = function(id) return "resolveReport", { id = id, action = "dismiss" } end,
    ---@param id integer
    reportRemovePost = function(id) return "resolveReport", { id = id, action = "removePost" } end,
    ---@param id integer
    ---@param form table
    reportBan = function(id, form)
        local ok, days = daysOf(form)
        if not ok then return nil end
        return "resolveReport", { id = id, action = "banAccount", days = days, reason = reasonOf(form), purgePosts = form.purgePosts == true }
    end,
    ---@param id integer
    ---@param form table
    accountBan = function(id, form)
        local ok, days = daysOf(form)
        if not ok then return nil end
        return "banAccount", { id = id, days = days, reason = reasonOf(form), purgePosts = form.purgePosts == true }
    end,
    ---@param id integer
    accountUnban = function(id) return "unbanAccount", { id = id } end,
    ---@param id integer
    ---@param form table
    accountSetPassword = function(id, form) return "setPassword", { id = id, password = type(form.password) == "string" and form.password or "" } end,
    ---@param id integer
    accountShowPassword = function(id) return "password", { id = id } end,
}

local DONE = {
    reportDismiss = "UI_ADMIN_SOCIAL_DONE_DISMISSED",
    reportRemovePost = "UI_ADMIN_SOCIAL_DONE_REMOVED",
    reportBan = "UI_ADMIN_SOCIAL_DONE_BANNED",
    accountBan = "UI_ADMIN_SOCIAL_DONE_BANNED",
    accountUnban = "UI_ADMIN_SOCIAL_BAN_LIFTED",
    accountSetPassword = "UI_ADMIN_SOCIAL_DONE_PASSWORD",
}

-- the buttons write like the panel does: one budget per admin (a ban with purge removes up to 200 posts); the class
-- is a global of the core admin lib, loaded into this resource by its init
local budget = AdminPanelWriteBudget:new(30, 10)
AddEventHandler("playerDropped", function()
    budget:forget(source)
end)

lib.callback.register(cache.resource .. ":socialAdmin",
    ---@param source integer
    ---@param specId any
    ---@param name any
    ---@param key any
    ---@param form any
    ---@return table
    function(source, specId, name, key, form)
        if not AdminPanel.IsAdmin(source) then return { ok = false, errKey = "ADMIN_ERR_NO_PERM" } end
        if not budget:take(source) then return { ok = false, errKey = "ADMIN_ERR_RATE_LIMIT" } end
        local spec = specById[specId]
        local app, id = parseKey(key)
        if not spec or not app or not id or not spec.appSet[app] or type(name) ~= "string" then return { ok = false, errKey = "ADMIN_ERR_INVALID" } end
        form = type(form) == "table" and form or {}

        ---@type string?, table<string, any>?
        local action, value
        local button = BUTTONS[name]
        if button then
            action, value = button(id, form)
            if not action or not value then return { ok = false, errKey = "ADMIN_ERR_INVALID" } end
        else
            -- the app's own buttons (Kiwitter premium): the form as it is, with the account id
            local known = false
            for _, own in ipairs(spec.actions or {}) do known = known or own == name end
            if not known then return { ok = false, errKey = "ADMIN_ERR_INVALID" } end
            action, value = name, form
            value.id = id
        end

        local result = exports[LIB]:SocialAdminAction(app, action, value, source)
        if not result or not result.ok then
            -- the lib's panel error keys are the core ones here (UI_ADMIN_ERR_INVALID -> ADMIN_ERR_INVALID)
            local errKey = result and type(result.errKey) == "string" and result.errKey:gsub("^UI_ADMIN_ERR_", "ADMIN_ERR_") or "ADMIN_ERR_INVALID"
            return { ok = false, errKey = errKey }
        end
        if name == "accountShowPassword" then
            print(("^3[tgiann-phone-lib] admin %s (%s) %s revealed the password of %s^7"):format(GetPlayerName(source) or source, source, spec.id, key))
            local account = AdminPanel.Get(spec.id .. "Accounts", key)
            return { ok = true, password = result.password, handle = account and account.handle or "" }
        end

        print(("^3[tgiann-phone-lib] admin %s (%s) %s %s:%s %s^7"):format(GetPlayerName(source) or source, source, spec.id, name, key, json.encode({ days = value.days, mode = value.mode, purgePosts = value.purgePosts })))
        if name:sub(1, 7) == "account" or not button then
            refreshAccount(spec, app, id)
        elseif result.profileId then
            refreshAccount(spec, app, result.profileId)
        end
        return { ok = true, msgKey = DONE[name] or "UI_ADMIN_SOCIAL_DONE" }
    end)
