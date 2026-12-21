AppMarket = {}

---@type table<string, PhoneCustomAppCatalogEntry>
local CustomAppCatalog = {}

local ERR_UNAVAILABLE = "UI_APPMARKET_ERR_UNAVAILABLE"
local ERR_NO_MONEY = "UI_APPMARKET_ERR_NO_MONEY"
local ERR_NOT_REMOVABLE = "UI_APPMARKET_ERR_NOT_REMOVABLE"
local ERR_NOT_INSTALLED = "UI_APPMARKET_ERR_NOT_INSTALLED"
local ERR_NO_LINKS = "UI_APPMARKET_ERR_NO_LINKS"

local REVIEW_PAGE = 20
local MAX_OFFSET = 100000
local MAX_CATALOG = 500
local MAX_CLIENT_APPS = 64
local MAX_PRICE = 1000000000
local TEXT_LIMIT = 255
local BUSY_MS = 10000

local LINK_TLDS = {
    com = true, net = true, org = true, gg = true, io = true, xyz = true, me = true, tv = true, co = true, ly = true,
    link = true, app = true, dev = true, info = true, ru = true, tk = true, be = true, to = true, re = true, shop = true,
}

---@type table<string, boolean>
local builtin = {}
---lower-case id -> the id as the catalog or the built-ins spell it.
---@type table<string, string>
local spelling = {}
for _, id in ipairs(PhoneApps.BUILTIN) do
    builtin[id] = true
    spelling[id:lower()] = id
end

---account id -> game timer of a purchase in progress.
---@type table<number, number>
local busy = {}
---license -> catalog entries that player's phones added.
---@type table<string, number>
local clientAdded = {}
local clientCatalogSize = 0

---@return number
local function now()
    return os.time() * 1000
end

---@param value any
---@return boolean
local function isTrue(value)
    return value == true or value == 1
end

---@param text string
---@param max number
---@return string?
local function utf8Cut(text, max)
    local len = utf8.len(text)
    if not len then return nil end
    if len <= max then return text end
    return text:sub(1, utf8.offset(text, max + 1) - 1)
end

---@param value any
---@param max number
---@return string?
local function cleanLabel(value, max)
    if type(value) ~= "string" then return nil end
    local text = TrimText((value:gsub("%c", " "):gsub("%s+", " "))) or ""
    if text == "" then return nil end
    return utf8Cut(text, max)
end

---@param value any
---@return integer
local function toPrice(value)
    local price = tonumber(value) or 0
    if price ~= price or price <= 0 then return 0 end
    return math.floor(math.min(MAX_PRICE, price))
end

---@param ui any
---@return string?
local function resourceOfUi(ui)
    if type(ui) ~= "string" then return nil end
    local host = ui:match("^https?://cfx%-nui%-([^/]+)")
    if host then return host end
    if ui:find("://", 1, true) then return nil end
    return ui:match("^([^/]+)/")
end

---@param id any
---@return string?
function AppMarket.validId(id)
    if type(id) ~= "string" or #id == 0 or #id > 40 or not id:match("^[%w_%-%.]+$") then return nil end
    return id
end

---@param id string
---@return boolean
function AppMarket.isBuiltin(id)
    return builtin[id] == true
end

---@param id string
---@return boolean
function AppMarket.isKnown(id)
    return builtin[id] == true or CustomAppCatalog[id] ~= nil
end

---@param id string
---@return boolean
function AppMarket.isRemovable(id)
    if PhoneApps.SYSTEM[id] then return false end
    if builtin[id] then return true end
    local entry = CustomAppCatalog[id]
    return entry == nil or entry.removable
end

---@param id string
---@return boolean
local function defaultInstalled(id)
    if builtin[id] then return PhoneApps.isDefaultInstalled(id) end
    local entry = CustomAppCatalog[id]
    return entry ~= nil and not entry.removable
end

---`entry`: nil removes the id.
---@param id string
---@param entry? PhoneCustomAppCatalogEntry
local function setCatalogEntry(id, entry)
    CustomAppCatalog[id] = entry
    spelling[id:lower()] = entry and id or nil
