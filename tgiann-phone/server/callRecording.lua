local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/callRecording'] = __tlua_m; ---Call recording through tgiann-voice-lib: captures the recorder's phone and
---every other participant; the lib stores the file (config.storage of the lib),
---the url lands on the recorder's log row and the recording shows up in their
---Voice Recorder app. Everyone in the call is told (config.calls.recording.notifyOthers).
local FormatPhoneNumber = __tlua['tgiann-phone/shared/number'].FormatPhoneNumber;

local Calls = __tlua['tgiann-phone/server/classes/call'].Calls;

local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;
;

local CallRecording = {} __tlua_m.CallRecording = CallRecording;

local function libReady()
    return config.calls.recording.active and IsResourceStarted("tgiann-voice-lib")
end

---@return number[] sources of every joined participant
local function joinedSources(call)
    local list = {}
    for _, p in pairs(call.participants) do
        if p.state == "joined" and p.source then list[#list + 1] = p.source end
    end
    return list
end

---@param source number recorder
---@return string? errorKey
function CallRecording.start(call, source)
    if not libReady() then return "UI_CALL_ERR_RECORD_OFF" end
    if call.recording then return "UI_CALL_ERR_RECORDING" end
    local p = call:participantOf(source)
    if not p or p.state ~= "joined" then return "UI_CALL_ERR_NOT_IN_CALL" end
    -- Mumble tap: the recorder's own voice plus the call parties regardless of distance
    exports["tgiann-voice-lib"]:StartVoiceCapture(source, config.calls.recording.radius, config.calls.recording.bitrate, joinedSources(call))
    call.recording = { by = p.number, logNumber = p.answeredBy or p.number, source = source, startedAt = os.time() * 1000 }
    if config.calls.recording.notifyOthers then
        for number, q in pairs(call.participants) do
            if q.state == "joined" and q.source and q.source ~= source then
                -- a job line member learns who records the way the line shows callers
                local by = q.line and (call:lineShows(number, p.number)) or FormatPhoneNumber(p.number)
                TriggerClientEvent("tgiann-phone:callRecordingNotice", q.source, by)
            end
        end
    end
    call:push()
    return nil
end

---Participants changed while recording: keep the capture on everyone.
function CallRecording.refresh(call)
    if not call.recording or not libReady() then return end
    exports["tgiann-voice-lib"]:SetVoiceCaptureSources(call.recording.source, joinedSources(call))
end

---Name of the recording in the Voice Recorder app: the other party, or "Group call".
local function memoName(call)
    local by = call.recording.by
    local others = {}
    for number in pairs(call.participants) do
        if number ~= by then others[#others + 1] = number end
    end
    if #others ~= 1 then return t("VR_GROUP_CALL_NAME") end
    local seat = call.participants[by]
    local label = seat and seat.line and (call:lineShows(by, others[1])) or FormatPhoneNumber(others[1])
    return t("VR_CALL_NAME", label)
end

---Stops the capture; the lib stores the file, the url is attached to the
---recorder's log row and saved as a memo in their Voice Recorder app.
function CallRecording.stop(call)
    local rec = call.recording
    if not rec then return end
    if not libReady() then
        call.recording = nil
        return
    end
    local callId, number, source = call.id, rec.logNumber, rec.source
    local name = memoName(call)
    call.recording = nil
    local session = Sessions.getReady(source)
    local accountId = session and session.account.id
    exports["tgiann-voice-lib"]:StoreVoiceCapture(source, ("call_%d_%d"):format(callId, os.time()), function(url, duration)
        if type(url) ~= "string" then return end
        url = url:sub(1, 500)
        -- Called back from the JS runtime: the awaiting queries need their own thread
        CreateThread(function()
            MySQL.update.await("UPDATE tgiann_phone_calls SET recording_url = ? WHERE call_id = ? AND number = ?", { url, callId, number })
            if not accountId then return end
            local memo = __tlua['tgiann-phone/server/voiceRecorder'].VoiceMemos.insert(accountId, name, url, duration)
            if memo then TriggerClientEvent("tgiann-phone:voiceMemoAdded", source, memo) end
        end)
    end)
end

lib.callback.register("tgiann-phone:callRecord", function(source, data)
    local call = Calls.bySource(source)
    if not call or type(data) ~= "table" then return { ok = false, error = "UI_CALL_ERR_NOT_IN_CALL" } end
    if data.on then
        local err = CallRecording.start(call, source)
        if err then return { ok = false, error = err } end
        return { ok = true }
    end
    if call.recording and call.recording.source == source then
        CallRecording.stop(call)
        call:push()
    end
    return { ok = true }
end)
-- built from callRecording.tlua by cfx-lua-ls
