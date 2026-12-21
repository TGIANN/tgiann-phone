---NUI callbacks of the call system + recents/blocked lists.

local RECENTS_PAGE = 30

---Returns `session`, `number`.
---@param source number
---@return PhoneSession?, string?
local function getCallSession(source)
    local session = Sessions.getReady(source)
    if not session then return nil end
    local number = session:getNumber()
    if not number then return nil end
    return session, number
end

lib.callback.register("tgiann-phone:callStart",
    ---@param data any
    ---@return PhoneOkResult
    function(source, data)
        if type(data) ~= "table" or type(data.number) ~= "string" then return { ok = false, error = "UI_CALL_ERR_INVALID" } end
        local err = Calls.start(source, data.number, data.video == true)
        if err then return { ok = false, error = err } end
        return { ok = true }
    end)

lib.callback.register("tgiann-phone:callAccept", function(source)
    if config.dead.blockAnswer and tgiLib.IsTargetDead(source) then return false end
    local call = Calls.bySource(source)
    return call ~= nil and call:accept(source)
end)

lib.callback.register("tgiann-phone:callDecline", function(source)
    local call = Calls.bySource(source)
    if not call then return false end
    local p = call:participantOf(source)
    if p and p.state == "ringing" then
        call:decline(source)
    end
    return true
end)

CallActions = {}

---The player's phone leaves its call: hang-up button, or the server finding it without signal (server/signal.lua)
---`joinedOnly`: leave a phone that is still ringing alone.
---Returns `left`.
---@param source number
---@param joinedOnly? boolean
---@return boolean
function CallActions.leave(source, joinedOnly)
    local call = Calls.bySource(source)
    if not call then return false end
    local p = call:participantOf(source)
    if not p or (joinedOnly and p.state ~= "joined") then return false end
    if call.status == "voicemail" then
        Voicemail.finish(call)
        return true
    end
    if p.state == "ringing" then
        call:decline(source)
        return true
    end
    -- The caller cancelling before anyone answered ends the whole call
    if call.status == "ringing" and p.number == call.owner then
        call:finish("cancelled", source)
    else
        call:hangup(source)
    end
    return true
end

lib.callback.register("tgiann-phone:callHangup", function(source)
    return CallActions.leave(source)
end)

lib.callback.register("tgiann-phone:callInvite",
    ---@param data any
    function(source, data)
        local call = Calls.bySource(source)
        if not call or type(data) ~= "table" or type(data.number) ~= "string" then return { ok = false, error = "UI_CALL_ERR_INVALID" } end
        local number = (data.number --[[@as string]]):gsub("%D", "")
        if not NumberUtility.isNumber(number) then return { ok = false, error = "UI_CALL_ERR_INVALID" } end
        local err = call:invite(source, number)
        if err then return { ok = false, error = err } end
        return { ok = true }
    end)

lib.callback.register("tgiann-phone:callHold",
    ---@param data any
    function(source, data)
        local call = Calls.bySource(source)
        if not call or type(data) ~= "table" then return false end
        call:setHold(source, data.on == true)
        return true
    end)

lib.callback.register("tgiann-phone:callMute",
    ---@param data any
    function(source, data)
        local call = Calls.bySource(source)
        if not call or type(data) ~= "table" then return false end
        call:setMuted(source, data.on == true)
        return true
    end)

lib.callback.register("tgiann-phone:callSpeaker",
    ---@param data any
    function(source, data)
        local call = Calls.bySource(source)
        if not call or type(data) ~= "table" then return false end
        call:setSpeaker(source, data.on == true)
        return true
    end)

---The phone re-opened (or loaded) while a call is live: hand the state back.
lib.callback.register("tgiann-phone:callCurrent", function(source)
    local call = Calls.bySource(source)
    return call and call:toView(source) or false
end)

---@param row table
---@return PhoneCallLog
local function toLog(row)
    return {
        id = row.id,
        number = row.other_number,
        direction = row.direction,
        time = row.started_at,
        duration = row.duration,
        recordingUrl = row.recording_url,
    }
end

