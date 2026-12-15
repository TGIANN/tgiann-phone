local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/camera'] = __tlua_m; ;

local PhoneLib, UiUtility = __tlua['tgiann-phone/client/utilty/ui'].PhoneLib, __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local ANCHOR_CHECK_MS = 200

---The selfie / back lens camera runs in tgiann-phone-lib. This mirrors its state for the phone's animations
---and input (whoever started it, a phone-apps call too) and keeps the phone prop in the hand as its front lens anchor.
local PhoneCamera = {
    active = false,
    streaming = false, -- a video call or live stream feeds from the camera (setStreaming)
    ---@type table<string, true> who streams: "call" (phone video call) or the resource that asked (SetVideoCamera)
    streamers = {},
    front = true,
    -- Set down on a tripod: the phone leaves the hand while the lens stays in the world
    tripod = false,
    -- Selfie stick length of the front lens, 0 = none (the phone sits on the stick, client/animations.lua)
    stick = 0,
} __tlua_m.PhoneCamera = PhoneCamera;

---The camera page buttons: the tripod and the selfie stick, with whether each is offered.
local function sendCameraButtons()
    local state = PhoneLib:CameraState()
    UiUtility.sendNuiMessageAsync("cameraTripod", { on = PhoneCamera.tripod, enabled = state.tripodEnabled })
    -- the stick only holds the selfie lens, and not while the camera stands on the tripod
    local stickOffered = state.stickEnabled and PhoneCamera.front and not PhoneCamera.tripod
    UiUtility.sendNuiMessageAsync("cameraStick", { level = PhoneCamera.stick, enabled = stickOffered })
    -- selfie poses: the front lens on foot, the phone in hand (client/animations.lua)
    local available, poses, pose = __tlua['tgiann-phone/client/animations'].PhoneAnimations.selfiePoses()
    local poseOffered = available and PhoneCamera.front and not PhoneCamera.tripod and not cache.vehicle
    UiUtility.sendNuiMessageAsync("cameraPose", { enabled = poseOffered, pose = pose or "", poses = poses })
end

---Sends the camera page buttons again while the camera is open (the pose button follows client/animations.lua).
function PhoneCamera.refreshButtons()
    if PhoneCamera.active then sendCameraButtons() end
end

-- getting in or out of a vehicle shows or hides the pose button (cache.vehicle is set after this runs)
lib.onCache("vehicle", function()
    SetTimeout(0, PhoneCamera.refreshButtons)
end)

---The selfie stick is drawn here with the phone prop: offered while the phone in hand is on.
local function offerStick()
    local anim = config.animations
    PhoneLib:CameraStickSupport(anim.active == true and anim.prop.active == true)
end
offerStick()
AdminPanel.OnReady(offerStick)
AdminPanel.OnChange("animations", nil, function()
    offerStick()
    -- animations on / off shows or hides the pose button; next tick, after client/animations.lua took the change
    SetTimeout(0, PhoneCamera.refreshButtons)
end)
AddEventHandler("onClientResourceStart", function(resource)
    if resource == "tgiann-phone-lib" then offerStick() end
end)

local function propAnchor()
    return __tlua['tgiann-phone/client/animations'].PhoneAnimations and __tlua['tgiann-phone/client/animations'].PhoneAnimations.propEntity() or false
end

local function followAnchor()
    CreateThread(function()
        local last = nil
        while PhoneCamera.active do
            local prop = propAnchor()
            if prop ~= last then
                last = prop
                PhoneLib:CameraAnchor(prop)
            end
            Wait(ANCHOR_CHECK_MS)
        end
    end)
end

-- the mouse wheel while the game has the mouse (look key held): the camera page takes it as a zoom step
AddEventHandler("tgiann-phone-lib:cameraZoomStep", function(dir)
    if dir ~= 1 and dir ~= -1 then return end
    UiUtility.sendNuiMessage("cameraZoomStep", { dir = dir })
end)

AddEventHandler("tgiann-phone-lib:cameraState", function(active, front, tripod, stick)
    local wasActive, wasFront, wasTripod, wasStick = PhoneCamera.active, PhoneCamera.front, PhoneCamera.tripod, PhoneCamera.stick
    PhoneCamera.active = active == true
    PhoneCamera.front = front ~= false
    PhoneCamera.tripod = PhoneCamera.active and tripod == true
    PhoneCamera.stick = PhoneCamera.active and math.tointeger(stick) or 0
    if PhoneCamera.tripod ~= wasTripod then TriggerEvent("tgiann-phone:hook:cameraTripod", PhoneCamera.tripod) end
    if PhoneCamera.stick ~= wasStick then TriggerEvent("tgiann-phone:hook:cameraStick", PhoneCamera.stick) end
    if PhoneCamera.active ~= wasActive or PhoneCamera.tripod ~= wasTripod or PhoneCamera.stick ~= wasStick or PhoneCamera.front ~= wasFront then
        sendCameraButtons()
    end
    if PhoneCamera.active ~= wasActive then
        UiUtility.applyKeepInput()
        TriggerEvent("tgiann-phone:hook:cameraToggled", PhoneCamera.active)
        if PhoneCamera.active then followAnchor() end
    elseif PhoneCamera.active and PhoneCamera.front ~= wasFront then
        TriggerEvent("tgiann-phone:hook:cameraLens", PhoneCamera.front)
    end
end)

function PhoneCamera.start()
    PhoneLib:CameraAnchor(propAnchor())
    PhoneLib:CameraStart({ selfieAnim = not config.animations.active })
end

function PhoneCamera.stop()
    PhoneLib:CameraStop()
end

