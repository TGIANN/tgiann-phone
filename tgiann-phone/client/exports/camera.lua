---Returns `open` (the phone camera is in use).
---@return boolean
local function isPhoneCameraOpen()
    return PhoneCamera.active == true
end

---Returns `selfie` (the phone camera is in use with the front lens).
---@return boolean
local function isPhoneSelfieCam()
    return PhoneCamera.active == true and PhoneCamera.front == true
end

---Opens the phone (when closed) and the Camera app.
local function openPhoneCamera()
    CreateThread(function()
        if not Phone.isOpen then Phone:open() end
        if Phone.isOpen then UiUtility.sendNuiMessage("lbOpenApp", { app = "camera" }) end
    end)
end

---Leaves the Camera app when it is on screen.
local function closePhoneCamera()
    AppExports.closePhoneApp("camera", false)
end

---Camera of another resource's video call (tgiann-phone-apps calls): the phone's own lens, prop and poses.
---@param open boolean
local function setVideoCamera(open)
    PhoneCamera.setStreaming(GetInvokingResource() or "export", open == true)
end

local VIDEO_EXTENSIONS = { "%.mp4", "%.webm", "%.mov", "%.m4v" }

---`url`: https link of an image or video.
---Returns `saved`.
---@param url string
---@return boolean
local function saveToPhoneGallery(url)
    if type(url) ~= "string" then return false end
    local lower = url:lower()
    local isVideo = false
    for _, ext in ipairs(VIDEO_EXTENSIONS) do
        if lower:find(ext) then
            isVideo = true
            break
        end
    end
    local saved
    if isVideo then
        saved = lib.callback.await("tgiann-phone:saveVideo", false, { url = url })
    else
        saved = lib.callback.await("tgiann-phone:savePhoto", false, { url = url })
    end
    return saved ~= nil
end

CameraExports = {}

CameraExports.isPhoneCameraOpen = isPhoneCameraOpen
CameraExports.isPhoneSelfieCam = isPhoneSelfieCam
CameraExports.openPhoneCamera = openPhoneCamera
CameraExports.closePhoneCamera = closePhoneCamera
CameraExports.saveToPhoneGallery = saveToPhoneGallery
CameraExports.setVideoCamera = setVideoCamera

Export("IsPhoneCameraOpen", isPhoneCameraOpen)
Export("IsPhoneSelfieCam", isPhoneSelfieCam)
Export("OpenPhoneCamera", openPhoneCamera)
Export("ClosePhoneCamera", closePhoneCamera)
Export("SaveToPhoneGallery", saveToPhoneGallery)
Export("SetVideoCamera", setVideoCamera)