end

---@param id string
---@return boolean
local function isPaid(id)
    local entry = CustomAppCatalog[id]
    return entry ~= nil and entry.price > 0
end

---@param accountId number
---@return table<string, boolean>
local function purchasedSet(accountId)
    local rows = MySQL.query.await("SELECT app_id FROM tgiann_phone_app_purchases WHERE account_id = ?", { accountId }) or {}
    ---@type table<string, boolean>
    local set = {}
    for i = 1, #rows do
        set[rows[i].app_id] = true
    end
    return set
end

---Explicit install choices of the account (absent ids follow the default rule). A paid app counts as installed only
---once the account bought it: an install row alone never gives it.
---@param accountId number
---@return table<string, boolean>
function AppMarket.getInstalls(accountId)
    local rows = MySQL.query.await("SELECT app_id, installed FROM tgiann_phone_app_installs WHERE account_id = ?", { accountId }) or {}
    ---@type table<string, boolean>
    local map = {}
    ---@type table<string, boolean>?
    local purchased
    for i = 1, #rows do
        local id, installed = rows[i].app_id, isTrue(rows[i].installed)
        if installed and isPaid(id) then
            purchased = purchased or purchasedSet(accountId)
            installed = purchased[id] == true
        end
        map[id] = installed
    end
    return map
end

---`installs`: explicit choices already loaded.
---@param accountId number
---@param id string
---@param installs? table<string, boolean>
---@return boolean
function AppMarket.isInstalled(accountId, id, installs)
    if PhoneApps.CORE[id] then return true end
    if not PhoneApps.isEnabled(id) then return false end
    if not AppMarket.isRemovable(id) then return true end
    local explicit
    if installs then
        explicit = installs[id]
    else
        local value = MySQL.scalar.await("SELECT installed FROM tgiann_phone_app_installs WHERE account_id = ? AND app_id = ?", { accountId, id })
        if value ~= nil then explicit = isTrue(value) and (not isPaid(id) or AppMarket.isPurchased(accountId, id)) end
    end
    if explicit ~= nil then return explicit end
    return defaultInstalled(id)
end

---Install state of every built-in, every registered custom app and every explicitly chosen id.
---@param accountId number
---@return table<string, boolean>
function AppMarket.getEffectiveInstalls(accountId)
    local installs = AppMarket.getInstalls(accountId)
    ---@type table<string, boolean>
    local result = {}
    for _, id in ipairs(PhoneApps.BUILTIN) do
        result[id] = AppMarket.isInstalled(accountId, id, installs)
    end
    for id in pairs(CustomAppCatalog) do
        result[id] = AppMarket.isInstalled(accountId, id, installs)
    end
    for id in pairs(installs) do
        if result[id] == nil then result[id] = AppMarket.isInstalled(accountId, id, installs) end
    end
    return result
end

---@param accountId number
---@param id string
---@return boolean
function AppMarket.isPurchased(accountId, id)
    return MySQL.scalar.await("SELECT 1 FROM tgiann_phone_app_purchases WHERE account_id = ? AND app_id = ?", { accountId, id }) ~= nil
end

---@param accountId number
---@param exceptSource? number
---@param installs table<string, boolean>
local function pushInstalls(accountId, exceptSource, installs)
    Sessions.forEachOfAccount(accountId, function(session)
        if session.source ~= exceptSource then
            TriggerClientEvent("tgiann-phone:appInstallsChanged", session.source, installs)
        end
    end)
end

