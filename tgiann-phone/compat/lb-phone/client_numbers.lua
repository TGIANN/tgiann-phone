local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/compat/lb-phone/client_numbers'] = __tlua_m; -- lb-phone custom numbers: a script answers calls to a number on this client (taxi lines, hotlines...).
-- The call runs on this phone only with the normal call screen; the script accepts, renames or ends it,
-- the server's ForwardCall turns it into a real call (compat/lb-phone/server_calls.lua).
local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local LbPhoneCompat = __tlua['tgiann-phone/compat/lb-phone/shared'].LbPhoneCompat;

local LbPhoneClient = __tlua['tgiann-phone/compat/lb-phone/client'].LbPhoneClient;

local export = LbPhoneClient.export
local LOCAL_ID_BASE = -100000

local numbers = {}
local dynamic = {}
local dynamicSeq = 0
local callSeq = 0

local active = nil

local function now()
    return GetCloudTimeAsInt() * 1000
end

local function push(call)
    TriggerEvent("tgiann-phone:callState", call.view)
end

local function handler(call, name, ...)
    local fn = call.data[name]
    if fn then fn(...) end
end

local function finish(call, reason, runOnEnd)
    if active ~= call then return end
    active = nil
    call.view.status = "ended"
    call.view.endedAt = now()
    call.view.endReason = reason
    push(call)
    TriggerServerEvent("tgiann-phone:lbCustomCall", false)
    if runOnEnd then handler(call, "onEnd") end
end

local function entryOf(number)
    local entry = numbers[number]
    if entry then return entry end
    for _, item in pairs(dynamic) do
        if item.validator(number) == true then return item end
    end
    return nil
end

---A dialed number: a custom number starts its call on this client.
---@param data table { number, video? }
---@return boolean handled
local function StartLocalCall(data)
    local number = LbPhoneCompat.digits(data.number) or (type(data.number) == "string" and data.number) or nil
    local entry = number and entryOf(number)
    if not number or not entry then return false end
    if active or Phone.callOngoing then return true end

    callSeq += 1
    local me = Phone.phoneNumber or ""
    local call = {
        id = LOCAL_ID_BASE - callSeq,
        number = number,
        resource = entry.resource,
        data = entry.data,
        answered = false,
        view = {
            id = LOCAL_ID_BASE - callSeq,
            status = "ringing",
            owner = me,
            me = me,
            direction = "outgoing",
            video = false,
            startedAt = now(),
            localCall = true,
            participants = {
                { number = me, state = "joined", muted = false, hold = false, speaker = false, video = false },
                { number = number, state = "ringing", muted = false, hold = false, speaker = false, video = false },
            },
        },
    }
    active = call
    push(call)
    TriggerServerEvent("tgiann-phone:lbCustomCall", number)

    local incoming = {
        id = tostring(call.id),
        number = number,
        accept = function()
            if active ~= call or call.answered then return end
            call.answered = true
            call.view.status = "active"
            call.view.answeredAt = now()
            call.view.participants[2].state = "joined"
            push(call)
            TriggerServerEvent("tgiann-phone:lbCustomAnswered")
        end,
        deny = function()
            finish(call, "declined", false)
        end,
        setName = function(name)
            if active ~= call or type(name) ~= "string" then return end
            call.view.fixedLine = name
            push(call)
        end,
        hasEnded = function()
            return active ~= call
        end,
    }
    CreateThread(function()
        handler(call, "onCall", incoming)
    end)
    return true
end __tlua_m.StartLocalCall = StartLocalCall;

---The call screen of a local call: hang up, mute, speaker and the keypad.
local function LocalCallAction(action, data)
    local call = active
    if not call then return false end
    if action == "hangup" then
        finish(call, "ended", true)
        return true
    end
    local on = type(data) == "table" and data.on == true
    if action == "mute" then
        call.view.participants[1].muted = on
        push(call)
        handler(call, "onAction", on and "mute" or "unmute")
        return true
    elseif action == "speaker" then
        call.view.participants[1].speaker = on
        push(call)
        handler(call, "onAction", on and "enable_speaker" or "disable_speaker")
        return true
    elseif action == "keypad" then
        local key = type(data) == "table" and data.key
        if type(key) == "string" then handler(call, "onKeypad", key) end
        return true
    end
    return false
end __tlua_m.LocalCallAction = LocalCallAction;

-- ForwardCall: the server starts the real call, the local one steps aside without onEnd
RegisterNetEvent("tgiann-phone:lbCustomForward", function()
    active = nil
end)

export("CreateCustomNumber", function(number, data)
    local key = LbPhoneCompat.digits(number) or (type(number) == "string" and number) or nil
    if not key or type(data) ~= "table" or not data.onCall then return false, "invalid_data" end
    if numbers[key] then return false, "number_taken" end
    numbers[key] = { resource = GetInvokingResource() or cache.resource, data = data }
    return true
end)

export("RemoveCustomNumber", function(number)
    local key = LbPhoneCompat.digits(number) or (type(number) == "string" and number) or nil
    local entry = key and numbers[key]
    if not entry then return false, "not_found" end
    if entry.resource ~= (GetInvokingResource() or cache.resource) then return false, "not_owner" end
    numbers[key] = nil
    return true
end)

export("CreateDynamicCustomNumber", function(validator, data)
    if not validator or type(data) ~= "table" or not data.onCall then return nil end
    dynamicSeq += 1
    dynamic[dynamicSeq] = { resource = GetInvokingResource() or cache.resource, validator = validator, data = data }
    return dynamicSeq
end)

export("RemoveDynamicCustomNumber", function(id)
    local entry = dynamic[tonumber(id) or -1]
    if not entry then return false, "not_found" end
    if entry.resource ~= (GetInvokingResource() or cache.resource) then return false, "not_owner" end
    dynamic[tonumber(id)] = nil
    return true
end)

export("EndCustomCall", function()
    if not active then return false end
    finish(active, "ended", true)
    return true
end)

AddEventHandler("onResourceStop", function(resource)
    for key, entry in pairs(numbers) do
        if entry.resource == resource then numbers[key] = nil end
    end
    for id, entry in pairs(dynamic) do
        if entry.resource == resource then dynamic[id] = nil end
    end
    if active and active.resource == resource then finish(active, "ended", false) end
end)
-- built from client_numbers.tlua by cfx-lua-ls
