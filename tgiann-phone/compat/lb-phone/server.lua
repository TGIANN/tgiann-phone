-- lb-phone compatibility (server): lets scripts written for lb-phone run on this phone.
-- Every exports["lb-phone"]:X(...) call lands here and is translated to this phone's systems.
-- Files: server.lua (helpers, checks, state bags), server_callbacks.lua (RegisterCallback & co),
-- server_apps.lua (phone, notifications, contacts, messages, mail), server_calls.lua (calls),
-- server_social.lua (Birdy = Kiwitter), server_stubs.lua (apps this phone does not have yet).
-- Turn it off with config.compat.lbPhone = false (configs/config.lua).

-- tgiann-phone-apps fires lb-phone events for its apps only while this is true
Export("LbCompatActive",
    ---@return boolean
    function()
        return LbPhoneCompat.active
    end)

LbServer = {
    ---every export name registered on "lb-phone".
    registered = {} --[[@as table<string, boolean>]],
}

-- Names this phone already exports with its own arguments: only exports["lb-phone"] gets the lb-phone version
local OWN_EXPORTS = {
    AddContact = true, CreateMailAccount = true, DeleteMail = true, EndCall = true, GetCall = true, IsInCall = true, SendMail = true,
}

---Registers exports["tgiann-phone"]:<Name>, and exports["lb-phone"]:<Name> (plus the camelCase spelling) with the layer on.
---@param name string
---@param fn function
function LbServer.export(name, fn)
    LbServer.registered[name] = true
    if not OWN_EXPORTS[name] then Export(name, fn) end
    if not LbPhoneCompat.active then return end
    local lowerName = name:sub(1, 1):lower() .. name:sub(2)
    AddEventHandler("__cfx_export_lb-phone_" .. name,
        ---@param setCB fun(fn: function)
        function(setCB) setCB(fn) end)
    if lowerName ~= name then
        AddEventHandler("__cfx_export_lb-phone_" .. lowerName,
            ---@param setCB fun(fn: function)
            function(setCB) setCB(fn) end)
    end
end

---Fires "tgiann-phone:<name>" and, with the layer on, "lb-phone:<lbName or name>" on the server; with target also on
---that client (-1 = everyone) with clientArgs.
---@param name string
---@param lbName? string
---@param ... any
function LbServer.event(name, lbName, ...)
    TriggerEvent(("tgiann-phone:%s"):format(name), ...)
    if LbPhoneCompat.active then TriggerEvent(("lb-phone:%s"):format(lbName or name), ...) end
end

---@param target number
---@param name string
---@param lbName? string
---@param ... any
function LbServer.clientEvent(target, name, lbName, ...)
    TriggerClientEvent(("tgiann-phone:%s"):format(name), target, ...)
    if LbPhoneCompat.active then TriggerClientEvent(("lb-phone:%s"):format(lbName or name), target, ...) end
end

---@type table<string, boolean>
local warned = {}

---Prints one warning per export name while config.debug is on.
---@param name string
---@param reason string
function LbServer.warnOnce(name, reason)
    if not config.debug or warned[name] then return end
    warned[name] = true
    print(("^3[tgiann-phone] exports[\"lb-phone\"]:%s %s^7"):format(name, reason))
end

---Registers an export for an app this phone does not have: it returns the documented "nothing" values.
---`...`: values returned to the caller.
---@param name string
---@param ... any
function LbServer.stub(name, ...)
    local values = table.pack(...)
    LbServer.export(name,
        ---@return ...
        function()
            LbServer.warnOnce(name, "is not supported by tgiann-phone, it returns an empty value")
            return table.unpack(values, 1, values.n)
        end)
end

---Calls an optional lb-phone style callback argument (a function or a cross-resource function reference).
---@param cb any
---@param ... any
function LbServer.callback(cb, ...)
    if type(cb) == "function" or type(cb) == "table" then cb(...) end
end

-- The helpers below only forward to tgiann-phone's own server exports (server/exports/*.lua).

LbServer.isOnline = PhoneExports.isOnline
LbServer.sessionOf = PhoneExports.sessionOf
LbServer.numberOfSource = PhoneExports.numberOfSource
LbServer.sourceOfIdentifier = PhoneExports.sourceOfIdentifier

-- AddCheck / RemoveCheck: other scripts can block phone actions. Only an explicit `false` blocks,
-- checks are removed when the script that added them stops.

---@type table<number, LbCheck>
local checks = {}
local nextCheckId = 0

