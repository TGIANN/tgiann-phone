-- lb-phone custom numbers: a script answers calls to a number on this client (taxi lines, hotlines...).
-- The call runs on this phone only with the normal call screen; the script accepts, renames or ends it,
-- the server's ForwardCall turns it into a real call (compat/lb-phone/server_calls.lua).

local export = LbPhoneClient.export
local LOCAL_ID_BASE = -100000

---@type table<string, { resource: string, data: table }>
local numbers = {}
---@type table<number, { resource: string, validator: function, data: table }>
local dynamic = {}
local dynamicSeq = 0
local callSeq = 0

---@type LbCompatLocalCall?
local active = nil

---@return number
local function now()
    return GetCloudTimeAsInt() * 1000
end

---@param call LbCompatLocalCall
local function push(call)
    TriggerEvent("tgiann-phone:callState", call.view)
end

---@param call LbCompatLocalCall
---@param name string
---@param ... any
local function handler(call, name, ...)
    ---@type any
    local fn = call.data[name]
    if fn then fn(...) end
end

---@param call LbCompatLocalCall
---@param reason PhoneCallEndReason
---@param runOnEnd boolean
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

---@param number string
---@return { resource: string, data: table }?
local function entryOf(number)
    local entry = numbers[number]
    if entry then return entry end
    for _, item in pairs(dynamic) do
        if item.validator(number) == true then return item end
    end
    return nil
end

---A dialed number: a custom number starts its call on this client.
---`data`: { number, video? }.
---Returns `handled`.
---@param data table
---@return boolean
function StartLocalCall(data)
    local number = LbPhoneCompat.digits(data.number) or (type(data.number) == "string" and data.number) or nil
    local entry = number and entryOf(number)
    if not number or not entry then return false end
    if active or Phone.callOngoing then return true end

    callSeq += 1
    local me = Phone.phoneNumber or ""
    ---@type LbCompatLocalCall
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
        ---@param name any
        setName = function(name)
            if active ~= call or type(name) ~= "string" then return end
            call.view.fixedLine = name
            push(call)
        end,
        ---@return boolean
        hasEnded = function()
            return active ~= call
        end,
    }
    CreateThread(function()
        handler(call, "onCall", incoming)
    end)
    return true
end

---The call screen of a local call: hang up, mute, speaker and the keypad.
---@param action string
---@param data any
---@return any
function LocalCallAction(action, data)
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
end

-- ForwardCall: the server starts the real call, the local one steps aside without onEnd
RegisterNetEvent("tgiann-phone:lbCustomForward", function()
    active = nil
end)

export("CreateCustomNumber",
    ---@param number any
    ---@param data any
    ---@return boolean, string?
    function(number, data)
        local key = LbPhoneCompat.digits(number) or (type(number) == "string" and number) or nil
        if not key or type(data) ~= "table" or not data.onCall then return false, "invalid_data" end
        if numbers[key] then return false, "number_taken" end
        numbers[key] = { resource = GetInvokingResource() or cache.resource, data = data }
        return true
    end)

export("RemoveCustomNumber",
    ---@param number any
    ---@return boolean, string?
    function(number)
        local key = LbPhoneCompat.digits(number) or (type(number) == "string" and number) or nil
        local entry = key and numbers[key]
        if not entry then return false, "not_found" end
        if entry.resource ~= (GetInvokingResource() or cache.resource) then return false, "not_owner" end
        numbers[key] = nil
        return true
    end)

export("CreateDynamicCustomNumber",
    ---@param validator any
    ---@param data any
    ---@return integer?
    function(validator, data)
        if not validator or type(data) ~= "table" or not data.onCall then return nil end
        dynamicSeq += 1
        dynamic[dynamicSeq] = { resource = GetInvokingResource() or cache.resource, validator = validator, data = data }
        return dynamicSeq
    end)

export("RemoveDynamicCustomNumber",
    ---@param id any
    ---@return boolean, string?
    function(id)
        local entry = dynamic[tonumber(id) or -1]
        if not entry then return false, "not_found" end
        if entry.resource ~= (GetInvokingResource() or cache.resource) then return false, "not_owner" end
        dynamic[tonumber(id)] = nil
        return true
    end)

export("EndCustomCall",
    ---@return boolean
    function()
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
