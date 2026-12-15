local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/appCall'] = __tlua_m; ---Calls of other resources' phone apps (tgiann-phone-apps WhatsUp...): the TGI Pulse shows them like the phone's own
---calls and putting the phone away keeps them in the peek. The owning resource sets the state with the SetAppCall
---export and does the work when the pulse fires the local event tgiann-phone:appCallAction(app, id, action, on).
local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local appCall = nil

local function SetAppCall(call)
    if type(call) ~= "table" or type(call.app) ~= "string" or call.id == nil then
        local had = appCall ~= nil
        appCall = nil
        Phone.appCallOngoing = false
        UiUtility.sendNuiMessageAsync("appCall", false)
        if had and not Phone.callOngoing then Phone:releasePeek() end
        return
    end
    local status = call.status == "active" and "active" or "ringing"
    local direction = call.direction == "incoming" and "incoming" or "outgoing"
    appCall = {
        app = call.app,
        id = call.id,
        name = type(call.name) == "string" and call.name or "",
        avatarUrl = type(call.avatarUrl) == "string" and call.avatarUrl or nil,
        status = status,
        direction = direction,
        elapsed = tonumber(call.elapsed) or 0,
        muted = call.muted == true,
        speaker = call.speaker == true,
        minimized = call.minimized == true,
    }
    Phone.appCallOngoing = true
    if status == "ringing" and direction == "incoming" and not Phone.isOpen then
        if config.notifications.peek.active then Phone:peek(nil, "call") end
    elseif Phone.peeking then
        Phone:holdPeek(nil)
    end
    UiUtility.sendNuiMessageAsync("appCall", appCall)
end __tlua_m.SetAppCall = SetAppCall;

---Answer / decline keys of the phone for an app call (the phone's own call comes first).
---@return boolean handled
local function AppCallKey(key)
    if not appCall then return false end
    local ringing = appCall.status == "ringing" and appCall.direction == "incoming"
    local action
    if key == "accept" then
        if not ringing then return false end
        if Phone:answerBlocked() then
            Notify("CALL_DEAD_CANT_ANSWER", "error")
            return true
        end
        action = "accept"
    else
        action = ringing and "decline" or "end"
    end
    TriggerEvent("tgiann-phone:appCallAction", appCall.app, appCall.id, action, false)
    return true
end __tlua_m.AppCallKey = AppCallKey;

RegisterNuiCallback("appCallAction", function(data, cb)
    cb(true)
    if not appCall or type(data) ~= "table" or type(data.action) ~= "string" then return end
    TriggerEvent("tgiann-phone:appCallAction", appCall.app, appCall.id, data.action, data.on == true)
end)

---Petto pet living in the TGI Pulse in place of the pulse pet (nil hands the pulse back). Set by
---tgiann-phone-apps; kept so it is sent again once the phone is ready.
local pulsePetto = false

AddEventHandler("tgiann-phone:hook:phoneState", function(payload)
    if type(payload) == "table" and payload.status == "ready" and pulsePetto then
        UiUtility.sendNuiMessageAsync("pulsePetto", pulsePetto)
    end
end)

---@param data? { name: string, genome: string, stage: string, form?: string, accessories?: string[], moods?: string[], walking?: boolean, steps?: number }
Export("SetPulsePetto", function(data)
    if type(data) ~= "table" or type(data.genome) ~= "string" then
        pulsePetto = false
    else
        pulsePetto = {
            name = type(data.name) == "string" and data.name or "",
            genome = data.genome,
            stage = type(data.stage) == "string" and data.stage or "baby",
            form = type(data.form) == "string" and data.form or "plain",
            accessories = type(data.accessories) == "table" and data.accessories or {},
            moods = type(data.moods) == "table" and data.moods or {},
            walking = data.walking == true,
            steps = tonumber(data.steps) or 0,
        }
    end
    UiUtility.sendNuiMessageAsync("pulsePetto", pulsePetto)
end)
-- built from appCall.tlua by cfx-lua-ls