---Installs or removes an app without charging. Pushes the new state to the account's other open phones.
---`exceptSource`: session that already gets the state in its reply.
---Returns `ok`, `error`, `installs` (explicit choices after the change).
---@param accountId number
---@param id string
---@param installed boolean
---@param exceptSource? number
---@return boolean, string?, table<string, boolean>?
function AppMarket.setInstalled(accountId, id, installed, exceptSource)
    if installed then
        if not PhoneApps.isEnabled(id) then return false, ERR_UNAVAILABLE end
    elseif not AppMarket.isRemovable(id) then
        return false, ERR_NOT_REMOVABLE
    end
    local installs = AppMarket.getInstalls(accountId)
    if PhoneApps.CORE[id] then return true, nil, installs end
    local was = AppMarket.isInstalled(accountId, id, installs)
    local firstInstall = installs[id] == nil
    if installs[id] ~= installed then
        MySQL.update.await(
            "INSERT INTO tgiann_phone_app_installs (account_id, app_id, installed, updated_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE installed = VALUES(installed), updated_at = VALUES(updated_at)",
            { accountId, id, installed and 1 or 0, now() }
        )
        installs[id] = installed
        pushInstalls(accountId, exceptSource, installs)
    end
    if installed and not was and firstInstall then
        MySQL.update.await("INSERT INTO tgiann_phone_app_stats (app_id, downloads) VALUES (?, 1) ON DUPLICATE KEY UPDATE downloads = downloads + 1", { id })
    end
    return true, nil, installs
end

---Returns `rating`, `count`.
---@param total any
---@param sum any
---@return number, number
local function ratingOf(total, sum)
    local count = tonumber(total) or 0
    if count <= 0 then return 0, 0 end
    return math.floor((tonumber(sum) or 0) / count * 10 + 0.5) / 10, count
end

---@return table<string, PhoneAppMarketStats>
function AppMarket.getStats()
    ---@type table<string, PhoneAppMarketStats>
    local stats = {}
    ---@param id string
    ---@return { downloads: number, rating: number, ratingCount: number }
    local function entryOf(id)
        local entry = stats[id]
        if not entry then
            entry = { downloads = 0, rating = 0, ratingCount = 0 }
            stats[id] = entry
        end
        return entry
    end
    local downloads = MySQL.query.await("SELECT app_id, downloads FROM tgiann_phone_app_stats") or {}
    for i = 1, #downloads do
        entryOf(downloads[i].app_id).downloads = tonumber(downloads[i].downloads) or 0
    end
    local ratings = MySQL.query.await("SELECT app_id, COUNT(*) AS total, SUM(stars) AS stars FROM tgiann_phone_app_reviews GROUP BY app_id") or {}
    for i = 1, #ratings do
        local entry = entryOf(ratings[i].app_id)
        entry.rating, entry.ratingCount = ratingOf(ratings[i].total, ratings[i].stars)
    end
    return stats
end

---Returns `rating`, `count`.
---@param id string
---@return number, number
local function ratingOfApp(id)
    local row = MySQL.single.await("SELECT COUNT(*) AS total, SUM(stars) AS stars FROM tgiann_phone_app_reviews WHERE app_id = ?", { id })
    if not row then return 0, 0 end
    return ratingOf(row.total, row.stars)
end

---@param text string
---@return boolean
local function hasLink(text)
    local lower = text:lower()
    if lower:find("://", 1, true) or lower:find("www.", 1, true) then return true end
    for tld in lower:gmatch("%w%.(%a%a+)%f[%A]") do
        if LINK_TLDS[tld] then return true end
    end
    return false
end

---Returns `text`, `rejected`.
---@param value any
---@return string?, boolean?
local function cleanReview(value)
    if type(value) ~= "string" then return nil end
    local text = TrimText((value:gsub("%c", " "):gsub("%s+", " "))) or ""
    if text == "" then return nil end
    if hasLink(text) then return nil, true end
    local max = math.min(TEXT_LIMIT, math.max(1, math.floor(tonumber(config.appMarket.reviewMaxLength) or 200)))
    return utf8Cut(text, max)
end

---@param digits any
---@return string
local function maskNumber(digits)
    digits = tostring(digits or ""):gsub("%D", "")
    if #digits ~= 10 then return "(***) ***-****" end
    return ("(%s) ***-**%s"):format(digits:sub(1, 3), digits:sub(9, 10))
end

