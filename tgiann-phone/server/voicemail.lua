local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/voicemail'] = __tlua_m; ---Voicemail: a caller nobody answered (missed, declined, phone off) hears the
---greeting and records a message through tgiann-voice-lib; the message lands
---in the callee's Voicemail list with a notification.
local AddPhoneNotificationToNumber = __tlua['tgiann-phone/server/notification'].AddPhoneNotificationToNumber;
local FormatPhoneNumber = __tlua['tgiann-phone/shared/number'].FormatPhoneNumber;

local Calls = __tlua['tgiann-phone/server/classes/call'].Calls;

local CallVoice = __tlua['tgiann-phone/server/callVoice'].CallVoice;
local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;

local Voicemail = {} __tlua_m.Voicemail = Voicemail;

local PAGE_SIZE = 30
local MAX_URL = 500

local function libReady()
    return config.calls.voicemail.active and IsResourceStarted("tgiann-voice-lib")
end

---A ringing 1-on-1 call can turn into a voicemail session for the caller.
function Voicemail.canStart(call)
    return libReady() and call.status == "ringing" and call.fixedLine == nil and #call.order == 2
end

---Same for a call that never rang (callee offline).
function Voicemail.canStartOffline(call)
    return libReady() and call.fixedLine == nil and #call.order == 2
end

---Turns the call into a voicemail session for its owner: the greeting plays
---on their phone, the recording starts when the UI reports the tone.
---@param target string number the message is for
function Voicemail.start(call, target)
    call.status = "voicemail"
    call.voicemail = { ["for"] = target, recording = false }
    CallVoice.releaseAll(call)
    Calls.byNumber[target] = nil
    call:push()
end

---The greeting and tone are over on the caller's phone: capture their voice.
function Voicemail.record(call, source)
    local vm = call.voicemail
    if not vm or vm.recording or call.status ~= "voicemail" then return false end
    local p = call:participantOf(source)
    if not p or p.number ~= call.owner then return false end
    exports["tgiann-voice-lib"]:StartVoiceCapture(source, 2.0, config.calls.voicemail.bitrate)
    vm.recording = true
    vm.source = source
    call:push()
    local callId = call.id
    SetTimeout(config.calls.voicemail.maxSeconds * 1000, function()
        local live = Calls.byId[callId]
        if live and live.status == "voicemail" and live.voicemail and live.voicemail.recording then
            Voicemail.finish(live)
        end
    end)
    return true
end

---@param duration number ms
local function save(toNumber, fromNumber, url, duration)
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_voicemails (number, from_number, url, duration, created_at, listened) VALUES (?, ?, ?, ?, ?, 0)",
        { toNumber, fromNumber, url:sub(1, MAX_URL), duration, os.time() * 1000 }
    )
    if not id then return end
    AddPhoneNotificationToNumber(toNumber, {
        app = "phone",
        category = "voicemail",
        title = FormatPhoneNumber(fromNumber),
        message = t("VOICEMAIL_NOTIF"),
        clickData = { app = "phone", kind = "voicemail", number = fromNumber },
    })
end

---Ends the voicemail session: a running recording is stored and delivered, then the call closes.
function Voicemail.finish(call)
    local vm = call.voicemail
    if not vm then
        call:finish("ended")
        return
    end
    call.voicemail = nil
    if vm.recording and vm.source and libReady() then
        local toNumber, fromNumber = vm["for"], call.owner
        exports["tgiann-voice-lib"]:StoreVoiceCapture(vm.source, ("vm_%d_%d"):format(call.id, os.time()), function(url, duration)
            if type(url) ~= "string" then return end
            CreateThread(function()
                save(toNumber, fromNumber, url, type(duration) == "number" and math.max(0, math.floor(duration)) or 0)
            end)
        end)
    end
    call:finish("ended")
end

local function toVoicemail(row)
    return {
        id = row.id,
        number = row.from_number,
        url = row.url,
        duration = row.duration,
        time = row.created_at,
        listened = row.listened == true or row.listened == 1,
    }
end

---@return string? number
local function numberOf(source)
    local session = Sessions.getReady(source)
    if not session then return nil end
    return session:getNumber()
end

lib.callback.register("tgiann-phone:voicemailsRecent", function(source, data)
    local number = numberOf(source)
    if not number then return { ok = false } end
    local offset = type(data) == "table" and tonumber(data.offset) or 0
    local rows = MySQL.query.await(
        "SELECT id, from_number, url, duration, created_at, listened FROM tgiann_phone_voicemails WHERE number = ? ORDER BY id DESC LIMIT ? OFFSET ?",
        { number, PAGE_SIZE + 1, offset }
    ) or {}
    local hasMore = #rows > PAGE_SIZE
    if hasMore then rows[#rows] = nil end
    local list = {}
    for i, row in ipairs(rows) do list[i] = toVoicemail(row) end
    return { ok = true, voicemails = list, hasMore = hasMore }
end)

lib.callback.register("tgiann-phone:voicemailListened", function(source, data)
    local number = numberOf(source)
    if not number or type(data) ~= "table" or type(data.id) ~= "number" then return false end
    MySQL.update.await("UPDATE tgiann_phone_voicemails SET listened = 1 WHERE id = ? AND number = ?", { data.id, number })
    return true
end)

lib.callback.register("tgiann-phone:voicemailDelete", function(source, data)
    local number = numberOf(source)
    if not number or type(data) ~= "table" or type(data.id) ~= "number" then return false end
    local row = MySQL.single.await("SELECT url FROM tgiann_phone_voicemails WHERE id = ? AND number = ?", { data.id, number })
    if not row then return false end
    MySQL.update.await("DELETE FROM tgiann_phone_voicemails WHERE id = ? AND number = ?", { data.id, number })
    if IsResourceStarted("tgiann-voice-lib") then
        exports["tgiann-voice-lib"]:DeleteStoredVoice(row.url)
    end
    return true
end)

---The greeting ended on the caller's phone: start recording.
lib.callback.register("tgiann-phone:callVoicemailRecord", function(source)
    local call = Calls.bySource(source)
    if not call then return false end
    return Voicemail.record(call, source)
end)

---Every call this number had with another number, newest first.
lib.callback.register("tgiann-phone:callsWith", function(source, data)
    local number = numberOf(source)
    if not number or type(data) ~= "table" or type(data.number) ~= "string" then return { ok = false } end
    local other = (data.number):gsub("%D", "")
    local offset = tonumber(data.offset) or 0
    local rows = MySQL.query.await(
        "SELECT id, other_number, direction, started_at, duration, recording_url FROM tgiann_phone_calls WHERE number = ? AND other_number = ? ORDER BY id DESC LIMIT ? OFFSET ?",
        { number, other, PAGE_SIZE + 1, offset }
    ) or {}
    local hasMore = #rows > PAGE_SIZE
    if hasMore then rows[#rows] = nil end
    local calls = {}
    for i, row in ipairs(rows) do
        calls[i] = { id = row.id, number = row.other_number, direction = row.direction, time = row.started_at, duration = row.duration, recordingUrl = row.recording_url }
    end
    return { ok = true, calls = calls, hasMore = hasMore }
end)
-- built from voicemail.tlua by cfx-lua-ls
