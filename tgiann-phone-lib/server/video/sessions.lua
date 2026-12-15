local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone-lib/server/video/sessions'] = __tlua_m; ---Video call sessions. A consumer opens one per call and keeps its members in sync (key = what its pages call a
---participant, a phone number for example). WebRTC signaling only travels between members of the same session
---and only members get relay credentials.

---@class VideoSession
---@field id number
---@field scope string
---@field owner string resource that opened it
---@field members table<string, number> key -> source

local VideoSessions = {} __tlua_m.VideoSessions = VideoSessions;

local sessions = {}
local nextId = 0

---@return VideoSession? session, string? key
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

---@param scope string
---@return number id
exports("VideoSessionOpen", function(scope)
    assert(type(scope) == "string" and scope ~= "", "VideoSessionOpen: scope required")
    nextId += 1
    sessions[nextId] = { id = nextId, scope = scope, owner = GetInvokingResource() or cache.resource, members = {} }
    return nextId
end)

---Replaces the members of a session.
---@param id number
---@param members table<string, number> key -> source
exports("VideoSessionSync", function(id, members)
    local session = sessions[id]
    if not session then return end
    local list = {}
    local given = type(members) == "table" and members or {}
    for key, src in pairs(given) do
        local source = tonumber(src)
        if source then list[tostring(key)] = source end
    end
    session.members = list
end)

---@param id number
exports("VideoSessionClose", function(id)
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
RegisterNetEvent("tgiann-phone-lib:videoSignal", function(data)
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
-- built from sessions.tlua by cfx-lua-ls
