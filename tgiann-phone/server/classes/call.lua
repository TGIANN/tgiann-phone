---One phone call: 1-on-1 or group, addressed by phone numbers. Audio is the
---phone's own (server/callVoice.lua + client/voice.lua on the Mumble
---natives): every state change rebuilds who hears whom. Fixed lines
---(config.calls.fixedLines) ring every online phone of a job, the first
---one to answer takes the call.

---@class (exact) PhoneCall : OxClass
---@field id number
---@field status PhoneCallStatus
---@field owner string caller's number
---@field participants table<string, PhoneCallParticipant> by number
---@field order string[] numbers in join order
---@field startedAt number
---@field answeredAt? number
---@field endedAt? number
---@field endReason? PhoneCallEndReason
---@field fixedLine? PhoneFixedLine
---@field lineMask? { number: string, alias?: string, label?: string } how the line's members see the caller (Calls.lineMask)
---@field recording? PhoneCallRecording
---@field video boolean placed as a video call
---@field hideNumber? boolean script call placed with a hidden caller number
---@field voicemail? { for: string, recording: boolean, source?: number } caller left alone with the answering machine
---@field constructor fun(self: PhoneCall, owner: string, ownerSource: number)
---@field addParticipant fun(self: PhoneCall, number: string, sources: number[], state: PhoneCallParticipantState)
---@field participantOf fun(self: PhoneCall, source: number):PhoneCallParticipant?
---@field seatOf fun(self: PhoneCall, source: number):PhoneCallParticipant?
---@field lineAlias fun(self: PhoneCall, number?: string):string?
---@field lineShows fun(self: PhoneCall, lineNumber: string, number: string):string, string
---@field joinedCount fun(self: PhoneCall):number
---@field seatCount fun(self: PhoneCall):number
---@field releaseNumber fun(self: PhoneCall, number: string)
---@field anyRinging fun(self: PhoneCall):boolean
---@field sources fun(self: PhoneCall):number[]
---@field isVideo fun(self: PhoneCall):boolean
---@field videoFor fun(self: PhoneCall, me: PhoneCallParticipant?):boolean
---@field toView fun(self: PhoneCall, source: number):PhoneCallView
---@field push fun(self: PhoneCall, extraSources?: number[])
---@field ring fun(self: PhoneCall, number: string, sources: number[], line?: PhoneFixedLine, invitedBy?: string)
---@field accept fun(self: PhoneCall, source: number):boolean
---@field syncVoice fun(self: PhoneCall)
---@field decline fun(self: PhoneCall, source: number)
---@field missed fun(self: PhoneCall, number: string)
---@field hangup fun(self: PhoneCall, source: number)
---@field invite fun(self: PhoneCall, source: number, number: string):string?
---@field setHold fun(self: PhoneCall, source: number, on: boolean)
---@field setMuted fun(self: PhoneCall, source: number, on: boolean)
---@field setVideo fun(self: PhoneCall, source: number, on: boolean)
---@field setSpeaker fun(self: PhoneCall, source: number, on: boolean)
---@field notifyMissed fun(self: PhoneCall, p: PhoneCallParticipant)
---@field finish fun(self: PhoneCall, reason: PhoneCallEndReason, leaver?: number)
---@field writeLogs fun(self: PhoneCall)
---@field notifySummary fun(self: PhoneCall)
PhoneCall = Class("PhoneCall") --@as PhoneCall

---Registry of live calls.
Calls = {
    byId = {} --[[@as table<number, PhoneCall>]],
    ---number → call id (a number sits in one call at a time).
    byNumber = {} --[[@as table<string, number>]],
    nextId = 0,
    ---Players who turned fixed line (company) calls off for themselves
    lineCallsOff = {} --[[@as table<number, true>]],
}

---@return integer
local function now() return os.time() * 1000 end

