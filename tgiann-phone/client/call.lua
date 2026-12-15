---Call bridge: server state pushes into the NUI and NUI actions to the server.
---Audio (who hears whom) is handled in client/voice.lua.
local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

;
-- Calls that run on this client only (lb-phone custom numbers): StartLocalCall takes a dialed number
-- (true = handled), LocalCallAction answers the call screen.
;

local PhoneCamera = __tlua['tgiann-phone/client/camera'].PhoneCamera;

local ClockRing = __tlua['tgiann-phone/client/clock'].ClockRing;
local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

---Last call state of this phone (keybinds act on it).
local currentCall = nil
local talkThread = false

---@return boolean handled, any result
local function localAction(action, data)
    if not (currentCall and currentCall.localCall and __tlua['tgiann-phone/compat/lb-phone/client_numbers'].LocalCallAction) then return false end
    return true, __tlua['tgiann-phone/compat/lb-phone/client_numbers'].LocalCallAction(action, data)
end

---While a call is active, the others learn when this player talks (video speaker highlight).
local function startTalkThread()
    if talkThread then return end
    talkThread = true
    CreateThread(function()
        local last = false
        while currentCall and currentCall.status == "active" do
            local talking = NetworkIsPlayerTalking(cache.playerId) == 1
            if talking ~= last then
                last = talking
                TriggerServerEvent("tgiann-phone:callTalking", talking)
            end
            Wait(200)
        end
        talkThread = false
    end)
end

RegisterNetEvent("tgiann-phone:callState")
AddEventHandler("tgiann-phone:callState", function(view)
    currentCall = view
    Phone.callOngoing = view.status == "ringing" or view.status == "active" or view.status == "voicemail"
    if view.status == "active" then startTalkThread() end
    -- An incoming ring lifts the pocketed phone for the pulse (or opens it
    -- when the peek is off); a phone already in the hand rings in the pulse
    view.phoneWasOpen = Phone.isOpen
    view.answerBlocked = Phone:answerBlocked()
    if view.status == "ringing" and view.direction == "incoming" and not Phone.isOpen then
        if config.notifications.peek.active then
            Phone:peek(nil, "call")
        else
            Phone:open(true)
        end
    elseif view.status == "ended" then
        -- A video call leaves its scripted camera behind otherwise
        PhoneCamera.stop()
        Phone:releasePeek()
    elseif Phone.peeking then
        Phone:holdPeek(nil)
    end
    UiUtility.sendNuiMessage("callState", view)
    Editable.onCallState(view)
    TriggerEvent("tgiann-phone:hook:callState", view)
end)

---Answer key / command: an incoming ring, else a ringing alarm or timer.
local function acceptCall()
    local view = currentCall
    if not view or view.status ~= "ringing" or view.direction ~= "incoming" then
        if __tlua['tgiann-phone/client/appCall'].AppCallKey("accept") then return end
        ClockRing.key("accept")
        return
    end
    if Phone:answerBlocked() then
        Notify("CALL_DEAD_CANT_ANSWER", "error")
        return
    end
    lib.callback.await("tgiann-phone:callAccept", false)
end

---Decline key / command: declines a ring, stops a ringing alarm or timer, hangs up an ongoing call.
local function declineCall()
    local view = currentCall
    local incoming = view and view.status == "ringing" and view.direction == "incoming"
    if not incoming and ClockRing.key("decline") then return end
    if not view or view.status == "ended" then
        __tlua['tgiann-phone/client/appCall'].AppCallKey("decline")
        return
    end
    if localAction("hangup") then return end
    if view.status == "ringing" and view.direction == "incoming" then
        lib.callback.await("tgiann-phone:callDecline", false)
    else
        lib.callback.await("tgiann-phone:callHangup", false)
    end
end

---This phone's own seat still rings (incoming call or a group call invite).
local function ringingForMe(view)
    for _, p in ipairs(view.participants or {}) do
        if p.number == view.me then return p.state == "ringing" end
    end
    return view.status == "ringing" and view.direction == "incoming"
end

AddEventHandler("tgiann-phone:deadChanged", function(dead)
    local view = currentCall
    if not view or view.status == "ended" then return end
    if dead and config.dead.endCallsOnDeath then
        if ringingForMe(view) then
            lib.callback.await("tgiann-phone:callDecline", false)
        else
            lib.callback.await("tgiann-phone:callHangup", false)
        end
        return
    end
    view.answerBlocked = Phone:answerBlocked()
    UiUtility.sendNuiMessage("callState", view)
    if not dead and ringingForMe(view) and not Phone.isOpen then Phone:peek(nil, "call") end
end)

