-- lb-phone compatibility (server): calls. CreateCall / GetCall / EndCall / IsInCall, the call events
-- (lb-phone:newCall, lb-phone:callAnswered, lb-phone:callEnded) and the call state bags
-- (onCallWith, callAnswered, mutedCall, otherMutedCall, speakerphone).

---tgiann-phone call info as lb-phone CallData.
---@param info PhoneCallInfo
---@return LbCallData
local function toCallData(info)
    return {
        callId = info.id,
        started = math.floor(info.startedAt / 1000),
        answered = info.answeredAt ~= nil,
        videoCall = info.video,
        hideCallerId = info.hideNumber,
        company = info.line and info.line.jobs[1] or nil,
        caller = { source = info.caller.source, number = info.caller.number, nearby = {} },
        callee = { source = info.callee.source, number = info.callee.number, nearby = {} },
    }
end

LbServer.export("CreateCall",
    ---@param caller any
    ---@param callee any
    ---@param options any
    ---@return number|string|nil
    function(caller, callee, options)
        if type(caller) ~= "table" then return nil end
        options = type(options) == "table" and options or {}
        local ok, callId = CallExports.startCall(caller.source, callee, {
            callerNumber = caller.phoneNumber,
            hideNumber = options.hideNumber == true,
            requirePhone = options.requirePhone,
            line = type(options.company) == "string" and options.company or nil,
        })
        return ok and callId or nil
    end)

LbServer.export("GetCall",
    ---@param callId any
    ---@return LbCallData?
    function(callId)
        local info = CallExports.getCall(callId)
        return info and toCallData(info) or nil
    end)

LbServer.export("EndCall",
    ---@param source any
    ---@param cb any
    ---@return boolean
    function(source, cb)
        local ok = CallExports.endCall(source) == true
        LbServer.callback(cb, ok)
        return ok
    end)

LbServer.export("IsInCall",
    ---@param source any
    ---@return boolean, number?, LbCallData?
    function(source)
        local inCall, callId = CallExports.isInCall(source)
        if not inCall or not callId then return false end
        local info = CallExports.getCall(callId)
        return true, callId, info and toCallData(info) or nil
    end)

-- Call state bags

---source -> call id its call state bags belong to.
---@type table<number, number>
local bagCall = {}

---@param source number
local function clearCallBags(source)
    bagCall[source] = nil
    if GetPlayerName(source) == nil then return end
    LbServer.setState(source, "onCallWith", false)
    LbServer.setState(source, "callAnswered", false)
    LbServer.setState(source, "mutedCall", false)
    LbServer.setState(source, "otherMutedCall", false)
    LbServer.setState(source, "speakerphone", false)
end

---@param info PhoneCallInfo
local function syncCallBags(info)
    ---@type PhoneCallInfoParticipant[]
    local joined = {}
    for _, p in ipairs(info.participants) do
        if p.state == "joined" and p.source then joined[#joined + 1] = p end
    end
    local seen = {}
    for _, p in ipairs(joined) do
        local other, otherMuted = false, false
        for _, q in ipairs(joined) do
            if q ~= p then
                if not other then other = q.source end
                if q.muted then otherMuted = true end
            end
        end
        seen[p.source] = true
        bagCall[p.source] = info.id
        LbServer.setState(p.source, "onCallWith", other)
        LbServer.setState(p.source, "callAnswered", info.status == "active")
        LbServer.setState(p.source, "mutedCall", p.muted)
        LbServer.setState(p.source, "otherMutedCall", otherMuted)
        LbServer.setState(p.source, "speakerphone", p.speaker)
    end
    for source, callId in pairs(bagCall) do
        if callId == info.id and not seen[source] then clearCallBags(source) end
    end
end

AddEventHandler("tgiann-phone:hook:callUpdated", function(callId)
    local info = CallExports.getCall(callId)
    if info and info.status ~= "ended" then syncCallBags(info) end
end)

AddEventHandler("tgiann-phone:hook:callStarted", function(callId)
    local info = CallExports.getCall(callId)
    if info then LbServer.event("newCall", nil, toCallData(info)) end
end)

AddEventHandler("tgiann-phone:hook:callAnswered", function(callId, _)
    local info = CallExports.getCall(callId)
    if info then LbServer.event("callAnswered", nil, toCallData(info)) end
end)

AddEventHandler("tgiann-phone:hook:callEnded", function(callId, leaver)
    local info = CallExports.getCall(callId)
    for source, id in pairs(bagCall) do
        if id == callId then clearCallBags(source) end
    end
    if info then LbServer.event("callEnded", nil, toCallData(info), leaver) end
end)

-- Custom numbers (client_numbers.lua): the call runs on the caller's client, the server only knows it is going on
-- so ForwardCall can turn it into a real call before it is answered

---@type table<number, { number: string, answered: boolean }>
local customCalls = {}

RegisterNetEvent("tgiann-phone:lbCustomCall",
    ---@param number any
    function(number)
        customCalls[source] = type(number) == "string" and { number = number, answered = false } or nil
    end)

RegisterNetEvent("tgiann-phone:lbCustomAnswered", function()
    local call = customCalls[source]
    if call then call.answered = true end
end)

-- tgiann-phone call errors as lb-phone ForwardCall reasons
local FORWARD_ERRORS = {
    UI_CALL_ERR_BUSY = "target_busy",
    UI_CALL_ERR_IN_CALL = "target_busy",
    UI_CALL_ERR_SELF = "caller_is_target",
}

LbServer.export("ForwardCall",
    ---@param source any
    ---@param options any
    ---@return number|string|nil, string?
    function(source, options)
        source = tonumber(source)
        local call = source and customCalls[source]
        if not source or not call then return nil, "caller_not_in_custom_call" end
        if call.answered then return nil, "call_answered" end
        options = type(options) == "table" and options or {}
        local hasNumber, hasCompany = options.number ~= nil, options.company ~= nil
        if hasNumber == hasCompany then return nil, "invalid_destination" end

        local target, line
        if hasCompany then
            line = LbPhoneCompat.fixedLine(options.company)
            if not line then return nil, "invalid_company" end
            target = line.number
        else
            target = LbPhoneCompat.digits(options.number)
            if not target then return nil, "invalid_destination" end
        end
        if target == LbServer.numberOfSource(source) then return nil, "caller_is_target" end

        customCalls[source] = nil
        TriggerClientEvent("tgiann-phone:lbCustomForward", source)
        local ok, result = CallExports.startCall(source, target, { hideNumber = options.hideNumber == true, line = line and line.label or nil })
        if not ok then return nil, FORWARD_ERRORS[result] or "target_unavailable" end
        return result
    end)

AddEventHandler("playerDropped", function()
    bagCall[source] = nil
    customCalls[source] = nil
end)
