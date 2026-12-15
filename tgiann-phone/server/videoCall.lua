---Video calls: WebRTC runs in the phones, tgiann-phone-lib relays the signaling and hands out the ICE servers.
---Every active call keeps a lib video session with its joined phones (number -> source).
local Calls = __tlua['tgiann-phone/server/classes/call'].Calls;
local PhoneLib = __tlua['tgiann-phone/server/phoneLib'].PhoneLib;

---@type table<number, number> call id -> lib video session id
local sessions = {}

---@return PhoneCall? call
local function joinedIn(source)
    local call = Calls.bySource(source)
    if not call or call.status ~= "active" then return nil end
    local p = call:participantOf(source)
    if not p or p.state ~= "joined" then return nil end
    return call
end

AddEventHandler("tgiann-phone:hook:callUpdated", function(callId)
    local call = Calls.byId[callId]
    if not config.videoCalls.active or not call or call.status ~= "active" then return end
    -- A job line that hides its callers runs no video: the session names every member by number
    if call.lineMask and call.lineMask.alias then
        local open = sessions[callId]
        if open then
            sessions[callId] = nil
            PhoneLib:VideoSessionClose(open)
        end
        return
    end
    local members = {}
    for number, p in pairs(call.participants) do
        if p.state == "joined" and p.source then members[number] = p.source end
    end
    local id = sessions[callId]
    if not id then
        id = PhoneLib:VideoSessionOpen("tgiann-phone")
        sessions[callId] = id
    end
    PhoneLib:VideoSessionSync(id, members)
end)

AddEventHandler("tgiann-phone:hook:callEnded", function(callId)
    local id = sessions[callId]
    if not id then return end
    sessions[callId] = nil
    PhoneLib:VideoSessionClose(id)
end)

---Camera on/off for the call; everyone in the call learns it through the state push.
lib.callback.register("tgiann-phone:callVideo", function(source, data)
    if not config.videoCalls.active then return { ok = false, error = "UI_CALL_ERR_VIDEO_OFF" } end
    local call = joinedIn(source)
    if not call or type(data) ~= "table" then return { ok = false, error = "UI_CALL_ERR_NOT_ACTIVE" } end
    if data.on and call.lineMask and call.lineMask.alias then return { ok = false, error = "UI_CALL_ERR_VIDEO_OFF" } end
    if data.on and call:joinedCount() > config.videoCalls.maxParticipants then
        return { ok = false, error = "UI_CALL_ERR_VIDEO_FULL" }
    end
    call:setVideo(source, data.on == true)
    return { ok = true }
end)
-- built from videoCall.tlua by cfx-lua-ls
