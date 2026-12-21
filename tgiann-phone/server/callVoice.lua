---Who hears whom in a call. Every state change rebuilds the send/hear sets of
---each phone and pushes them (client/voice.lua applies them on the Mumble
---natives). Speaker mode turns the players standing next to that phone into
---extra ears of its seat (they hear the remote side) and, with
---speakerBidirectional, extra voices of it (the remote side hears them).
---Every bystander belongs to at most one speaker phone: the nearest one.

CallVoice = {}

local TICK_MS = 500

---Sources that got a voice payload from a call and must be cleared when they drop out.
---call id → source set.
---@type table<number, table<number, boolean>>
local touched = {}

---Which call sent the payload a source is currently using.
---source → call id.
---@type table<number, number>
local payloadOwner = {}

---Speaker-mode bystanders per call.
---call id → { [bystander source] = speaker phone source }.
---@type table<number, table<number, number>>
local listeners = {}

---@param source number
local function clear(source)
    TriggerClientEvent("tgiann-phone:voiceSync", source, {})
end

---Joined, not held participants with a phone.
---@param call PhoneCall
---@return PhoneCallParticipant[]
local function liveParticipants(call)
    ---@type PhoneCallParticipant[]
    local list = {}
    for _, number in ipairs(call.order) do
        local p = call.participants[number]
        if p.state == "joined" and p.source and not p.hold then list[#list + 1] = p end
    end
    return list
end

---Sources taking part in any call (joined or still ringing): they never become bystanders.
---@return table<number, boolean>
local function callSources()
    ---@type table<number, boolean>
    local set = {}
    for _, call in pairs(Calls.byId) do
        for _, p in pairs(call.participants) do
            if p.state == "joined" and p.source then
                set[p.source] = true
            elseif p.state == "ringing" then
                for _, s in ipairs(p.sources) do set[s] = true end
            end
        end
    end
    return set
end

---Live speaker phones of active calls.
---@return { callId: number, source: number, coords: vector3, bucket: number }[]
local function speakerPhones()
    local list = {}
    for id, call in pairs(Calls.byId) do
        if call.status == "active" then
            for _, p in ipairs(liveParticipants(call)) do
                if p.speaker then
                    local ped = GetPlayerPed(p.source)
                    if ped and ped ~= 0 then
                        list[#list + 1] = { callId = id, source = p.source, coords = GetEntityCoords(ped), bucket = GetPlayerRoutingBucket(p.source) }
                    end
                end
            end
        end
    end
    return list
end

---@param a table<number, number>?
---@param b table<number, number>?
---@return boolean
local function sameListeners(a, b)
    a, b = a or {}, b or {}
    for k, v in pairs(a) do
        if b[k] ~= v then return false end
    end
    for k in pairs(b) do
        if a[k] == nil then return false end
    end
    return true
end

---Recomputes the bystanders of every speaker phone.
---Returns `ids` (of the calls whose bystanders changed).
---@param phones { callId: number, source: number, coords: vector3, bucket: number }[]
---@return table<number, boolean>
local function assign(phones)
    ---@type table<number, table<number, number>>
    local fresh = {}
    if #phones > 0 then
        local busy = callSources()
        local radius = config.calls.voice.speakerRadius
        for _, raw in ipairs(GetPlayers()) do
            local source = tonumber(raw)
            if source and not busy[source] then
                local ped = GetPlayerPed(source)
                if ped and ped ~= 0 then
                    local coords = GetEntityCoords(ped)
                    local bucket = GetPlayerRoutingBucket(source)
                    local best, bestDist = nil, radius
                    for _, phone in ipairs(phones) do
                        local dist = #(coords - phone.coords)
                        if phone.bucket == bucket and dist <= bestDist then
                            best, bestDist = phone, dist
                        end
                    end
                    if best then
                        fresh[best.callId] = fresh[best.callId] or {}
                        fresh[best.callId][source] = best.source
                    end
                end
            end
        end
    end
    ---@type table<number, boolean>
    local changed = {}
    for id in pairs(listeners) do
        if not sameListeners(listeners[id], fresh[id]) then changed[id] = true end
    end
    for id in pairs(fresh) do
        if not sameListeners(listeners[id], fresh[id]) then changed[id] = true end
    end
    listeners = fresh
    return changed
end

---Ears and voices of every live seat. Ears hear the other seats, voices reach the other seats' ears.
---@param call PhoneCall
---@return { p: PhoneCallParticipant, ears: number[], voices: number[] }[]
local function seatsOf(call)
    local bidirectional = config.calls.voice.speakerBidirectional ~= false
    local assigned = listeners[call.id] or {}
    local seats = {}
    for _, p in ipairs(liveParticipants(call)) do
        local ears = { p.source }
        if p.speaker then
            for listener, holder in pairs(assigned) do
                if holder == p.source then ears[#ears + 1] = listener end
            end
        end
        local voices = {}
        if not p.muted then voices = bidirectional and ears or { p.source } end
        seats[#seats + 1] = { p = p, ears = ears, voices = voices }
    end
    return seats
end

---Voice payload of every source touched by the call.
---@param call PhoneCall
---@return table<number, { send: number[], hear: table<number, PhoneVoiceHear> }>
function CallVoice.payloads(call)
    local voice = config.calls.voice
    local seats = seatsOf(call)
    ---@type table<number, { send: number[], hear: table<number, PhoneVoiceHear> }>
    local payloads = {}
    for _, seat in ipairs(seats) do
        for _, ear in ipairs(seat.ears) do payloads[ear] = { send = {}, hear = {} } end
    end
    for _, from in ipairs(seats) do
        for _, to in ipairs(seats) do
            if from ~= to then
                for _, speaker in ipairs(from.voices) do
                    local send = payloads[speaker].send
                    for _, ear in ipairs(to.ears) do
                        send[#send + 1] = ear
                        if ear == to.p.source then
                            payloads[ear].hear[speaker] = { volume = voice.callVolume, submix = "call" }
                        else
                            payloads[ear].hear[speaker] = { volume = voice.speakerVolume, submix = "speaker", holder = to.p.source }
                        end
                    end
                end
            end
        end
    end
    return payloads
end

---Pushes the voice sets of one call and silences whoever it no longer reaches.
---@param call PhoneCall
local function build(call)
    ---@type table<number, boolean>
    local reached = {}
    for source, payload in pairs(CallVoice.payloads(call)) do
        TriggerClientEvent("tgiann-phone:voiceSync", source, payload)
        reached[source] = true
        payloadOwner[source] = call.id
    end
    for source in pairs(touched[call.id] or {}) do
        if not reached[source] and payloadOwner[source] == call.id then
            clear(source)
            payloadOwner[source] = nil
        end
    end
    touched[call.id] = reached
end

---@param changed table<number, boolean>
local function buildChanged(changed)
    for id in pairs(changed) do
        local call = Calls.byId[id]
        if call and call.status ~= "ended" then build(call) end
    end
end

---Rebuilds and pushes the voice sets of everyone in (and around) the call.
---@param call PhoneCall
function CallVoice.sync(call)
    local changed = assign(speakerPhones())
    changed[call.id] = true
    buildChanged(changed)
end

---A phone left the call (hang up, drop): its audio goes back to proximity.
---@param call PhoneCall
---@param source number
function CallVoice.release(call, source)
    clear(source)
    if payloadOwner[source] == call.id then payloadOwner[source] = nil end
    if touched[call.id] then touched[call.id][source] = nil end
end

---The call is over: everyone it reached goes back to proximity.
---@param call PhoneCall
function CallVoice.releaseAll(call)
    for source in pairs(touched[call.id] or {}) do
        if payloadOwner[source] == call.id then
            clear(source)
            payloadOwner[source] = nil
        end
    end
    touched[call.id] = nil
    listeners[call.id] = nil
end

---Bystanders walk in and out of speaker range: only calls whose bystanders changed get rebuilt.
CreateThread(function()
    while true do
        Wait(TICK_MS)
        local phones = speakerPhones()
        if #phones > 0 or next(listeners) then
            buildChanged(assign(phones))
        end
    end
end)

AddEventHandler("playerDropped", function()
    payloadOwner[source] = nil
end)
