---ICE servers of video calls: STUN for everyone, TURN credentials generated here so relay secrets never reach a client.

local relay = config.videoRelay

---@return PhoneLibIceServer[]
local function stunServers()
    local list = {}
    for _, url in ipairs(relay.stun or {}) do
        list[#list + 1] = { urls = { url } }
    end
    return list
end

---Cloudflare Realtime TURN: short-lived credentials generated from the TURN key.
---@return PhoneLibIceServer[]?
local function cloudflareServers()
    local cf = relay.cloudflare
    if not cf or cf.turnKeyId == "" or cf.apiToken == "" then
        print("^1[tgiann-phone-lib video]^7 videoRelay.type is cloudflare but configs/configServer.lua has no turnKeyId / apiToken")
        return nil
    end
    local p = promise.new()
    PerformHttpRequest(
        ("https://rtc.live.cloudflare.com/v1/turn/keys/%s/credentials/generate-ice-servers"):format(cf.turnKeyId),
        function(code, body)
            if code ~= 200 and code ~= 201 or type(body) ~= "string" then
                print(("^1[tgiann-phone-lib video]^7 Cloudflare TURN credentials failed (HTTP %s)"):format(tostring(code)))
                p:resolve(nil)
                return
            end
            ---@type table<string, any>?
            local data = json.decode(body)
            local servers = data and data.iceServers
            if type(servers) == "table" and servers.urls then servers = { servers } end
            p:resolve(type(servers) == "table" and servers or nil)
        end,
        "POST",
        json.encode({ ttl = relay.credentialTtl }),
        { ["Authorization"] = "Bearer " .. cf.apiToken, ["Content-Type"] = "application/json" }
    )
    return Citizen.Await(p)
end

---coturn with use-auth-secret: username "<expiry>:<player>", credential = base64(HMAC-SHA1(secret, username)).
---@param source number
---@return PhoneLibIceServer[]?
local function coturnServers(source)
    local secret = relay.coturn and relay.coturn.secret or ""
    local urls = relay.coturn and relay.coturn.urls
    if secret == "" or type(urls) ~= "table" or #urls == 0 then
        print("^1[tgiann-phone-lib video]^7 videoRelay.type is coturn but the secret or urls are missing (configs/configServer.lua)")
        return nil
    end
    local username = ("%d:phone%d"):format(os.time() + relay.credentialTtl, source)
    -- server/video/hmac.js
    ---@type string?
    local credential = exports[cache.resource]:HmacSha1(secret, username)
    if type(credential) ~= "string" then return nil end
    return { { urls = urls, username = username, credential = credential } }
end

---Only players inside a video session get servers (no free TURN credentials for anyone else).
lib.callback.register("tgiann-phone-lib:videoIceServers",
    ---@return PhoneLibIceResult
    function(source)
        if not VideoSessions.find(source) then return { ok = false } end
        local servers = stunServers()
        local extra
        if relay.type == "cloudflare" then
            extra = cloudflareServers()
        elseif relay.type == "coturn" then
            extra = coturnServers(source)
        elseif relay.type == "custom" then
            extra = relay.custom and relay.custom.iceServers
        end
        for _, server in ipairs(extra or {}) do servers[#servers + 1] = server end
        return { ok = true, iceServers = servers }
    end)
