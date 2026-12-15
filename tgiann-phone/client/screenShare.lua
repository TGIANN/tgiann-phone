---Show phone nearby bridge: the phone page's recorded screen changes go to the server, which hands them to the
---players standing close; their phone page rebuilds the screen.
local DebugLog = __tlua['tgiann-phone/shared/main'].DebugLog;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local LATENT_FROM = 8000

RegisterNuiCallback("screenShare", function(data, cb)
    local result = lib.callback.await("tgiann-phone:screenShare", false, data and data.on == true) or { ok = false }
    DebugLog(("[screenShare] client: share %s -> %s"):format(tostring(data and data.on), tostring(result.ok)))
    cb(result)
end)

---config.debug lines from the phone page (it has no console of its own in game)
RegisterNuiCallback("screenShareLog", function(data, cb)
    cb("ok")
    if type(data) == "table" and type(data.line) == "string" then DebugLog("[screenShare] page: " .. data.line) end
end)

RegisterNuiCallback("screenEvents", function(data, cb)
    cb("ok")
    if type(data) ~= "table" or type(data.data) ~= "string" then return end
    if data.full then DebugLog(("[screenShare] client: sending full snapshot seq %s, %d bytes, latent %s"):format(tostring(data.seq), #data.data, tostring(#data.data > LATENT_FROM))) end
    if #data.data > LATENT_FROM then
        tgiLib.TriggerLatentServerEvent("tgiann-phone:screenEvents", data)
    else
        TriggerServerEvent("tgiann-phone:screenEvents", data)
    end
end)

RegisterNetEvent("tgiann-phone:screenEvents", function(data)
    if data and data.full then DebugLog(("[screenShare] client: got full snapshot of %s, seq %s, %d bytes"):format(tostring(data.owner), tostring(data.seq), #(data.data or ""))) end
    UiUtility.sendNuiMessage("screenEvents", data)
end)

RegisterNetEvent("tgiann-phone:screenShareState", function(data)
    DebugLog(("[screenShare] client: state on %s, %d viewers"):format(tostring(data and data.on), data and data.viewers and #data.viewers or 0))
    UiUtility.sendNuiMessage("screenShareState", data)
end)

RegisterNetEvent("tgiann-phone:screenShareView", function(data)
    DebugLog(("[screenShare] client: view of %s %s"):format(tostring(data and data.owner), data and data.on and "on" or "off"))
    UiUtility.sendNuiMessage("screenShareView", data)
end)
-- built from screenShare.tlua by cfx-lua-ls
