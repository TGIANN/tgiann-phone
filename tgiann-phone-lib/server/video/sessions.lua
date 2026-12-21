---Video call sessions. A consumer opens one per call and keeps its members in sync (key = what its pages call a
---participant, a phone number for example). WebRTC signaling only travels between members of the same session
---and only members get relay credentials.

---@class (exact) VideoSession
---@field id number
---@field scope string
---@field owner string resource that opened it
---@field members table<string, number> key -> source

VideoSessions = {}

---@type table<number, VideoSession>
local sessions = {}
local nextId = 0

---Returns `session`, `key`.
---@param source number
---@param scope? string
---@return VideoSession?, string?
function VideoSessions.find(source, scope)
    for _, session in pairs(sessions) do
        if not scope or session.scope == scope then
            for key, src in pairs(session.members) do
                if src == source then return session, key end
            end
        end
    end
    return nil
end

---Returns `id`.
exports("VideoSessionOpen",
    ---@param scope string
    ---@return number
    function(scope)
        assert(type(scope) == "string" and scope ~= "", "VideoSessionOpen: scope required")
        nextId += 1
        sessions[nextId] = { id = nextId, scope = scope, owner = GetInvokingResource() or cache.resource, members = {} }
        return nextId
    end)

---Replaces the members of a session.
---`members`: key -> source.
exports("VideoSessionSync",
    ---@param id number
    ---@param members table<string, number>
    function(id, members)
        local session = sessions[id]
        if not session then return end
        ---@type table<string, number>
        local list = {}
        ---@type table<string, number>
        local given = type(members) == "table" and members or {}
        for key, src in pairs(given) do
            local source = tonumber(src)
            if source then list[tostring(key)] = source end
        end
        session.members = list
    end)

exports("VideoSessionClose",
    ---@param id number
    function(id)
        sessions[id] = nil
    end)

AddEventHandler("playerDropped", function()
    local src = source
    for _, session in pairs(sessions) do
        for key, member in pairs(session.members) do
            if member == src then session.members[key] = nil end
        end
    end
end)

AddEventHandler("onResourceStop", function(resource)
    for id, session in pairs(sessions) do
        if session.owner == resource then sessions[id] = nil end
    end
end)

local SIGNAL_TYPES = { offer = true, answer = true, ice = true }

---WebRTC offer / answer / ICE candidate relayed to one member of the sender's session in `scope`.
RegisterNetEvent("tgiann-phone-lib:videoSignal",
    ---@param data any
    function(data)
        local src = source
        if type(data) ~= "table" or type(data.scope) ~= "string" or type(data.to) ~= "string" or not SIGNAL_TYPES[data.type] then return end
        local session, from = VideoSessions.find(src, data.scope)
        if not session then return end
        local target = session.members[data.to]
        if not target or target == src then return end
        TriggerClientEvent("tgiann-phone-lib:videoSignal", target, {
            scope = session.scope,
            from = from,
            type = data.type,
            payload = data.payload,
        })
    end)