---Returns `name`, `avatarUrl`.
---@param row table
---@return string, string?
local function authorOf(row)
    local cached = Accounts.byId[row.account_id]
    local settings = cached and cached.settings
    if not settings and type(row.settings) == "string" then settings = json.decode(row.settings) end
    if type(settings) ~= "table" then settings = {} end
    local name = cleanLabel(settings.profileName, 40) or maskNumber(row.phone_number or row.sim_number)
    local avatar = IsImageUrlAllowed(settings.avatarUrl)
    return name, avatar ~= "" and avatar or nil
end

for id, app in pairs(config.customApps or {}) do
    if not AppMarket.validId(id) or builtin[id] or type(app) ~= "table" then
        print(("^1[tgiann-phone] config.customApps[%s] skipped: the id is invalid or belongs to a built-in app^7"):format(tostring(id)))
    else
        setCatalogEntry(id, {
            price = toPrice(app.price),
            removable = app.defaultApp ~= true,
            resource = resourceOfUi(app.ui),
            name = cleanLabel(app.name, 60) or id,
            game = app.game == true,
            category = cleanLabel(app.category, 30),
            origin = "config",
        })
    end
end

---What the phones show of an app: the price and whether it can be removed come from the catalog, never from a phone.
---@param entry PhoneCustomAppCatalogEntry
---@return { price: number, removable: boolean }
local function marketOf(entry)
    return { price = entry.price, removable = entry.removable }
end

---App a script adds from its server side. Its price and whether every phone has it are taken only from here and from
---config.customApps; an app only a phone reports is free and removable.
---`app`: PhoneCustomAppInput.
---`owner`: resource that adds the app, it goes away when that resource stops.
---Returns `ok`, `err`.
---@param app any
---@param owner string
---@return boolean, string?
function AppMarket.addServerApp(app, owner)
    if type(app) ~= "table" then return false, "missing identifier" end
    local id = AppMarket.validId(app.identifier)
    if not id then return false, "invalid identifier" end
    if builtin[id] or (spelling[id:lower()] and spelling[id:lower()] ~= id) then return false, "app already exists" end
    local existing = CustomAppCatalog[id]
    if existing and existing.origin ~= "client" and not (existing.origin == "server" and existing.resource == owner) then
        return false, "app already exists"
    end
    if existing and existing.origin == "client" then clientCatalogSize = clientCatalogSize - 1 end
    local entry = {
        price = toPrice(app.price),
        removable = app.defaultApp ~= true,
        resource = owner,
        name = cleanLabel(app.name, 60) or id,
        game = app.game == true,
        category = cleanLabel(app.category, 30),
        origin = "server",
    }
    setCatalogEntry(id, entry)
    if not existing or existing.price ~= entry.price or existing.removable ~= entry.removable then
        TriggerClientEvent("tgiann-phone:appMarketCatalog", -1, id, marketOf(entry))
    end
    return true
end

---`owner`: only this resource's app is removed.
---Returns `ok`, `err`.
---@param id any
---@param owner string
---@return boolean, string?
function AppMarket.removeServerApp(id, owner)
    id = AppMarket.validId(id)
    local entry = id and CustomAppCatalog[id]
    if not entry or entry.origin ~= "server" or entry.resource ~= owner then return false, "app not found" end
    setCatalogEntry(id, nil)
    return true
end

AddEventHandler("onResourceStop", function(resource)
    for id, entry in pairs(CustomAppCatalog) do
        if entry.origin == "server" and entry.resource == resource then setCatalogEntry(id, nil) end
    end
end)