---Returns `allowed`.
---@param event string
---@param source number
---@param ... any
---@return boolean
function LbServer.runChecks(event, source, ...)
    ---@type number[]
    local ids = {}
    for id, check in pairs(checks) do
        if check.event == event then ids[#ids + 1] = id end
    end
    table.sort(ids)
    for _, id in ipairs(ids) do
        local check = checks[id]
        if check and check.handler(source, ...) == false then return false end
    end
    return true
end

LbServer.export("AddCheck",
    ---@param event any
    ---@param handler any
    ---@return boolean|integer
    function(event, handler)
        if type(event) ~= "string" or (type(handler) ~= "function" and type(handler) ~= "table") then return false end
        nextCheckId += 1
        checks[nextCheckId] = { event = event, handler = handler, resource = GetInvokingResource() or cache.resource }
        return nextCheckId
    end)

LbServer.export("RemoveCheck",
    ---@param id any
    ---@return boolean
    function(id)
        id = tonumber(id)
        if not id or not checks[id] then return false end
        checks[id] = nil
        return true
    end)

AddEventHandler("onResourceStop", function(resource)
    for id, check in pairs(checks) do
        if check.resource == resource then checks[id] = nil end
    end
end)

-- Checks of the lb-phone apps tgiann-phone-apps plays (postInstaPic, postTrendy, DarkChat, Marketplace, Pages)
Export("LbRunChecks",
    ---@param event any
    ---@param source any
    ---@param ... any
    ---@return boolean
    function(event, source, ...)
        return LbServer.runChecks(event, tonumber(source) or 0, ...)
    end)

---Forwards an lb-phone export to tgiann-phone-apps (InstaPic = InstaFrame, Trendy = Tiktak, DarkChat = Shade).
---Returns `handled` (false when tgiann-phone-apps is not running), `...` (the export's results).
---@param name string
---@param ... any
---@return boolean, any
function LbServer.apps(name, ...)
    if not IsResourceStarted("tgiann-phone-apps") then return false end
    return true, exports["tgiann-phone-apps"]:LbPhone(name, ...)
end

-- State bags (Player(source).state): phoneNumber and phoneName follow the equipped phone.
-- phoneOpen, flashlight, phoneLandscape... are set by the client compat file.

---@type table<number, string|false>
local knownNumber = {}
---numbers generated for an account before a player equipped them.
---@type table<string, boolean>
local pendingGenerated = {}

---`value`: never nil, false clears.
---@param source number
---@param key string
---@param value any
function LbServer.setState(source, key, value)
    if not LbPhoneCompat.active then return end
    local state = Player(source).state
    if state[key] ~= value then state:set(key, value, true) end
end

-- the player bag values lb-phone sets from its client, by their type; anything else is refused
---@type table<string, "boolean"|"number">
local CLIENT_STATES = { phoneOpen = "boolean", instapicIsLive = "boolean", phoneLandscape = "boolean", lbPhoneVariation = "number" }
local CLIENT_STATE_SETS = 20
local CLIENT_STATE_WINDOW_MS = 2000
---}> source -> client state sets in the current window.
---@type table<number, { count: number, ends: number }>
local clientStateWindows = {}

RegisterNetEvent("tgiann-phone:lbCompat:setState",
    ---@param key any
    ---@param value any
    function(key, value)
        local src = source
        local kind = type(key) == "string" and CLIENT_STATES[key]
        if not kind or (value ~= false and type(value) ~= kind) then return end
        if kind == "number" and value and (value ~= math.floor(value) or value < 0 or value > 255) then return end
        -- clearing is always taken, so a limited set never leaves a state on
        if value == false then return LbServer.setState(src, key, false) end
        local now = GetGameTimer()
        local w = clientStateWindows[src]
        if not w or now >= w.ends then
            w = { count = 0, ends = now + CLIENT_STATE_WINDOW_MS }
            clientStateWindows[src] = w
        end
        if w.count >= CLIENT_STATE_SETS then return end
        w.count = w.count + 1
        LbServer.setState(src, key, value)
    end)

AddEventHandler("playerDropped", function()
    clientStateWindows[source] = nil
end)

AddEventHandler("onResourceStop", function(resource)
    if resource ~= cache.resource then return end
    local players = GetPlayers()
    for i = 1, #players do
        local state = Player(players[i]).state
        for key in pairs(CLIENT_STATES) do
            if state[key] then state:set(key, false, true) end
        end
    end
end)

---@param source number
function LbServer.refreshPhoneState(source)
    local number, name = PhoneExports.currentPhone(source)
    LbServer.setState(source, "phoneNumber", number)
    LbServer.setState(source, "phoneName", name)
    local oldNumber = knownNumber[source] or false
    if oldNumber == number then return end
    knownNumber[source] = number
    LbServer.event("numberChanged", nil, source, number or nil, oldNumber or nil)
    LbServer.clientEvent(source, "numberChanged", nil, number or nil)
    if number and pendingGenerated[number] then
        pendingGenerated[number] = nil
        LbServer.event("phoneNumberGenerated", nil, source, number)
    end
end

AddEventHandler("tgiann-phone:hook:sessionChanged", function(playerId)
    LbServer.refreshPhoneState(playerId)
end)

AddEventHandler("tgiann-phone:hook:sessionDestroyed", function(playerId)
    local oldNumber = knownNumber[playerId]
    knownNumber[playerId] = nil
    if not oldNumber or GetPlayerName(playerId) == nil then return end
    LbServer.setState(playerId, "phoneNumber", false)
    LbServer.setState(playerId, "phoneName", false)
    LbServer.event("numberChanged", nil, playerId, nil, oldNumber)
    LbServer.clientEvent(playerId, "numberChanged", nil, nil)
end)

AddEventHandler("tgiann-phone:hook:numberGenerated", function(number, citizenid)
    local source = citizenid and LbServer.sourceOfIdentifier(citizenid)
    if source then
        LbServer.event("phoneNumberGenerated", nil, source, number)
        return
    end
    pendingGenerated[number] = true
end)

AddEventHandler("tgiann-phone:hook:galleryDeleted", function(playerId, number, links)
    for _, link in ipairs(links) do
        LbServer.event("deletedFromGallery", nil, playerId, number, link)
    end
end)

AddEventHandler("playerDropped", function()
    knownNumber[source] = nil
end)

---The phone number state bag is ready right after spawn, not only after the first phone open.
---@param source number
local function equip(source)
    if not LbServer.isOnline(source) then return end
    LbServer.sessionOf(source)
    LbServer.refreshPhoneState(source)
end

AddEventHandler("tgiann-phone:playerLoaded", function()
    local playerId = source
    Wait(2000)
    equip(playerId)
end)

CreateThread(function()
    Wait(3000)
    for _, id in ipairs(GetPlayers()) do
        equip(tonumber(id) --[[@as number]])
    end
end)
