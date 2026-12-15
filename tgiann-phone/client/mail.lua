local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

RegisterNuiCallback("mailBoot", function(_, cb)
    cb(lib.callback.await("tgiann-phone:mailBoot", false))
end)

RegisterNuiCallback("mailList", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailList", false, data))
end)

RegisterNuiCallback("mailGet", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailGet", false, data))
end)

RegisterNuiCallback("mailSend", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailSend", false, data))
end)

RegisterNuiCallback("mailDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailDelete", false, data))
end)

RegisterNuiCallback("mailRestore", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailRestore", false, data))
end)

RegisterNuiCallback("mailMarkRead", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailMarkRead", false, data))
end)

RegisterNuiCallback("mailAccountCreate", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailAccountCreate", false, data))
end)

RegisterNuiCallback("mailAccountLogin", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailAccountLogin", false, data))
end)

RegisterNuiCallback("mailAccountLogout", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailAccountLogout", false, data))
end)

RegisterNuiCallback("mailSetActive", function(data, cb)
    cb(lib.callback.await("tgiann-phone:mailSetActive", false, data))
end)

RegisterNuiCallback("mailAction", function(data, cb)
    local action = lib.callback.await("tgiann-phone:mailAction", false, data)
    if type(action) ~= "table" or type(action.event) ~= "string" then
        return cb({ ok = false })
    end
    cb({ ok = true })
    if action.isServer then
        TriggerServerEvent(action.event, action.data)
    else
        TriggerEvent(action.event, action.data)
    end
end)

RegisterNetEvent("tgiann-phone:mailDelta")
AddEventHandler("tgiann-phone:mailDelta", function(delta)
    UiUtility.sendNuiMessage("mailDelta", delta)
end)
-- built from mail.tlua by cfx-lua-ls
