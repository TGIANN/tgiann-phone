---@param name string
---@return PhoneFixedLine?
local function fixedLineOf(name)
    name = name:lower()
    for _, line in ipairs(config.calls.fixedLines) do
        if line.label:lower() == name then return line end
        for _, job in ipairs(line.jobs or {}) do
            if job:lower() == name then return line end
        end
    end
    return nil
end

---@param call PhoneCall
---@return string?
local function calleeNumberOf(call)
    for _, number in ipairs(call.order) do
        if number ~= call.owner then return number end
    end
    return nil
end

---@param call PhoneCall
---@return PhoneCallInfo
local function toCallInfo(call)
    local caller = call.participants[call.owner]
    local calleeNumber = calleeNumberOf(call)
    local callee = calleeNumber and call.participants[calleeNumber] or nil
    local participants = {}
    for _, number in ipairs(call.order) do
        local p = call.participants[number]
        participants[#participants + 1] = {
            number = number,
            source = p.source,
            state = p.state,
            muted = p.muted == true,
            speaker = p.speaker == true,
        }
    end
    return {
        id = call.id,
        status = call.status,
        video = call.video == true,
        hideNumber = call.hideNumber == true,
        startedAt = call.startedAt,
        answeredAt = call.answeredAt,
        line = call.fixedLine and { label = call.fixedLine.label, jobs = call.fixedLine.jobs or {} } or nil,
        caller = { number = call.owner, source = caller and caller.source or nil },
        callee = {
            number = callee and (callee.answeredBy or calleeNumber) or nil,
            source = callee and (callee.source or callee.sources[1]) or nil,
        },
        participants = participants,
    }
end

---Starts a call from a player to a number or a fixed line, optionally under another caller number.
---Returns `ok`, `callIdOrError`.
---@param playerId number|string
---@param target string|number
---@param options? PhoneStartCallOptions
---@return boolean, number|string
local function startCall(playerId, target, options)
    options = type(options) == "table" and options or {}
    local source = tonumber(playerId)
    if not source or not PhoneExports.isOnline(source) then return false, "UI_CALL_ERR_NO_PHONE" end
    if Calls.bySource(source) then return false, "UI_CALL_ERR_IN_CALL" end

    local number = PhoneExports.digits(target)
    if type(options.line) == "string" then
        local line = fixedLineOf(options.line)
        number = line and line.number or nil
    end
    if not number then return false, "UI_CALL_ERR_INVALID" end

    local ownNumber = PhoneExports.numberOfSource(source)
    if options.requirePhone ~= false and not ownNumber then return false, "UI_CALL_ERR_NO_PHONE" end
    local callerNumber = options.callerNumber ~= nil and tostring(options.callerNumber) or ownNumber
    if not callerNumber then return false, "UI_CALL_ERR_NO_SIM" end

    local err, call
    if callerNumber == ownNumber and not options.hideNumber then
        err, call = Calls.start(source, number, options.video == true)
    else
        err, call = Calls.startAs(source, callerNumber, number, options.hideNumber == true)
    end
    if not call then return false, err or "UI_CALL_ERR_UNAVAILABLE" end
    return true, call.id
end
CallExports = {}

CallExports.startCall = startCall
Export("StartCall", startCall)

---Live call by id.
---@param callId number|string
---@return PhoneCallInfo?
local function getCall(callId)
    local call = Calls.byId[tonumber(callId) or 0]
    return call and toCallInfo(call) or nil
end
CallExports.getCall = getCall
Export("GetCall", getCall)

---Whether the player is in a call (ringing included).
---Returns `inCall`, `callId`.
---@param source number
---@return boolean, number?
local function isInCall(source)
    local call = Calls.bySource(tonumber(source) or 0)
    if not call then return false end
    return true, call.id
end
CallExports.isInCall = isInCall
Export("IsInCall", isInCall)

---Ends the player's call like the red button: declines, cancels or hangs up.
---Returns `ok`.
---@param playerId number|string
---@return boolean
local function endCall(playerId)
    local source = tonumber(playerId)
    local call = source and Calls.bySource(source)
    if not call then return false end
    local participant = call:participantOf(source)
    if not participant then return false end
    if call.status == "voicemail" then
        Voicemail.finish(call)
    elseif participant.state == "ringing" then
        call:decline(source)
    elseif call.status == "ringing" and participant.number == call.owner then
        call:finish("cancelled", source)
    else
        call:hangup(source)
    end
    return true
end
CallExports.endCall = endCall
Export("EndCall", endCall)
