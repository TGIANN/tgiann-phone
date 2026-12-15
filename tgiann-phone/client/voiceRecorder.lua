---Voice Recorder app bridge: the capture and its storage run on the server
---(tgiann-voice-lib), the client relays the NUI calls and reports who is
---talking so the waveform has something to draw.
local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local recording = false

---True when the player or anyone inside the capture radius is talking.
local function anyoneTalking()
    if NetworkIsPlayerTalking(cache.playerId) then return true end
    local myCoords = GetEntityCoords(cache.ped)
    local radius = config.voiceRecorder.radius
    for _, player in ipairs(GetActivePlayers()) do
        if player ~= cache.playerId and NetworkIsPlayerTalking(player) then
            if #(GetEntityCoords(GetPlayerPed(player)) - myCoords) <= radius then return true end
        end
    end
    return false
end

---Voice activity pushed only on change; the NUI animates the bars in between.
local function startLevelThread()
    CreateThread(function()
        local last = nil
        while recording do
            local talking = anyoneTalking()
            if talking ~= last then
                last = talking
                UiUtility.sendNuiMessage("voiceLevel", talking)
            end
            Wait(100)
        end
    end)
end

---A recording saved server-side (call recording): the open list picks it up.
RegisterNetEvent("tgiann-phone:voiceMemoAdded")
AddEventHandler("tgiann-phone:voiceMemoAdded", function(memo)
    UiUtility.sendNuiMessage("voiceMemoAdded", memo)
end)

RegisterNuiCallback("voiceList", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voiceList", false, data))
end)

RegisterNuiCallback("voiceRecordStart", function(data, cb)
    local res = lib.callback.await("tgiann-phone:voiceRecordStart", false, { memo = not (type(data) == "table" and data.memo == false) })
    if res and res.ok and not recording then
        recording = true
        startLevelThread()
    end
    cb(res)
end)

RegisterNuiCallback("voiceRecordStop", function(data, cb)
    recording = false
    cb(lib.callback.await("tgiann-phone:voiceRecordStop", false, { discard = data.discard == true, save = data.save ~= false }))
end)

RegisterNuiCallback("voiceSave", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voiceSave", false, data))
end)

RegisterNuiCallback("voiceRename", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voiceRename", false, data))
end)

RegisterNuiCallback("voiceDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voiceDelete", false, data.ids))
end)

RegisterNuiCallback("voiceSetFolder", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voiceSetFolder", false, data))
end)

RegisterNuiCallback("voiceFolderCreate", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voiceFolderCreate", false, data.name))
end)

RegisterNuiCallback("voiceFolderDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:voiceFolderDelete", false, data.id))
end)

---Server-stored recording requested by the NUI: one transfer at a time, the
---lib answers with the whole file over a latent event, chunked into the NUI.
local pendingFetch = nil

RegisterNuiCallback("voiceFetch", function(data, cb)
    if type(data) ~= "table" or type(data.id) ~= "number" or type(data.url) ~= "string" then
        cb(false)
        return
    end
    pendingFetch = data.id
    local ok = lib.callback.await("tgiann-phone:voiceFetch", false, data.url)
    if not ok then pendingFetch = nil end
    cb(ok == true)
end)

RegisterNetEvent("tgiann-phone:voiceFileData", function(data)
    local id = pendingFetch
    pendingFetch = nil
    if not id then return end
    data = type(data) == "string" and data or ""
    local chunkSize = 512 * 1024
    local total = math.max(1, math.ceil(#data / chunkSize))
    for i = 1, total do
        UiUtility.sendNuiMessage("voiceFileChunk", {
            id = id,
            index = i,
            total = total,
            data = data:sub((i - 1) * chunkSize + 1, i * chunkSize),
        })
        Wait(0)
    end
end)
-- built from voiceRecorder.tlua by cfx-lua-ls
