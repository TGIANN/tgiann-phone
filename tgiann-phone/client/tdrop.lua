---TDrop client bridge: nearby candidate scan + NUI callbacks.
local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

---Server ids of players close enough to receive an TDrop.
local function getNearbyCandidates()
    local candidates = {}
    local myCoords = GetEntityCoords(cache.ped)
    for _, playerId in ipairs(GetActivePlayers()) do
        if playerId ~= cache.playerId then
            local ped = GetPlayerPed(playerId)
            if ped ~= 0 and #(GetEntityCoords(ped) - myCoords) <= config.tDrop.range then
                candidates[#candidates + 1] = GetPlayerServerId(playerId)
            end
        end
    end
    return candidates
end

RegisterNuiCallback("tdropNearby", function(_, cb)
    if not config.tDrop.active then
        cb({ ok = false })
        return
    end
    cb(lib.callback.await("tgiann-phone:tdropNearby", false, getNearbyCandidates()))
end)

RegisterNuiCallback("tdropSend", function(data, cb)
    cb(lib.callback.await("tgiann-phone:tdropSend", false, data))
end)

RegisterNuiCallback("tdropCancel", function(data, cb)
    cb(lib.callback.await("tgiann-phone:tdropCancel", false, data))
end)

---Sender-side outcome of a share request (accepted/declined/timeout/cancelled/failed)
RegisterNetEvent("tgiann-phone:tdropResult")
AddEventHandler("tgiann-phone:tdropResult", function(result)
    UiUtility.sendNuiMessage("tdropResult", result)
end)

---A contact was saved server-side (TDrop accept) — keep the open UI in sync
RegisterNetEvent("tgiann-phone:contactUpserted")
AddEventHandler("tgiann-phone:contactUpserted", function(contact)
    UiUtility.sendNuiMessage("contactUpserted", contact)
end)

---A photo / video was saved server-side (TDrop accept) — keep the open gallery in sync
RegisterNetEvent("tgiann-phone:galleryAdded")
AddEventHandler("tgiann-phone:galleryAdded", function(item)
    UiUtility.sendNuiMessage("galleryAdded", item)
end)

---A note was saved server-side (TDrop accept) — keep the open UI in sync
RegisterNetEvent("tgiann-phone:noteUpserted")
AddEventHandler("tgiann-phone:noteUpserted", function(note)
    UiUtility.sendNuiMessage("noteUpserted", note)
end)
-- built from tdrop.tlua by cfx-lua-ls