---Open, ready phones answering to a number.
---Returns `sources`.
---@param number string
---@return number[]
function Calls.sourcesOf(number)
    ---@type number[]
    local sources = {}
    for source, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session:getNumber() == number and session:carriesPhone() then
            sources[#sources + 1] = source
        end
    end
    return sources
end

---@param number string
---@return PhoneFixedLine?
function Calls.fixedLine(number)
    for _, line in ipairs(config.calls.fixedLines) do
        if line.number == number then return line end
    end
    return nil
end

---How a line's members see a caller: `alias` replaces the number when the line hides it, `label` is the name shown
---(phone profile name when the line shows names). nil = the caller shows as is.
---`caller`: the number that brought the line into the call.
---`hidden`: script call placed with a hidden number.
---@param line PhoneFixedLine
---@param caller string
---@param callId number
---@param hidden? boolean
---@return { number: string, alias?: string, label?: string }?
function Calls.lineMask(line, caller, callId, hidden)
    local alias = (hidden or not line.revealNumber) and ("line-%d"):format(callId) or nil
    local name = line.revealName and not hidden
        and MySQL.scalar.await("SELECT holder_name FROM tgiann_phone_numbers WHERE number = ?", { caller }) or nil
    if name == "" then name = nil end
    local label = name or (alias and t("LINE_CALLER")) or nil
    if not alias and not label then return nil end
    return { number = caller, alias = alias, label = label }
end

---The other party a phone's log row and summary name: the caller for everyone else, the first other seat for the caller.
---@param call PhoneCall
---@param number string
---@return string
local function otherOf(call, number)
    if number ~= call.owner then return call.owner end
    for _, n in ipairs(call.order) do
        if n ~= number then return n end
    end
    return number
end

---Ready phones of players holding one of the jobs (fixed lines), skipping phones already in a call
---and the caller's own phone (an officer dialing the police line).
---Returns `sources`.
---@param line PhoneFixedLine
---@param exceptNumber? string
---@return number[]
function Calls.fixedLineSources(line, exceptNumber)
    ---@type number[]
    local sources = {}
    for _, source in ipairs(tgiLib.GetJobPlayers(line.jobs, line.onDuty == true)) do
        local session = Sessions.get(source)
        local number = session and session.status == "ready" and session:getNumber()
        local reachable = not Calls.lineCallsOff[source] and not (BatteryStore and BatteryStore.isDead(source)) and not (SignalStore and SignalStore.noService(source))
        if number and reachable and number ~= exceptNumber and not Calls.byNumber[number] and not Calls.bySource(source) and session:carriesPhone() then
            sources[#sources + 1] = source
        end
    end
    return sources
end

---A number that was ever handed out (a phone can be off but still has a mailbox).
---@param number string
---@return boolean
function Calls.numberExists(number)
    return MySQL.scalar.await("SELECT 1 FROM tgiann_phone_numbers WHERE number = ?", { number }) ~= nil
end

---@param owner string
---@param blocked string
---@return boolean
function Calls.isBlocked(owner, blocked)
    local found = MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_blocked WHERE number = ? AND blocked = ?",
        { owner, blocked }
    )
    return found ~= nil
end

---@param source number
---@return PhoneCall?
function Calls.bySource(source)
    for _, call in pairs(Calls.byId) do
        if call:participantOf(source) then return call end
    end
    return nil
end

---`owner`: caller's number.
---@param owner string
---@param ownerSource number
function PhoneCall:constructor(owner, ownerSource)
    Calls.nextId += 1
    self.id = Calls.nextId
    self.status = "ringing"
    self.owner = owner
    self.participants = {}
    self.order = {}
    self.startedAt = now()
    self.video = false
    Calls.byId[self.id] = self
    self:addParticipant(owner, { ownerSource }, "joined")
    self.participants[owner].joinedAt = self.startedAt
end

---`sources`: phones that ring for this participant (several for fixed lines).
---@param number string
---@param sources number[]
---@param state PhoneCallParticipantState
function PhoneCall:addParticipant(number, sources, state)
    if self.participants[number] then
        for i, n in ipairs(self.order) do
            if n == number then
                table.remove(self.order, i)
                break
            end
        end
    end
    self.participants[number] = {
        number = number,
        sources = sources,
        source = state == "joined" and sources[1] or nil,
        state = state,
        muted = false,
        hold = false,
        speaker = false,
        video = false,
        ringStartedAt = now(),
    }
    self.order[#self.order + 1] = number
    Calls.byNumber[number] = self.id
end

---The participant a player source belongs to (joined or still ringing on that phone).
---@param source number
---@return PhoneCallParticipant?
function PhoneCall:participantOf(source)
    for _, p in pairs(self.participants) do
        if p.source == source and p.state == "joined" then return p end
        if p.state == "ringing" then
            for _, s in ipairs(p.sources) do
                if s == source then return p end
            end
        end
    end
    return nil
end

---The seat a phone holds or held in this call, left seats included (final views).
---@param source number
---@return PhoneCallParticipant?
function PhoneCall:seatOf(source)
    local live = self:participantOf(source)
    if live then return live end
    for _, p in pairs(self.participants) do
        if p.source == source or (p.rang and p.rang[source]) then return p end
    end
    return nil
end

---How a job line seat sees a number in this call when the line hides callers: every number that is not a line gets
---an alias, so a member can not learn the caller through a third party either. nil = shown as is.
---@param number? string
---@return string?
function PhoneCall:lineAlias(number)
    local mask = self.lineMask
    if not mask or not mask.alias or not number then return nil end
    local seat = self.participants[number]
    if seat and seat.line then return nil end
    if number == mask.number then return mask.alias end
    for i, n in ipairs(self.order) do
        if n == number then return ("%s-%d"):format(mask.alias, i) end
    end
    return mask.alias
end

---Title and number a job line member's notification, log row or memo shows for another party.
---`lineNumber`: the line seat's number.
---Returns `title`, `number`.
---@param lineNumber string
---@param number string
---@return string, string
function PhoneCall:lineShows(lineNumber, number)
    local mask = self.lineMask
    local label = mask and number == mask.number and mask.label or nil
    if self:lineAlias(number) then return label or t("LINE_CALLER"), lineNumber end
    return label or FormatPhoneNumber(number), number
end

---@return number
function PhoneCall:joinedCount()
    local n = 0
    for _, p in pairs(self.participants) do
        if p.state == "joined" then n += 1 end
    end
    return n
end

---Seats taken right now: joined phones plus pending rings.
---@return number
function PhoneCall:seatCount()
    local n = 0
    for _, p in pairs(self.participants) do
        if p.state == "joined" or p.state == "ringing" then n += 1 end
    end
    return n
end

---A number that is done with this call can be reached by other calls again.
---@param number string
function PhoneCall:releaseNumber(number)
    if Calls.byNumber[number] == self.id then Calls.byNumber[number] = nil end
end

---@return boolean
function PhoneCall:anyRinging()
    for _, p in pairs(self.participants) do
        if p.state == "ringing" then return true end
    end
    return false
end

---Every source that should see this call's state.
---@return number[]
function PhoneCall:sources()
    ---@type number[]
    local list = {}
    for _, p in pairs(self.participants) do
        if p.state == "joined" and p.source then
            list[#list + 1] = p.source
        elseif p.state == "ringing" then
            for _, s in ipairs(p.sources) do list[#list + 1] = s end
        end
    end
    return list
end

---Placed as a video call or someone in it streams their camera.
---@return boolean
function PhoneCall:isVideo()
    if not config.videoCalls.active then return false end
    if self.video then return true end
    for _, p in pairs(self.participants) do
        if p.state == "joined" and p.video then return true end
    end
    return false
end

---A video call turns this seat's camera on when it connects, unless the call has no room for another camera.
---@param me PhoneCallParticipant?
---@return boolean
function PhoneCall:videoFor(me)
    if not self:isVideo() then return false end
    local cameras = self:joinedCount() + ((me and me.state == "ringing") and 1 or 0)
    return cameras <= config.videoCalls.maxParticipants
end

---State snapshot for one phone.
---@param source number
---@return PhoneCallView
function PhoneCall:toView(source)
    local me = self:seatOf(source)
    -- An invite into a live call rings on this phone like a fresh incoming call
    local invited = me ~= nil and me.state == "ringing" and self.status == "active"
    local gone = me ~= nil and me.state == "left" and self.status ~= "ended"
    -- A job line member sees the caller the way the line settings allow
    local mask = me and me.line and self.lineMask or nil
    ---@param number string
    ---@return string
    local function shown(number) return mask and self:lineAlias(number) or number end
    local participants = {}
    for _, number in ipairs(self.order) do
        local p = self.participants[number]
        local hidden = shown(number) ~= number
        participants[#participants + 1] = {
            number = shown(number),
            state = p.state,
            muted = p.muted,
            hold = p.hold,
            speaker = p.speaker,
            video = p.video,
            source = not hidden and p.source or nil,
            avatarUrl = not hidden and ContactPhotos.forViewer(source, number) or nil,
        }
    end
    return {
        id = self.id,
        video = not (mask and mask.alias) and self:videoFor(me),
        status = invited and "ringing" or gone and "ended" or self.status,
        owner = shown(self.owner),
        me = me and me.number or nil,
        direction = me and me.number == self.owner and "outgoing" or "incoming",
        invite = invited and { by = shown(me.invitedBy or self.owner), count = self:joinedCount() } or nil,
        participants = participants,
        startedAt = self.startedAt,
        answeredAt = self.answeredAt,
        endedAt = gone and me.endedAt or self.endedAt,
        endReason = gone and "ended" or self.endReason,
        fixedLine = self.fixedLine and self.fixedLine.label or nil,
        lineCaller = mask and mask.label and { number = shown(mask.number), label = mask.label } or nil,
        recording = self.recording and { by = shown(self.recording.by) } or nil,
        voicemail = self.voicemail and { recording = self.voicemail.recording } or nil,
    }
end

---Pushes the state to every phone in the call.
---`extraSources`: phones that just left and need the final state too.
---@param extraSources? number[]
function PhoneCall:push(extraSources)
    ---@type table<integer, boolean>
    local seen = {}
    ---@param source integer
    local function send(source)
        if seen[source] then return end
        seen[source] = true
        TriggerClientEvent("tgiann-phone:callState", source, self:toView(source))
    end
    for _, source in ipairs(self:sources()) do send(source) end
    for _, source in ipairs(extraSources or {}) do send(source) end
    TriggerEvent("tgiann-phone:hook:callUpdated", self.id)
end

---Rings a number (or a fixed line); the ring timeout marks it missed.
---`invitedBy`: number that added this seat to a live call.
---@param number string
---@param sources number[]
---@param line? PhoneFixedLine
---@param invitedBy? string
function PhoneCall:ring(number, sources, line, invitedBy)
    self:addParticipant(number, sources, "ringing")
    local seat = self.participants[number]
    seat.line = line
    seat.invitedBy = invitedBy
    if line then
        -- the phones this line rang on still get the final state masked (they hold no seat source)
        seat.rang = {}
        for _, s in ipairs(sources) do seat.rang[s] = true end
    end
    if line and not self.fixedLine then
        self.fixedLine = line
        self.lineMask = Calls.lineMask(line, invitedBy or self.owner, self.id, self.hideNumber)
        if self.lineMask and self.lineMask.alias then
            -- No video: the video session names every phone by its number
            self.video = false
            for _, p in pairs(self.participants) do p.video = false end
        end
    end
    local callId = self.id
    SetTimeout(config.calls.ringSeconds * 1000, function()
        local call = Calls.byId[callId]
        local p = call and call.participants[number]
        if p and p == seat and p.state == "ringing" then call:missed(number) end
    end)
end

---A ringing phone answered.
---@param source number
---@return boolean
function PhoneCall:accept(source)
    local p = self:participantOf(source)
    if not p or p.state ~= "ringing" then return false end
    local session = Sessions.get(source)
    if not session then return false end
    -- Fixed line: the answering player's real number owns the seat now
    if p.line then
        p.answeredBy = session:getNumber()
    end
    ---@type number[]
    local others = {}
    for _, s in ipairs(p.sources) do
        if s ~= source then others[#others + 1] = s end
    end
    p.sources = { source }
    p.source = source
    p.state = "joined"
    p.joinedAt = now()
    local firstAnswer = self.status == "ringing"
    if firstAnswer then
        self.status = "active"
        self.answeredAt = p.joinedAt
    end
    for _, s in ipairs(others) do
        TriggerClientEvent("tgiann-phone:callState", s, { id = self.id, status = "ended", endReason = "taken" })
    end
    self:syncVoice()
    self:push()
    if firstAnswer then TriggerEvent("tgiann-phone:hook:callAnswered", self.id, source) end
    return true
end

---Rebuilds who hears whom after any change of the joined set / hold / mute / speaker.
function PhoneCall:syncVoice()
    CallVoice.sync(self)
end

---A ringing phone declined.
---@param source number
function PhoneCall:decline(source)
    local p = self:participantOf(source)
    if not p or p.state ~= "ringing" then return end
    p.state = "declined"
    p.endedAt = now()
    for _, s in ipairs(p.sources) do
        if s ~= source then
            TriggerClientEvent("tgiann-phone:callState", s, { id = self.id, status = "ended", endReason = "declined" })
        end
    end
    p.sources = { source }
    if self.status == "active" then
        -- Declined invite: the live call goes on without this seat
        p.sources = {}
        self:releaseNumber(p.number)
        TriggerClientEvent("tgiann-phone:callState", source, { id = self.id, status = "ended", endReason = "declined" })
        self:push()
        return
    end
    if self:joinedCount() < 2 and not self:anyRinging() then
        if Voicemail.canStart(self) then
            -- The decliner is done; the caller goes on to the answering machine
            TriggerClientEvent("tgiann-phone:callState", source, { id = self.id, status = "ended", endReason = "declined" })
            p.sources = {}
            Voicemail.start(self, p.number)
        else
            -- The decliner is no longer a live source: hand them the final state explicitly
            self:finish("declined", source)
        end
    else
        self:push({ source })
    end
end

---Ring timeout ran out for a participant.
---@param number string
function PhoneCall:missed(number)
    local p = self.participants[number]
    if not p or p.state ~= "ringing" then return end
    p.state = "missed"
    p.endedAt = now()
    self:notifyMissed(p)
    local ringers = p.sources
    p.sources = {}
    for _, s in ipairs(ringers) do
        TriggerClientEvent("tgiann-phone:callState", s, { id = self.id, status = "ended", endReason = "missed" })
    end
    if self:joinedCount() < 2 and not self:anyRinging() then
        if Voicemail.canStart(self) then
            Voicemail.start(self, number)
        else
            self:finish("noAnswer")
        end
    else
        self:releaseNumber(number)
        self:push()
    end
end

---A joined participant hangs up (or a ringing phone cancels its own call).
---@param source number
function PhoneCall:hangup(source)
    local p = self:participantOf(source)
    if not p then return end
    if self.status == "voicemail" then
        Voicemail.finish(self)
        return
    end
    if p.state == "ringing" then
        -- Only the ringing phone itself can not "hang up"; the caller cancelling is handled by finish
        return
    end
    p.state = "left"
    p.video = false
    p.endedAt = now()
    CallVoice.release(self, source)
    Calls.byNumber[p.number] = nil
    -- A pending invite alone with one person is not a call: it rings out as missed
    if self:joinedCount() < 2 then
        self:finish("ended", source)
    else
        self:syncVoice()
        if p.number == self.owner then
            -- Ownership passes on so the call keeps a caller reference
            for _, number in ipairs(self.order) do
                if self.participants[number].state == "joined" then
                    self.owner = number
                    break
                end
            end
        end
        self:push({ source })
    end
end

---Rings another number into an active call; it joins once that phone answers.
---`source`: inviter.
---Returns `error` (lang key).
---@param source number
---@param number string
---@return string?
function PhoneCall:invite(source, number)
    local inviter = self:participantOf(source)
    if not inviter or inviter.state ~= "joined" then return "UI_CALL_ERR_NOT_IN_CALL" end
    if self.status ~= "active" then return "UI_CALL_ERR_NOT_ACTIVE" end
    local seat = self.participants[number]
    if seat and (seat.state == "joined" or seat.state == "ringing") then return "UI_CALL_ERR_ALREADY" end
    if self:seatCount() >= config.calls.maxParticipants then return "UI_CALL_ERR_FULL" end
    -- A line that hides its caller hands the call only to another line: a personal phone would see the caller
    if inviter.line and self.lineMask and self.lineMask.alias and not Calls.fixedLine(number) then
        return "UI_CALL_ERR_UNAVAILABLE"
    end
    local err, sources, line = Calls.resolveTarget(inviter.number, number)
    if err or not sources then return err or "UI_CALL_ERR_UNAVAILABLE" end
    self:ring(number, sources, line, inviter.answeredBy or inviter.number)
    self:push()
    return nil
end

---@param source number
---@param on boolean
function PhoneCall:setHold(source, on)
    local p = self:participantOf(source)
    if not p or p.state ~= "joined" then return end
    p.hold = on
    self:syncVoice()
    self:push()
end

---@param source number
---@param on boolean
function PhoneCall:setMuted(source, on)
    local p = self:participantOf(source)
    if not p or p.state ~= "joined" then return end
    p.muted = on
    self:syncVoice()
    self:push()
end

---@param source number
---@param on boolean
function PhoneCall:setVideo(source, on)
    local p = self:participantOf(source)
    if not p or p.state ~= "joined" or p.video == on then return end
    p.video = on
    self:push()
end

---@param source number
---@param on boolean
function PhoneCall:setSpeaker(source, on)
    local p = self:participantOf(source)
    if not p or p.state ~= "joined" then return end
    p.speaker = on
    self:syncVoice()
    self:push()
end

---Missed-call notification for the phone(s) of a number.
---@param p PhoneCallParticipant
function PhoneCall:notifyMissed(p)
    ---@type string[]
    local numbers = {}
    if p.line then
        for _, s in ipairs(p.sources) do
            local session = Sessions.get(s)
            local n = session and session:getNumber()
            if n then numbers[#numbers + 1] = n end
        end
    else
        numbers[1] = p.number
    end
    local caller = p.invitedBy or self.owner
    local title = FormatPhoneNumber(caller)
    if p.line then title, caller = self:lineShows(p.line.number, caller) end
    for _, number in ipairs(numbers) do
        AddPhoneNotificationToNumber(number, {
            app = "phone",
            category = "missed_call",
            title = title,
            message = t("CALL_MISSED_NOTIF"),
            clickData = { app = "phone", kind = "missedCall", number = caller },
        })
    end
end

---Ends the call for everyone, writes the logs.
---`leaver`: source that hung up last (gets the final state too).
---@param reason PhoneCallEndReason
---@param leaver? number
function PhoneCall:finish(reason, leaver)
    if self.status == "ended" then return end
    self.status = "ended"
    self.endReason = reason
    self.endedAt = now()
    local finalSources = self:sources()
    CallVoice.releaseAll(self)
    for _, p in pairs(self.participants) do
        if p.state == "ringing" then
            p.state = "missed"
            p.endedAt = self.endedAt
            if reason == "ended" or reason == "cancelled" then self:notifyMissed(p) end
        end
        if p.state == "joined" then
            p.state = "left"
            p.endedAt = self.endedAt
        end
        Calls.byNumber[p.number] = nil
    end
    if self.recording then CallRecording.stop(self) end
    self:writeLogs()
    self:notifySummary()
    if leaver then finalSources[#finalSources + 1] = leaver end
    for _, source in ipairs(finalSources) do
        TriggerClientEvent("tgiann-phone:callState", source, self:toView(source))
    end
    TriggerEvent("tgiann-phone:hook:callEnded", self.id, leaver)
    Calls.byId[self.id] = nil
    Editable.onCallEnded(self)
end

---Seconds a participant actually talked.
---@param p PhoneCallParticipant
---@return number?
local function talkSeconds(p)
    if not p.joinedAt then return nil end
    return math.max(0, math.floor(((p.endedAt or now()) - p.joinedAt) / 1000))
end

---One log row per real phone number in the call.
function PhoneCall:writeLogs()
    ---@type any[][]
    local rows = {}
    local ownerP = self.participants[self.owner]
    local ownerTalked = talkSeconds(ownerP)
    local ownerAnswered = false
    for _, number in ipairs(self.order) do
        if number ~= self.owner and self.participants[number].joinedAt then ownerAnswered = true end
    end
    for _, number in ipairs(self.order) do
        local p = self.participants[number]
        local realNumber = p.answeredBy or number
        local isLine = p.line ~= nil
        if not (isLine and not p.answeredBy) then
            local direction, duration
            if number == self.owner then
                direction = "outgoing"
                duration = ownerAnswered and ownerTalked or nil
            elseif p.state == "left" or p.joinedAt then
                direction = "incoming"
                duration = talkSeconds(p)
            elseif p.state == "blocked" then
                direction = "blocked"
            else
                direction = "missed"
                duration = math.floor(((p.endedAt or now()) - p.ringStartedAt) / 1000)
            end
            local other = otherOf(self, number)
            -- A hidden caller is logged as the line on the member's phone
            if isLine then other = select(2, self:lineShows(number, other)) end
            rows[#rows + 1] = { realNumber, other, direction, self.startedAt, p.joinedAt, self.endedAt, duration, self.id, self.recording and self.recording.url or nil }
        end
    end
    for _, row in ipairs(rows) do
        MySQL.insert(
            "INSERT INTO tgiann_phone_calls (number, other_number, direction, started_at, answered_at, ended_at, duration, call_id, recording_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            row
        )
    end
end

---"Call with X, 3:24" notification for everyone who talked.
function PhoneCall:notifySummary()
    if not config.calls.summaryNotification or not self.answeredAt then return end
    for _, number in ipairs(self.order) do
        local p = self.participants[number]
        local seconds = talkSeconds(p)
        if p.joinedAt and seconds and seconds > 0 then
            local other = otherOf(self, number)
            local title = FormatPhoneNumber(other)
            if p.line then title, other = self:lineShows(number, other) end
            AddPhoneNotificationToNumber(p.answeredBy or number, {
                app = "phone",
                category = "call_summary",
                title = title,
                message = t("CALL_SUMMARY_NOTIF", ("%d:%02d"):format(seconds // 60, seconds % 60)),
                clickData = { app = "phone", kind = "callSummary", number = other },
            })
        end
    end
end

---Where a dialed number leads: the ringing phones, or why it can not be reached.
---Returns `errorKey`, `sources`, `line`.
---@param fromNumber string
---@param target string
---@return string?, number[]?, PhoneFixedLine?
function Calls.resolveTarget(fromNumber, target)
    if target == fromNumber then return "UI_CALL_ERR_SELF" end
    if Calls.byNumber[target] then return "UI_CALL_ERR_BUSY" end
    local line = Calls.fixedLine(target)
    if line then
        if not line.calls then return "UI_CALL_ERR_UNAVAILABLE" end
        local sources = Calls.fixedLineSources(line, fromNumber)
        if #sources == 0 then return "UI_CALL_ERR_UNAVAILABLE" end
        return nil, sources, line
    end
    if Calls.isBlocked(target, fromNumber) then
        -- The blocked side only ever sees a log entry; the caller hears "unavailable"
        return "UI_CALL_ERR_UNAVAILABLE"
    end
    local sources = Calls.sourcesOf(target)
    if #sources == 0 then return "UI_CALL_ERR_UNAVAILABLE" end
    for _, source in ipairs(sources) do
        local session = Sessions.get(source)
        if session and session.account and session.account.settings.flightMode then
            return "UI_CALL_ERR_UNAVAILABLE"
        end
        if BatteryStore and BatteryStore.isDead(source) then return "UI_CALL_ERR_UNAVAILABLE" end
        if SignalStore and SignalStore.noService(source) then return "UI_CALL_ERR_UNAVAILABLE" end
    end
    return nil, sources, nil
end

---Starts a call from a phone.
---`video`: placed as a video call.
---Returns `errorKey`, `call`.
---@param source number
---@param target string
---@param video? boolean
---@return string?, PhoneCall?
function Calls.start(source, target, video)
    local session = Sessions.getReady(source)
    if not session then return "UI_CALL_ERR_NO_PHONE" end
    local number = session:getNumber()
    if not number then return "UI_CALL_ERR_NO_SIM" end
    if session.account.settings.flightMode then return "UI_CALL_ERR_FLIGHT" end
    if BatteryStore and BatteryStore.isDead(source) then return "UI_CALL_ERR_NO_PHONE" end
    if SignalStore and SignalStore.noService(source) then return "UI_CALL_ERR_NO_SIGNAL" end
    if Calls.byNumber[number] then return "UI_CALL_ERR_IN_CALL" end
    target = target:gsub("%D", "")
    if not NumberUtility.isNumber(target) then return "UI_CALL_ERR_INVALID" end

    local err, sources, line = Calls.resolveTarget(number, target)
    if err == "UI_CALL_ERR_UNAVAILABLE" and not Calls.isBlocked(target, number) and Calls.fixedLine(target) == nil and Calls.numberExists(target) then
        -- Phone off (or in flight mode): straight to the answering machine, the callee sees a missed call
        local call = PhoneCall:new(number, source)
        call:addParticipant(target, {}, "missed")
        call.participants[target].endedAt = now()
        Calls.byNumber[target] = nil
        call:notifyMissed(call.participants[target])
        if Voicemail.canStartOffline(call) then
            Voicemail.start(call, target)
            Editable.onCallStarted(call)
            TriggerEvent("tgiann-phone:hook:callStarted", call.id)
            return nil, call
        end
        call:finish("noAnswer", source)
        return "UI_CALL_ERR_UNAVAILABLE"
    end
    if err then
        if err == "UI_CALL_ERR_UNAVAILABLE" and Calls.isBlocked(target, number) then
            -- Blocked: the callee's log shows it, nothing rings
            MySQL.insert(
                "INSERT INTO tgiann_phone_calls (number, other_number, direction, started_at, answered_at, ended_at, duration, call_id, recording_url) VALUES (?, ?, 'blocked', ?, NULL, ?, NULL, 0, NULL)",
                { target, number, now(), now() }
            )
        end
        return err
    end

    if not sources then return "UI_CALL_ERR_UNAVAILABLE" end
    local call = PhoneCall:new(number, source)
    call.video = video == true and config.videoCalls.active
    call:ring(target, sources, line)
    call:push()
    Editable.onCallStarted(call)
    TriggerEvent("tgiann-phone:hook:callStarted", call.id)
    return nil, call
end

---Starts a script call from a player under any caller number (skips the caller's own phone checks).
---`target`: digits.
---Returns `errorKey`, `call`.
---@param source number
---@param callerNumber string
---@param target string
---@param hideNumber? boolean
---@return string?, PhoneCall?
function Calls.startAs(source, callerNumber, target, hideNumber)
    if Calls.byNumber[callerNumber] then return "UI_CALL_ERR_BUSY" end
    local err, sources, line = Calls.resolveTarget(callerNumber, target)
    if err then return err end
    if not sources then return "UI_CALL_ERR_UNAVAILABLE" end
    local call = PhoneCall:new(callerNumber, source)
    call.hideNumber = hideNumber == true
    call:ring(target, sources, line)
    call:push()
    Editable.onCallStarted(call)
    TriggerEvent("tgiann-phone:hook:callStarted", call.id)
    return nil, call
end
