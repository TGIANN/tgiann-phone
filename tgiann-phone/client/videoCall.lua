---Video call bridge: WebRTC runs inside the NUI, tgiann-phone-lib relays the signaling between the phones
---of the call and hands out the ICE servers; this file also drives the camera while video is on.
local PhoneCamera = __tlua['tgiann-phone/client/camera'].PhoneCamera;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local SCOPE = "tgiann-phone"

RegisterNuiCallback("videoIceServers", function(_, cb)
    if not config.videoCalls.active then return cb({ ok = false, error = "UI_CALL_ERR_VIDEO_OFF" }) end
    local res = lib.callback.await("tgiann-phone-lib:videoIceServers", false)
    if type(res) ~= "table" or not res.ok then return cb({ ok = false, error = "UI_CALL_ERR_NOT_ACTIVE" }) end
    cb(res)
end)

RegisterNuiCallback("callVideo", function(data, cb)
    cb(lib.callback.await("tgiann-phone:callVideo", false, data))
end)

RegisterNuiCallback("videoSignal", function(data, cb)
    cb("ok")
    if type(data) ~= "table" then return end
    data.scope = SCOPE
    TriggerServerEvent("tgiann-phone-lib:videoSignal", data)
end)

---The camera that feeds the stream: the same scripted selfie/back cam as the Camera app.
RegisterNuiCallback("videoCamera", function(data, cb)
    cb("ok")
    PhoneCamera.setStreaming("call", data.open == true)
end)

RegisterNetEvent("tgiann-phone-lib:videoSignal", function(data)
    if type(data) ~= "table" or data.scope ~= SCOPE then return end
    UiUtility.sendNuiMessage("videoSignal", { from = data.from, type = data.type, payload = data.payload })
end)
-- built from videoCall.tlua by cfx-lua-ls
