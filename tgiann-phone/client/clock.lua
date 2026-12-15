local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/clock'] = __tlua_m; ---Clock app bridge: the account's clock pushed into the NUI, saves to the server, and a ringing
---alarm or finished timer lifting the pocketed phone like an incoming call.
local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local ClockRing = { active = false } __tlua_m.ClockRing = ClockRing;

RegisterNetEvent("tgiann-phone:clockState")
AddEventHandler("tgiann-phone:clockState", function(state)
    UiUtility.sendNuiMessage("clockState", state or false)
end)

RegisterNuiCallback("clockGet", function(_, cb)
    cb(lib.callback.await("tgiann-phone:clockGet", false) or false)
end)

RegisterNuiCallback("clockSave", function(data, cb)
    cb(lib.callback.await("tgiann-phone:clockSave", false, data) == true)
end)

RegisterNuiCallback("clockRinging", function(data, cb)
    local active = type(data) == "table" and data.active == true
    ClockRing.active = active
    if active then
        if not Phone.isOpen then
            if config.notifications.peek.active then
                Phone:peek(nil, "call")
            else
                Phone:open(true)
            end
        end
    elseif not Phone.callOngoing then
        Phone:releasePeek()
    end
    cb(true)
end)

---Answer / decline keys snooze or stop a ringing alarm (repeat or stop a finished timer).
---@return boolean handled
function ClockRing.key(action)
    if not ClockRing.active then return false end
    UiUtility.sendNuiMessage("clockKey", { action = action })
    return true
end
-- built from clock.tlua by cfx-lua-ls