-- A phone reports an app a script added on the client. A new id joins the catalog free and removable; the answer is
-- the catalog's price and removable state, which the phone shows instead of its own.
lib.callback.register("tgiann-phone:appMarketRegister",
    ---@param data any
    function(source, data)
        if type(data) ~= "table" or not Sessions.getReady(source) then return nil end
        local id = AppMarket.validId(data.id)
        -- ids are matched without case in the database: one spelling per app
        if not id or builtin[id] or (spelling[id:lower()] and spelling[id:lower()] ~= id) then return nil end
        local entry = CustomAppCatalog[id]
        if not entry then
            local license = GetPlayerIdentifierByType(source, "license") or tostring(source)
            local added = clientAdded[license] or 0
            if added >= MAX_CLIENT_APPS or clientCatalogSize >= MAX_CATALOG then return nil end
            clientAdded[license] = added + 1
            clientCatalogSize = clientCatalogSize + 1
            entry = {
                price = 0,
                removable = true,
                name = cleanLabel(data.name, 60) or id,
                game = data.game == true,
                category = cleanLabel(data.category, 30),
                origin = "client",
            }
            setCatalogEntry(id, entry)
        end
        return marketOf(entry)
    end)

lib.callback.register("tgiann-phone:appMarketBoot",
    ---@return PhoneAppMarketBoot
    function(source)
        local session = Sessions.getReady(source)
        if not session then return { stats = {}, installed = {}, purchased = {}, myReviews = {} } end
        local accountId = session.account.id
        local purchased = {}
        local purchaseRows = MySQL.query.await("SELECT app_id FROM tgiann_phone_app_purchases WHERE account_id = ?", { accountId }) or {}
        for i = 1, #purchaseRows do
            purchased[i] = purchaseRows[i].app_id
        end
        ---@type PhoneAppMarketBoot['myReviews']
        local myReviews = {}
        local reviewRows = MySQL.query.await("SELECT app_id, stars, text FROM tgiann_phone_app_reviews WHERE account_id = ?", { accountId }) or {}
        for i = 1, #reviewRows do
            myReviews[reviewRows[i].app_id] = { stars = reviewRows[i].stars, text = reviewRows[i].text }
        end
        return {
            stats = AppMarket.getStats(),
            installed = AppMarket.getInstalls(accountId),
            purchased = purchased,
            myReviews = myReviews,
            config = { reviewsEnabled = config.appMarket.reviewsEnabled ~= false, reviewMaxLength = math.min(tonumber(config.appMarket.reviewMaxLength) or 200, 255) },
        }
    end)

lib.callback.register("tgiann-phone:appMarketInstall",
    ---@param data any
    ---@return PhoneAppInstallResult
    function(source, data)
        local session = Sessions.getReady(source)
        if not session then return { ok = false, error = ERR_UNAVAILABLE, installedState = {} } end
        local accountId = session.account.id
        local id = type(data) == "table" and AppMarket.validId(data.id) or nil
        if not id or not AppMarket.isKnown(id) or not PhoneApps.isEnabled(id) then
            return { ok = false, error = ERR_UNAVAILABLE, installedState = AppMarket.getInstalls(accountId) }
        end
        local started = busy[accountId]
        if started and GetGameTimer() - started < BUSY_MS then
            return { ok = false, error = ERR_UNAVAILABLE, installedState = AppMarket.getInstalls(accountId) }
        end
        busy[accountId] = GetGameTimer()

        local charged = nil
        local entry = CustomAppCatalog[id]
        local price = entry and entry.price or 0
        if price > 0 and not AppMarket.isPurchased(accountId, id) then
            if not MoneyUtility.chargeBank(session.citizenid, price, ("App Market: %s"):format(entry.name), "app-market", "shop") then
                busy[accountId] = nil
                return { ok = false, error = ERR_NO_MONEY, installedState = AppMarket.getInstalls(accountId) }
            end
            MySQL.update.await(
                "INSERT IGNORE INTO tgiann_phone_app_purchases (account_id, app_id, price, purchased_at) VALUES (?, ?, ?, ?)",
                { accountId, id, price, now() }
            )
            charged = price
        end

        local ok, err, installs = AppMarket.setInstalled(accountId, id, true, source)
        busy[accountId] = nil
        return { ok = ok, error = err, installedState = installs or AppMarket.getInstalls(accountId), charged = charged }
    end)

