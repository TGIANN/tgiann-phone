-- lb-phone compatibility (server): RegisterCallback, BaseCallback, AwaitClientCallback, TriggerClientCallback.
-- Uses the same network protocol as lb-phone so custom apps keep working unchanged:
--   client -> server: "lb-phone:cb:<name>" (requestId, ...) answered with client event "lb-phone:cb:response" (requestId, ...)
--   server -> client: "lb-phone:cb:<name>" (requestId, ...) answered with server event "lb-phone:cb:response" (requestId, ...)

local CLIENT_TIMEOUT_MS = 15000
local LATENT_OVER_BYTES = 64000
local LATENT_BPS = 50000

---@type table<string, LbCallbackEntry>
local callbacks = {}
---@type table<number, LbPendingRequest>
local pending = {}

---@return number
local function newRequestId()
    local id = math.random(999999999)
    while pending[id] do id = math.random(999999999) end
    return id
end

---`results`: packed return values.
---@param source number
---@param requestId any
---@param results table
local function reply(source, requestId, results)
    if #msgpack.pack(results) > LATENT_OVER_BYTES then
        TriggerLatentClientEvent("lb-phone:cb:response", source, LATENT_BPS, requestId, table.unpack(results, 1, results.n))
        return
    end
    TriggerClientEvent("lb-phone:cb:response", source, requestId, table.unpack(results, 1, results.n))
end

---preventSpam / rateLimit gate. True when the call may run.
---@param entry LbCallbackEntry
---@param source number
---@return boolean
local function admit(entry, source)
    local options = entry.options
    if options.preventSpam and entry.busy[source] then return false end
    if options.rateLimit then
        local now = os.time()
        local window = entry.calls[source]
        if not window or now >= window.resetAt then
            window = { count = 0, resetAt = now + 60 }
            entry.calls[source] = window
        end
        if window.count >= options.rateLimit then return false end
        window.count += 1
    end
    return true
end

---`base`: handler gets (source, phoneNumber, ...) and only runs for players with a phone number.
---@param name any
---@param handler any
---@param options any
---@param base boolean
---@return boolean
local function register(name, handler, options, base)
    local exportName = base and "BaseCallback" or "RegisterCallback"
    if type(name) ~= "string" or name == "" or (type(handler) ~= "function" and type(handler) ~= "table") then
        LbServer.warnOnce(exportName .. ":invalid", "got an invalid name or handler")
        return false
    end
    if callbacks[name] then
        print(("^3[tgiann-phone] exports[\"lb-phone\"]:%s: the callback \"%s\" is already registered^7"):format(exportName, name))
        return false
    end
    options = type(options) == "table" and options or {}
    local entry = {
        handler = handler,
        options = options,
        base = base,
        resource = GetInvokingResource() or cache.resource,
        busy = {},
        calls = {},
        eventData = nil --[[@as EventHandler?]],
    }
    RegisterNetEvent("lb-phone:cb:" .. name)
    entry.eventData = AddEventHandler("lb-phone:cb:" .. name,
        ---@param requestId any
        ---@param ... any
        function(requestId, ...)
            local src = source
            if not admit(entry, src) then
                reply(src, requestId, table.pack(options.defaultReturn))
                return
            end
            entry.busy[src] = true
            local results
            if entry.base then
                local number = LbServer.numberOfSource(src)
                if number then
                    results = table.pack(entry.handler(src, number, ...))
                else
                    results = table.pack(options.defaultReturn)
                end
            else
                results = table.pack(entry.handler(src, ...))
            end
            entry.busy[src] = nil
            reply(src, requestId, results)
        end)
    callbacks[name] = entry
    return true
end

LbServer.export("RegisterCallback",
    ---@param name any
    ---@param handler any
    ---@param options any
    ---@return boolean
    function(name, handler, options)
        return register(name, handler, options, false)
    end)

LbServer.export("BaseCallback",
    ---@param name any
    ---@param handler any
    ---@param options any
    ---@return boolean
    function(name, handler, options)
        return register(name, handler, options, true)
    end)

---Sends a request to a client; the answer (or the timeout) calls `resolve`.
---@param name string
---@param target number
---@param resolve fun(...any)
---@param ... any
local function request(name, target, resolve, ...)
    local requestId = newRequestId()
    pending[requestId] = { source = target, resolve = resolve }
    TriggerClientEvent("lb-phone:cb:" .. name, target, requestId, ...)
    SetTimeout(CLIENT_TIMEOUT_MS, function()
        local entry = pending[requestId]
        if not entry then return end
        pending[requestId] = nil
        entry.resolve()
    end)
end

LbServer.export("AwaitClientCallback",
    ---@param name any
    ---@param target any
    ---@param ... any
    ---@return ...
    function(name, target, ...)
        if type(name) ~= "string" or not LbServer.isOnline(tonumber(target)) then return nil end
        local p = promise.new()
        request(name, tonumber(target) --[[@as number]],
            ---@param ... any
            function(...)
                p:resolve(table.pack(...))
            end, ...)
        ---@type { n: integer, [integer]: any }
        local results = Citizen.Await(p)
        return table.unpack(results, 1, results.n)
    end)

LbServer.export("TriggerClientCallback",
    ---@param name any
    ---@param target any
    ---@param cb any
    ---@param ... any
    function(name, target, cb, ...)
        if type(name) ~= "string" or not LbServer.isOnline(tonumber(target)) then return end
        request(name, tonumber(target) --[[@as number]],
            ---@param ... any
            function(...)
                LbServer.callback(cb, ...)
            end, ...)
    end)

RegisterNetEvent("lb-phone:cb:response",
    ---@param requestId any
    ---@param ... any
    function(requestId, ...)
        local entry = pending[requestId]
        if not entry or entry.source ~= source then return end
        pending[requestId] = nil
        entry.resolve(...)
    end)

AddEventHandler("onResourceStop", function(resource)
    for name, entry in pairs(callbacks) do
        if entry.resource == resource then
            RemoveEventHandler(entry.eventData)
            callbacks[name] = nil
        end
    end
end)

AddEventHandler("playerDropped", function()
    local src = source
    for requestId, entry in pairs(pending) do
        if entry.source == src then
            pending[requestId] = nil
            entry.resolve()
        end
    end
    for _, entry in pairs(callbacks) do
        entry.busy[src] = nil
        entry.calls[src] = nil
    end
end)
