local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/exports/camera'] = __tlua_m; local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local PhoneCamera = __tlua['tgiann-phone/client/camera'].PhoneCamera;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;
local AppExports = __tlua['tgiann-phone/client/exports/apps'].AppExports;

---@return boolean open the phone camera is in use
local function isPhoneCameraOpen()
    return PhoneCamera.active == true
end

---@return boolean selfie the phone camera is in use with the front lens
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
local function setVideoCamera(open)
    PhoneCamera.setStreaming(GetInvokingResource() or "export", open == true)
end

local VIDEO_EXTENSIONS = { "%.mp4", "%.webm", "%.mov", "%.m4v" }

---@param url string https link of an image or video
---@return boolean saved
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

local CameraExports = {} __tlua_m.CameraExports = CameraExports;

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
-- built from camera.tlua by cfx-lua-ls