lib.callback.register("tgiann-phone:appMarketUninstall",
    ---@param data any
    ---@return PhoneAppInstallResult
    function(source, data)
        local session = Sessions.getReady(source)
        if not session then return { ok = false, error = ERR_UNAVAILABLE, installedState = {} } end
        local accountId = session.account.id
        local id = type(data) == "table" and AppMarket.validId(data.id) or nil
        if not id then return { ok = false, error = ERR_UNAVAILABLE, installedState = AppMarket.getInstalls(accountId) } end
        local ok, err, installs = AppMarket.setInstalled(accountId, id, false, source)
        return { ok = ok, error = err, installedState = installs or AppMarket.getInstalls(accountId) }
    end)

lib.callback.register("tgiann-phone:appMarketReviews",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        local id = type(data) == "table" and AppMarket.validId(data.id) or nil
        if not session or not id then return { reviews = {}, hasMore = false } end
        local accountId = session.account.id
        local offset = type(data.offset) == "number" and math.min(MAX_OFFSET, math.max(0, math.floor(data.offset))) or 0
        local rows = MySQL.query.await(
            "SELECT r.account_id, r.stars, r.text, r.updated_at, a.settings, a.phone_number, a.sim_number FROM tgiann_phone_app_reviews r LEFT JOIN tgiann_phone_accounts a ON a.id = r.account_id WHERE r.app_id = ? ORDER BY r.updated_at DESC LIMIT ? OFFSET ?",
            { id, REVIEW_PAGE + 1, offset }
        ) or {}
        local reviews = {}
        for i = 1, math.min(#rows, REVIEW_PAGE) do
            local row = rows[i]
            local name, avatarUrl = authorOf(row)
            reviews[i] = {
                name = name,
                avatarUrl = avatarUrl,
                stars = row.stars,
                text = row.text,
                time = row.updated_at,
                mine = row.account_id == accountId,
            }
        end
        return { reviews = reviews, hasMore = #rows > REVIEW_PAGE }
    end)

lib.callback.register("tgiann-phone:appMarketRate",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        local id = type(data) == "table" and AppMarket.validId(data.id) or nil
        local stars = id and type(data.stars) == "number" and math.floor(data.stars) or 0
        if not session or not id or not (stars >= 1 and stars <= 5) then return { ok = false, error = ERR_UNAVAILABLE, rating = 0, ratingCount = 0 } end
        local accountId = session.account.id
        if not AppMarket.isInstalled(accountId, id) and not AppMarket.isPurchased(accountId, id) then
            local rating, count = ratingOfApp(id)
            return { ok = false, error = ERR_NOT_INSTALLED, rating = rating, ratingCount = count }
        end

        local text = nil
        if config.appMarket.reviewsEnabled ~= false then
            local rejected
            text, rejected = cleanReview(data.text)
            if rejected then
                local rating, count = ratingOfApp(id)
                return { ok = false, error = ERR_NO_LINKS, rating = rating, ratingCount = count }
            end
        end

        local time = now()
        local params = { id, accountId, stars }
        if text then params[#params + 1] = text end
        params[#params + 1] = time
        params[#params + 1] = time
        MySQL.update.await(
            ("INSERT INTO tgiann_phone_app_reviews (app_id, account_id, stars, text, created_at, updated_at) VALUES (?, ?, ?, %s, ?, ?) ON DUPLICATE KEY UPDATE stars = VALUES(stars), text = VALUES(text), updated_at = VALUES(updated_at)"):format(text and "?" or "NULL"),
            params
        )
        local rating, count = ratingOfApp(id)
        return { ok = true, rating = rating, ratingCount = count }
    end)

lib.callback.register("tgiann-phone:customAppServerUse",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        local id = type(data) == "table" and AppMarket.validId(data.id) or nil
        local app = id and type(config.customApps) == "table" and config.customApps[id] or nil
        if not session or not id or not app or not app.onServerUse then return false end
        if not AppMarket.isInstalled(session.account.id, id) then return false end
        app.onServerUse(source)
        return true
    end)