---A video call or live stream (phone or tgiann-phone-apps) feeds from the camera. Putting the phone away drops the
---camera (PhoneController close paths); picking it up brings it back while the stream runs (PhoneController:open),
---or the stream would show the third-person view.
---Each streamer is tracked on its own: one ending does not drop the camera another still streams from.
function PhoneCamera.setStreaming(owner, on)
    PhoneCamera.streamers[owner] = on or nil
    PhoneCamera.streaming = next(PhoneCamera.streamers) ~= nil
    if on then
        PhoneCamera.start()
    elseif not PhoneCamera.streaming then
        PhoneCamera.stop()
    end
end

-- a streaming resource that stops without saying so must not leave every later phone open starting the camera
AddEventHandler("onClientResourceStop", function(resource)
    if PhoneCamera.streamers[resource] then PhoneCamera.setStreaming(resource, false) end
end)

function PhoneCamera.look(dx, dy)
    PhoneLib:CameraLook(dx, dy)
end

RegisterNuiCallback("cameraMode", function(data, cb)
    if data.open then
        PhoneCamera.start()
    else
        PhoneCamera.stop()
    end
    cb("ok")
end)

RegisterNuiCallback("cameraLook", function(data, cb)
    cb("ok")
    if type(data) ~= "table" then return end
    PhoneCamera.look(type(data.dx) == "number" and data.dx or 0.0, type(data.dy) == "number" and data.dy or 0.0)
end)

RegisterNuiCallback("cameraZoom", function(data, cb)
    cb("ok")
    if type(data) == "table" and type(data.fov) == "number" then PhoneLib:CameraZoom(data.fov) end
end)

RegisterNuiCallback("cameraTripod", function(_, cb)
    cb({ on = PhoneLib:CameraTripod() })
end)

RegisterNuiCallback("cameraPose", function(data, cb)
    cb({ pose = __tlua['tgiann-phone/client/animations'].PhoneAnimations.setSelfiePose(type(data) == "table" and data.pose) or "" })
end)

-- step -1 (right click) makes it one step shorter, anything else one step longer (and away after the longest)
RegisterNuiCallback("cameraStick", function(data, cb)
    if type(data) == "table" and data.step == -1 then
        cb({ level = PhoneLib:CameraStick(math.max(0, PhoneCamera.stick - 1)) })
        return
    end
    cb({ level = PhoneLib:CameraStick() })
end)

RegisterNuiCallback("cameraFlip", function(_, cb)
    cb("ok")
    PhoneLib:CameraFlip()
end)

RegisterNuiCallback("savePhoto", function(data, cb)
    cb(lib.callback.await("tgiann-phone:savePhoto", false, data))
end)

RegisterNuiCallback("saveVideo", function(data, cb)
    cb(lib.callback.await("tgiann-phone:saveVideo", false, data))
end)

RegisterNuiCallback("videoStart", function(_, cb)
    cb(lib.callback.await("tgiann-phone:videoStart", false))
end)

RegisterNuiCallback("videoStop", function(data, cb)
    cb(lib.callback.await("tgiann-phone:videoStop", false, data.discard == true))
end)

RegisterNuiCallback("galleryList", function(_, cb)
    cb(lib.callback.await("tgiann-phone:galleryList", false))
end)

RegisterNuiCallback("galleryDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:galleryDelete", false, data.ids))
end)

RegisterNuiCallback("camLog", function(data, cb)
    cb("ok")
    print("^1[tgiann-phone camera]^7 " .. tostring(data.msg))
end)

-- Photos and videos: the NUI streams the file up in base64 chunks, the server stores it with tgiann-media-lib
local serverUpload = {
    chunks = {},
    promises = {},
    counter = 0,
}

RegisterNuiCallback("serverUploadChunk", function(data, cb)
    serverUpload.chunks[#serverUpload.chunks + 1] = data.data
    cb("ok")
end)

RegisterNuiCallback("serverUploadFinish", function(data, cb)
    local base64 = table.concat(serverUpload.chunks)
    serverUpload.chunks = {}

    serverUpload.counter += 1
    local id = serverUpload.counter
    local p = promise.new()
    serverUpload.promises[id] = p

    tgiLib.TriggerLatentServerEvent("tgiann-phone:serverUpload", id, data.kind, data.filename, base64)
    local url = Citizen.Await(p)
    serverUpload.promises[id] = nil
    cb({ url = url })
end)

RegisterNetEvent("tgiann-phone:serverUploadResult", function(id, url)
    local p = serverUpload.promises[id]
    if p then p:resolve(url) end
end)

RegisterNuiCallback("albumCreate", function(data, cb)
    cb(lib.callback.await("tgiann-phone:albumCreate", false, data.name))
end)

RegisterNuiCallback("albumDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:albumDelete", false, data.id))
end)

RegisterNuiCallback("albumAssign", function(data, cb)
    cb(lib.callback.await("tgiann-phone:albumAssign", false, data))
end)

---Captured nearby-voice payload (base64, may be empty) — chunked into the NUI for the merge.
RegisterNetEvent("tgiann-phone:videoVoice", function(data)
    data = type(data) == "string" and data or ""
    local chunkSize = 512 * 1024
    local total = math.max(1, math.ceil(#data / chunkSize))
    for i = 1, total do
        UiUtility.sendNuiMessage("videoVoiceChunk", {
            index = i,
            total = total,
            data = data:sub((i - 1) * chunkSize + 1, i * chunkSize),
        })
        Wait(0)
    end
end)

AddEventHandler("onResourceStop", function(resourceName)
    if resourceName ~= cache.resource then return end
    PhoneCamera.stop()
end)
-- built from camera.tlua by cfx-lua-ls
