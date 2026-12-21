---Health leaderboards: today, the last 7 days or all time, by steps, Move (kcal) or distance on foot. Accounts that
---hid themselves are left out; names and photos come from the phone profile. Boards are cached for a minute.

local CACHE_MS = 60 * 1000
---@type table<string, true>
local RANGES = { day = true, week = true, all = true }
---@type table<string, string>
local METRICS = { steps = "steps", kcal = "kcal", walk = "walk_m" }

---@type table<string, { at: number, rows: table[] }>
local cache = {}

---Returns `where`, `params`.
---@param range string
---@return string, any[]
local function rangeWhere(range)
    if range == "day" then return "d.`day` = ?", { os.date("%Y-%m-%d") } end
    if range == "week" then return "d.`day` >= ?", { os.date("%Y-%m-%d", os.time() - 6 * 86400) } end
    return "1 = 1", {}
end

---Returns `name`, `avatar`.
---@param settings any
---@param fallback string
---@return string, string?
local function profileOf(settings, fallback)
    local s = type(settings) == "string" and json.decode(settings) or {}
    if type(s) ~= "table" then s = {} end
    local name = type(s.profileName) == "string" and s.profileName ~= "" and s.profileName or fallback
    local avatar = s.photoSharing ~= "off" and type(s.avatarUrl) == "string" and s.avatarUrl or nil
    return name, avatar
end

---@param range string
---@param metric string
---@return table[]
local function board(range, metric)
    local key = range .. ":" .. metric
    local hit = cache[key]
    if hit and GetGameTimer() - hit.at < CACHE_MS then return hit.rows end
    local where, params = rangeWhere(range)
    params[#params + 1] = config.health.leaderboardSize
    local rows = MySQL.query.await(([[
        SELECT d.`account_id`, SUM(d.`%s`) AS value
        FROM `tgiann_phone_health_days` d
        LEFT JOIN `tgiann_phone_health_profile` p ON p.`account_id` = d.`account_id`
        WHERE %s AND COALESCE(p.`hidden`, 0) = 0
        GROUP BY d.`account_id`
        HAVING value > 0
        ORDER BY value DESC
        LIMIT ?]]):format(METRICS[metric], where), params) or {}
    local ids = {}
    for i, row in ipairs(rows) do ids[i] = row.account_id end
    ---@type table<number, table<string, any>>
    local accounts = {}
    if #ids > 0 then
        local found = MySQL.query.await(("SELECT `id`, `settings`, `email` FROM `tgiann_phone_accounts` WHERE `id` IN (%s)"):format(("?,"):rep(#ids):sub(1, -2)), ids) or {}
        for _, account in ipairs(found) do accounts[account.id] = account end
    end
    local out = {}
    for i, row in ipairs(rows) do
        local account = accounts[row.account_id] or {}
        local name, avatar = profileOf(account.settings, tostring(account.email or "?"):match("^[^@]+") or "?")
        out[i] = { accountId = row.account_id, name = name, avatar = avatar, value = math.floor(tonumber(row.value) or 0) }
    end
    cache[key] = { at = GetGameTimer(), rows = out }
    return out
end

---The caller's own value and rank on a board (rank nil when it has no value or hides itself).
---@param accountId number
---@param range string
---@param metric string
---@return { value: number, rank?: integer }
local function mine(accountId, range, metric)
    local where, params = rangeWhere(range)
    local column = METRICS[metric]
    local mineParams = { accountId }
    for _, p in ipairs(params) do mineParams[#mineParams + 1] = p end
    local value = tonumber(MySQL.scalar.await(("SELECT SUM(d.`%s`) FROM `tgiann_phone_health_days` d WHERE d.`account_id` = ? AND %s"):format(column, where), mineParams)) or 0
    if value <= 0 then return { value = 0 } end
    local rankParams = {}
    for _, p in ipairs(params) do rankParams[#rankParams + 1] = p end
    rankParams[#rankParams + 1] = value
    local ahead = tonumber(MySQL.scalar.await(([[
        SELECT COUNT(*) FROM (
            SELECT d.`account_id`, SUM(d.`%s`) AS value FROM `tgiann_phone_health_days` d
            LEFT JOIN `tgiann_phone_health_profile` p ON p.`account_id` = d.`account_id`
            WHERE %s AND COALESCE(p.`hidden`, 0) = 0
            GROUP BY d.`account_id`
            HAVING value > ?
        ) ranked]]):format(column, where), rankParams)) or 0
    return { value = math.floor(value), rank = ahead + 1 }
end

lib.callback.register("tgiann-phone:healthBoard",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" or not PhoneApps.isEnabled("health") then return false end
        ---@type string
        local range = RANGES[data.range] and data.range or "day"
        ---@type string
        local metric = METRICS[data.metric] and data.metric or "steps"
        local accountId = session.account.id
        local profile = PhoneHealth.loadProfile(accountId)
        local me = mine(accountId, range, metric)
        if profile.hidden then me.rank = nil end
        return { rows = board(range, metric), me = me, myId = accountId, hidden = profile.hidden }
    end)

lib.callback.register("tgiann-phone:healthHidden",
    ---@param hidden any
    function(source, hidden)
        local session = Sessions.getReady(source)
        if not session then return false end
        MySQL.insert.await(
            "INSERT INTO `tgiann_phone_health_profile` (`account_id`, `hidden`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `hidden` = VALUES(`hidden`)",
            { session.account.id, hidden == true and 1 or 0 }
        )
        for key in pairs(cache) do cache[key] = nil end
        return true
    end)
