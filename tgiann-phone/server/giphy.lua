---GIF and sticker search for Messages through GIPHY. The key stays on the server.
---Every answer is cached in memory and in the database (survives restarts) and shared by all players: the same search
---or trending page is fetched from GIPHY once. Outgoing requests are counted per hour; past config.giphy.requestsPerHour
---players get the saved (even expired) answer, or a "busy" message when there is none, so one server never burns the key.

local PAGE = 24
local MAX_OFFSET = 1000
local MIN_QUERY = 2
local HOUR_MS = 60 * 60 * 1000
local PURGE_DAYS = 30
---@type table<string, true>
local KINDS = { gifs = true, stickers = true }

---@class (exact) GiphyCacheEntry
---@field at number fetched (os.time ms)
---@field result table

---@type table<string, GiphyCacheEntry>
local memory = {}
---GIPHY requests on their way, shared by everyone asking the same thing.
---@type table<string, promise>
local inFlight = {}
---send times (ms) of the requests in the last hour.
---@type number[]
local sent = {}

---@return integer
local function now()
    return os.time() * 1000
end

---@return boolean
local function budgetLeft()
    local cutoff = now() - HOUR_MS
    ---@type number[]
    local kept = {}
    for i = 1, #sent do
        if sent[i] > cutoff then kept[#kept + 1] = sent[i] end
    end
    sent = kept
    return #sent < (tonumber(config.giphy.requestsPerHour) or 80)
end

---@param text string
---@return string
local function urlEncode(text)
    return (text:gsub("[^%w%-_%.~]",
        ---@param c string
        ---@return string
        function(c) return ("%%%02X"):format(c:byte()) end))
end

---`item`: GIPHY object.
---@param item table
---@return table?
local function toItem(item)
    ---@type table<string, any>
    local images = type(item.images) == "table" and item.images or {}
    ---@type table<string, any>
    local small = images.fixed_width or images.downsized or {}
    local url = small.webp or small.url
    if type(url) ~= "string" or not url:match("^https://") then return nil end
    return { id = item.id, url = url }
end

---@param key string
---@return GiphyCacheEntry?
local function cached(key)
    local hit = memory[key]
    if hit then return hit end
    local row = MySQL.single.await("SELECT data, fetched_at FROM tgiann_phone_giphy_cache WHERE cache_key = ?", { key })
    if not row then return nil end
    local result = json.decode(row.data)
    if type(result) ~= "table" then return nil end
    hit = { at = tonumber(row.fetched_at) or 0, result = result }
    memory[key] = hit
    return hit
end

---@param key string
---@param result table
local function store(key, result)
    local at = now()
    memory[key] = { at = at, result = result }
    MySQL.insert("INSERT INTO tgiann_phone_giphy_cache (cache_key, data, fetched_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), fetched_at = VALUES(fetched_at)", { key, json.encode(result), at })
end

---One GIPHY call; nil when it failed.
---@param url string
---@param offset number
---@return table?
local function fetch(url, offset)
    sent[#sent + 1] = now()
    local p = promise.new()
    PerformHttpRequest(url, function(status, body) p:resolve({ status, body }) end, "GET")
    ---@type { [1]: integer, [2]: string? }
    local response = Citizen.Await(p)
    if response[1] ~= 200 or not response[2] then return nil end
    ---@type table<string, any>?
    local decoded = json.decode(response[2])
    if type(decoded) ~= "table" or type(decoded.data) ~= "table" then return nil end
    ---@type any[]
    local found = decoded.data
    local items = {}
    for _, item in ipairs(found) do
        items[#items + 1] = toItem(item)
    end
    local total = tonumber(type(decoded.pagination) == "table" and decoded.pagination.total_count) or 0
    return { ok = true, items = items, hasMore = #decoded.data == PAGE and offset + PAGE < total and offset + PAGE <= MAX_OFFSET }
end

---Fresh cache, else GIPHY (one request per key at a time), else the stale copy, else busy.
---`ttl`: ms.
---@param key string
---@param url string
---@param offset number
---@param ttl number
---@return table
local function answer(key, url, offset, ttl)
    local hit = cached(key)
    if hit and now() - hit.at < ttl then return hit.result end
    local pending = inFlight[key]
    if pending then return Citizen.Await(pending) end
    if not budgetLeft() then
        return hit and hit.result or { ok = false, error = "UI_GIF_BUSY" }
    end
    local p = promise.new()
    inFlight[key] = p
    local result = fetch(url, offset)
    if result then store(key, result) end
    local final = result or (hit and hit.result) or { ok = false, error = "UI_GIF_FAILED" }
    inFlight[key] = nil
    p:resolve(final)
    return final
end

lib.callback.register("tgiann-phone:giphySearch",
    ---@param data any
    function(source, data)
        if not Sessions.getReady(source) or type(data) ~= "table" then return { ok = false } end
        local key = config.giphy and config.giphy.apiKey or ""
        if key == "" then return { ok = false, error = "UI_GIF_DISABLED" } end
        ---@type string
        local kind = KINDS[data.kind] and data.kind or "gifs"
        -- One spelling per search: case and extra spaces do not make a new GIPHY request
        local query = type(data.query) == "string" and TrimText((data.query:sub(1, 50):lower():gsub("%s+", " "))) or ""
        if #query < MIN_QUERY then query = "" end
        local offset = math.floor(math.max(0, math.min(tonumber(data.offset) or 0, MAX_OFFSET)) / PAGE) * PAGE
        local rating, lang = config.giphy.rating or "pg-13", config.giphy.lang or "en"

        if query == "" then
            local url = ("https://api.giphy.com/v1/%s/trending?api_key=%s&limit=%d&offset=%d&rating=%s"):format(kind, key, PAGE, offset, rating)
            return answer(("%s|trending|%d|%s"):format(kind, offset, rating), url, offset, (tonumber(config.giphy.trendingCacheMinutes) or 60) * 60 * 1000)
        end
        local url = ("https://api.giphy.com/v1/%s/search?api_key=%s&q=%s&limit=%d&offset=%d&rating=%s&lang=%s"):format(kind, key, urlEncode(query), PAGE, offset, rating, lang)
        return answer(("%s|q:%s|%d|%s|%s"):format(kind, query, offset, rating, lang), url, offset, (tonumber(config.giphy.searchCacheHours) or 168) * HOUR_MS)
    end)

-- Memory keeps only what was used lately; the database copy stays for later
CreateThread(function()
    MySQL.update.await("DELETE FROM tgiann_phone_giphy_cache WHERE fetched_at < ?", { now() - PURGE_DAYS * 24 * HOUR_MS })
    while true do
        Wait(15 * 60 * 1000)
        local cutoff = now() - HOUR_MS
        for k, hit in pairs(memory) do
            if hit.at < cutoff then memory[k] = nil end
        end
    end
end)