lib.callback.register("tgiann-phone:callsRecent",
    ---@param data any
    function(source, data)
        local _, number = getCallSession(source)
        if not number then return { ok = false } end
        local offset = type(data) == "table" and tonumber(data.offset) or 0
        local rows = MySQL.query.await(
            "SELECT id, other_number, direction, started_at, duration, recording_url FROM tgiann_phone_calls WHERE number = ? ORDER BY id DESC LIMIT ? OFFSET ?",
            { number, RECENTS_PAGE + 1, offset }
        ) or {}
        local hasMore = #rows > RECENTS_PAGE
        if hasMore then rows[#rows] = nil end
        ---@type table<integer, PhoneCallLog>
        local calls = {}
        for i, row in ipairs(rows) do calls[i] = toLog(row) end
        local result = { ok = true, calls = calls, hasMore = hasMore, blocked = nil --[=[@as string[]?]=] }
        if offset == 0 then
            local blocked = MySQL.query.await("SELECT blocked FROM tgiann_phone_blocked WHERE number = ?", { number }) or {}
            result.blocked = {}
            for i, row in ipairs(blocked) do result.blocked[i] = row.blocked end
        end
        return result
    end)

lib.callback.register("tgiann-phone:callBlock",
    ---@param data any
    function(source, data)
        local _, number = getCallSession(source)
        if not number or type(data) ~= "table" or type(data.number) ~= "string" then return false end
        local target = (data.number --[[@as string]]):gsub("%D", "")
        if not NumberUtility.isNumber(target) or target == number then return false end
        if data.blocked then
            MySQL.insert.await("INSERT IGNORE INTO tgiann_phone_blocked (number, blocked, created_at) VALUES (?, ?, ?)", { number, target, os.time() * 1000 })
        else
            MySQL.update.await("DELETE FROM tgiann_phone_blocked WHERE number = ? AND blocked = ?", { number, target })
        end
        return true
    end)

---Voice activity of a participant, relayed to the others (speaker highlight in video calls).
RegisterNetEvent("tgiann-phone:callTalking",
    ---@param talking any
    function(talking)
        local src = source
        local call = Calls.bySource(src)
        if not call or call.status ~= "active" then return end
        local me = call:participantOf(src)
        if not me or me.state ~= "joined" then return end
        for _, p in pairs(call.participants) do
            if p.state == "joined" and p.source and p.source ~= src then
                local number = p.line and call:lineAlias(me.number) or me.number
                TriggerClientEvent("tgiann-phone:callTalking", p.source, { number = number, talking = talking == true })
            end
        end
    end)

---Player left the server mid-call: they hang up.
AddEventHandler("playerDropped", function()
    local call = Calls.bySource(source)
    if not call then return end
    local p = call:participantOf(source)
    if not p then return end
    if call.status == "voicemail" then
        Voicemail.finish(call)
    elseif call.status == "ringing" and p.number == call.owner then
        call:finish("cancelled")
    elseif p.state == "ringing" then
        call:decline(source)
    else
        call:hangup(source)
    end
end)

lib.addCommand("phonefillcalls", {
    help = "Fills your phone with test call logs",
    restricted = "group.admin",
    params = {
        { name = "count", type = "number", help = "Row count (default 40)", optional = true },
    },
},
    ---@param args { count?: number }
    function(source, args)
        local _, number = getCallSession(source)
        if not number then
            tgiLib.notif(source, "Open your phone first (SIM required)", "error")
            return
        end
        local directions = { "incoming", "outgoing", "missed", "outgoing" }
        local count = args.count or 40
        for i = 1, count do
            local direction = directions[(i % 4) + 1]
            local started = os.time() * 1000 - i * 3600 * 1000
            MySQL.insert.await(
                "INSERT INTO tgiann_phone_calls (number, other_number, direction, started_at, answered_at, ended_at, duration, call_id, recording_url) VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL)",
                { number, ("555%07d"):format(1000000 + (i % 6)), direction, started, direction ~= "missed" and started + 5000 or nil, started + 65000, direction == "missed" and 12 or 30 + i }
            )
        end
        tgiLib.notif(source, ("Created %d call logs"):format(count), "success")
    end)
