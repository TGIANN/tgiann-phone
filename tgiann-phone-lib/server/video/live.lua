---Live broadcasts for every phone app: one streamer, many viewers. Each broadcast rides a video session of its own
---scope whose members are "host" and "v<source>". Peer to peer the streamer's page sends its picture to every
---viewer (the consumer's viewer cap protects its upload); with LiveKit in configs/configServer.lua the streamer
---publishes to a LiveKit room and the viewers watch from there, without a cap.

---@class (exact) LiveBroadcast
---@field id number
---@field scope string
---@field session number video session id
---@field host number streamer source
---@field viewers table<number, true>
---@field max? number viewer cap, nil = none
---@field room string LiveKit room name

---@type table<number, LiveBroadcast>
local broadcasts = {}
local nextId = 0
local TOKEN_TTL = 6 * 3600

---@return boolean
local function liveKitReady()
    local lk = config.liveKit
    return type(lk) == "table" and lk.url ~= "" and lk.apiKey ~= "" and lk.apiSecret ~= ""
end

---@return "livekit"|"p2p"
local function mode()
    return liveKitReady() and "livekit" or "p2p"
end

---@param live LiveBroadcast
local function syncMembers(live)
    ---@type table<string, number>
    local members = { host = live.host }
    for viewer in pairs(live.viewers) do members["v" .. viewer] = viewer end
    exports[cache.resource]:VideoSessionSync(live.session, members)
end

---@param live LiveBroadcast
---@return number
local function countOf(live)
    local n = 0
    for _ in pairs(live.viewers) do n += 1 end
    return n
end

---Opens a broadcast for the streamer; `maxViewers` only applies peer to peer.
---Returns `id`, `mode`.
exports("LiveOpen",
    ---@param scope string
    ---@param hostSource number
    ---@param maxViewers number?
    ---@return number, "livekit"|"p2p"
    function(scope, hostSource, maxViewers)
        assert(type(scope) == "string" and scope ~= "", "LiveOpen: scope required")
        nextId += 1
        local live = {
            id = nextId,
            scope = scope,
            session = exports[cache.resource]:VideoSessionOpen(scope),
            host = hostSource,
            viewers = {},
            max = mode() == "p2p" and math.max(1, math.floor(tonumber(maxViewers) or 8)) or nil,
            room = ("%s-%d-%d"):format((scope:gsub("[^%w]", "")), nextId, os.time()),
        }
        broadcasts[nextId] = live
        syncMembers(live)
        return nextId, mode()
    end)

---Adds a viewer. false + "full" when the peer to peer cap is reached, "gone" when the broadcast ended.
---Returns `ok`, `reason`, `key` (the viewer's participant id).
exports("LiveJoin",
    ---@param id number
    ---@param source number
    ---@return boolean, string?, string?
    function(id, source)
        local live = broadcasts[id]
        if not live then return false, "gone" end
        if source == live.host then return false, "host" end
        if not live.viewers[source] and live.max and countOf(live) >= live.max then return false, "full" end
        live.viewers[source] = true
        syncMembers(live)
        return true, nil, "v" .. source
    end)

exports("LiveLeave",
    ---@param id number
    ---@param source number
    function(id, source)
        local live = broadcasts[id]
        if not live or not live.viewers[source] then return end
        live.viewers[source] = nil
        syncMembers(live)
    end)

exports("LiveClose",
    ---@param id number
    function(id)
        local live = broadcasts[id]
        if not live then return end
        exports[cache.resource]:VideoSessionClose(live.session)
        broadcasts[id] = nil
    end)

---Participant ids of the viewers (what the streamer's page connects to).
exports("LiveViewerKeys",
    ---@param id number
    ---@return string[]
    function(id)
        local live = broadcasts[id]
        ---@type string[]
        local list = {}
        if not live then return list end
        for viewer in pairs(live.viewers) do list[#list + 1] = "v" .. viewer end
        return list
    end)

exports("LiveViewerCount",
    ---@param id number
    ---@return number
    function(id)
        local live = broadcasts[id]
        return live and countOf(live) or 0
    end)

exports("LiveMode", mode)

---LiveKit access of a broadcast member: the streamer may publish, viewers only watch.
lib.callback.register("tgiann-phone-lib:liveToken",
    ---@param source integer
    ---@param id any
    ---@return table
    function(source, id)
        local live = broadcasts[tonumber(id) or 0]
        if not live or not liveKitReady() then return { ok = false } end
        local host = live.host == source
        if not host and not live.viewers[source] then return { ok = false } end
        local identity = host and "host" or ("v" .. source)
        -- server/video/hmac.js
        ---@type string?
        local token = exports[cache.resource]:LiveKitToken(config.liveKit.apiKey, config.liveKit.apiSecret, identity, live.room, host, TOKEN_TTL)
        if type(token) ~= "string" then return { ok = false } end
        return { ok = true, url = config.liveKit.url, token = token }
    end)

AddEventHandler("playerDropped", function()
    local src = source
    for _, live in pairs(broadcasts) do
        if live.viewers[src] then
            live.viewers[src] = nil
            syncMembers(live)
        end
    end
end)