lib.addKeybind({
    name = "tgiann_phone_accept",
    description = t("KEYBIND_ACCEPT_CALL"),
    defaultKey = config.calls.keys.accept.key,
    onPressed = acceptCall,
})

lib.addKeybind({
    name = "tgiann_phone_decline",
    description = t("KEYBIND_DECLINE_CALL"),
    defaultKey = config.calls.keys.decline.key,
    onPressed = declineCall,
})

RegisterCommand(config.calls.keys.accept.command, acceptCall, false)
RegisterCommand(config.calls.keys.decline.command, declineCall, false)

RegisterNetEvent("tgiann-phone:callTalking")
AddEventHandler("tgiann-phone:callTalking", function(data)
    UiUtility.sendNuiMessage("callTalking", data)
end)

RegisterNetEvent("tgiann-phone:callRecordingNotice")
AddEventHandler("tgiann-phone:callRecordingNotice", function(byNumber)
    UiUtility.sendNuiMessage("callRecordingNotice", byNumber)
end)

RegisterNuiCallback("callStart", function(data, cb)
    if __tlua['tgiann-phone/compat/lb-phone/client_numbers'].StartLocalCall and type(data) == "table" and __tlua['tgiann-phone/compat/lb-phone/client_numbers'].StartLocalCall(data) then return cb({ ok = true }) end
    cb(lib.callback.await("tgiann-phone:callStart", false, data))
end)

RegisterNuiCallback("callAccept", function(_, cb)
    if Phone:answerBlocked() then return cb(false) end
    cb(lib.callback.await("tgiann-phone:callAccept", false))
end)

RegisterNuiCallback("callDecline", function(_, cb)
    local handled, result = localAction("hangup")
    if handled then return cb(result) end
    cb(lib.callback.await("tgiann-phone:callDecline", false))
end)

RegisterNuiCallback("callHangup", function(_, cb)
    local handled, result = localAction("hangup")
    if handled then return cb(result) end
    cb(lib.callback.await("tgiann-phone:callHangup", false))
end)

RegisterNuiCallback("callInvite", function(data, cb)
    local handled, result = localAction("invite", data)
    if handled then return cb(result) end
    cb(lib.callback.await("tgiann-phone:callInvite", false, data))
end)

RegisterNuiCallback("callHold", function(data, cb)
    local handled, result = localAction("hold", data)
    if handled then return cb(result) end
    cb(lib.callback.await("tgiann-phone:callHold", false, data))
end)

RegisterNuiCallback("callMute", function(data, cb)
    local handled, result = localAction("mute", data)
    if handled then return cb(result) end
    cb(lib.callback.await("tgiann-phone:callMute", false, data))
end)

RegisterNuiCallback("callSpeaker", function(data, cb)
    local handled, result = localAction("speaker", data)
    if handled then return cb(result) end
    cb(lib.callback.await("tgiann-phone:callSpeaker", false, data))
end)

RegisterNuiCallback("callRecord", function(data, cb)
    local handled, result = localAction("record", data)
    if handled then return cb(result) end
    cb(lib.callback.await("tgiann-phone:callRecord", false, data))
end)

-- In-call keypad presses (only calls that run on this client listen to them)
RegisterNuiCallback("callKeypad", function(data, cb)
    cb(true)
    localAction("keypad", data)
end)

RegisterNuiCallback("callCurrent", function(_, cb)
    cb(lib.callback.await("tgiann-phone:callCurrent", false))
end)

RegisterNuiCallback("callVoicemailRecord", function(_, cb)
    cb(lib.callback.await("tgiann-phone:callVoicemailRecord", false))
end)

RegisterNuiCallback("voicemailsRecent", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voicemailsRecent", false, data))
end)

RegisterNuiCallback("voicemailListened", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voicemailListened", false, data))
end)

RegisterNuiCallback("voicemailDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voicemailDelete", false, data))
end)

RegisterNuiCallback("callsWith", function(data, cb)
    cb(lib.callback.await("tgiann-phone:callsWith", false, data))
end)

RegisterNuiCallback("callsRecent", function(data, cb)
    cb(lib.callback.await("tgiann-phone:callsRecent", false, data))
end)

RegisterNuiCallback("callBlock", function(data, cb)
    cb(lib.callback.await("tgiann-phone:callBlock", false, data))
end)
-- built from call.tlua by cfx-lua-ls
