---Chat bridge shared by every messaging app: the NUI tags requests with the
---app id and the server routes them to the matching Messenger instance.
local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

RegisterNetEvent("tgiann-phone:chatMessage")
AddEventHandler("tgiann-phone:chatMessage", function(app, message)
    UiUtility.sendNuiMessage("chatMessage", { app = app, message = message })
end)

RegisterNetEvent("tgiann-phone:chatRead")
AddEventHandler("tgiann-phone:chatRead", function(app, data)
    UiUtility.sendNuiMessage("chatRead", { app = app, conversationId = data.conversationId, readId = data.readId })
end)

RegisterNetEvent("tgiann-phone:chatMessageUpdated")
AddEventHandler("tgiann-phone:chatMessageUpdated", function(app, message)
    UiUtility.sendNuiMessage("chatMessageUpdated", { app = app, message = message })
end)

RegisterNuiCallback("chatEdit", function(data, cb)
    cb(lib.callback.await("tgiann-phone:chatEdit", false, data))
end)

RegisterNuiCallback("chatDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:chatDelete", false, data))
end)

RegisterNuiCallback("chatActive", function(data, cb)
    TriggerServerEvent("tgiann-phone:chatActive", data)
    cb("ok")
end)

RegisterNuiCallback("chatConversations", function(data, cb)
    cb(lib.callback.await("tgiann-phone:chatConversations", false, data))
end)

RegisterNuiCallback("chatMessages", function(data, cb)
    cb(lib.callback.await("tgiann-phone:chatMessages", false, data))
end)

RegisterNuiCallback("chatSend", function(data, cb)
    cb(lib.callback.await("tgiann-phone:chatSend", false, data))
end)

RegisterNuiCallback("chatPrefs", function(data, cb)
    cb(lib.callback.await("tgiann-phone:chatPrefs", false, data) or { ok = false })
end)

RegisterNuiCallback("chatMarkRead", function(data, cb)
    cb(lib.callback.await("tgiann-phone:chatMarkRead", false, data))
end)

for _, name in ipairs({ "smsMoneySend", "smsMoneyRequest", "smsMoneyAnswer", "giphySearch" }) do
    RegisterNuiCallback(name, function(data, cb)
        cb(lib.callback.await("tgiann-phone:" .. name, false, data) or { ok = false })
    end)
end
-- built from chat.tlua by cfx-lua-ls
