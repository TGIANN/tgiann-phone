local MIN_FOV, MAX_FOV, DEFAULT_FOV = 25.0, 70.0, 55.0
local MIN_PITCH, MAX_PITCH = -70.0, 70.0
local LOOK_HEADING_PER_PX, LOOK_PITCH_PER_PX = 0.25, 0.3
local FRONT_AIM_SCALE = 0.3
local HEAD_BONE = 31086
---Mouse look normal to the drag pixels look() expects.
local MOUSE_LOOK_PX = 32.0
local SELFIE_DICT, SELFIE_ANIM = "cellphone@self", "selfie"
local TRIPOD_CHECK_MS = 250
local STICK_LEVELS = 3
---Front lens on the selfie stick: right at the phone at its end, a little toward the face.
local STICK_LENS = { lift = 0.0, pull = 0.06, side = 0.0 }
---Up / down look raises and lowers the selfie stick instead of tilting the lens (degrees); the phone eases to it.
-- held high over the head or down near the ground, like a real one
local STICK_TILT_MIN, STICK_TILT_MAX = -60.0, 70.0
local lens = config.camera.lens
local tripodCfg = config.camera.tripod
local stickCfg = config.camera.selfieStick

---Selfie-stick camera of phones: scripted cam bound to the ped, the player keeps walking.
---Look and zoom come from the phone pages; the phone that owns the hand prop hands it over as the front lens anchor.
local cam = {
    active = false,
    handle = nil --[[@as integer?]],
    front = true,
    fov = DEFAULT_FOV,
    -- Lens tilt in degrees, up is positive
    pitch = 0.0,
    -- Back cam eases toward the ped heading instead of snapping with it
    smoothHeading = 0.0,
    -- Back cam turn on top of the ped heading while seated: turning the ped would turn the vehicle
    yaw = 0.0,
    -- The phone prop in the hand (its lens), false = the hand bone fallback
    anchor = false --[[@as number|false]],
    -- Plays the selfie pose itself (phones without their own phone animations)
    selfieAnim = false,
    -- The mouse turns the lens (the phone handed the mouse to the game)
    mouseLook = false,
}

---Anchor held by the admin panel's lens tool (client/admin.lua): CameraAnchor calls of other resources are ignored
---meanwhile (tgiann-phone hands over "no prop" the moment the camera starts).
---@type number|false
local lockedAnchor = false

---Entity the front lens was placed on, false = the hand bone.
---@type number|false|nil
local placedOn = nil

---Selfie stick length: 0 = none, 1..STICK_LEVELS. The resource that holds the phone prop draws it (stickHost).
local stick = 0
---resource that draws the stick (CameraStickSupport), false = the stick button stays hidden.
---@type string|false
local stickHost = false

---The lens set down in the world: it keeps its spot and the player walks freely in front of it.
---@type { coords: vector3, heading: number, pitch: number, prop: number|false }|nil
local tripod = nil

local function notify()
    TriggerEvent("tgiann-phone-lib:cameraState", cam.active, cam.front, tripod ~= nil, stick)
end

---@param from number
---@param to number
---@param t number
---@return number
local function angleLerp(from, to, t)
    local diff = (to - from + 540.0) % 360.0 - 180.0
    return from + diff * t
end

---Returns `in` (-180..180).
---@param degrees number
---@return number
local function wrapAngle(degrees)
    return (degrees + 540.0) % 360.0 - 180.0
end

---Returns `forward` (x, y and right x, y).
---@param headingDeg number
---@return number, number, number, number
local function axesOf(headingDeg)
    local rad = math.rad(headingDeg)
    local fwdX, fwdY = -math.sin(rad), math.cos(rad)
    return fwdX, fwdY, fwdY, -fwdX
end

---@return number|false
local function liveAnchor()
    if cam.anchor and DoesEntityExist(cam.anchor) then return cam.anchor end
    return false
end

---@return number
local function frontAimLift()
    -- on the stick the look moves the stick, the lens keeps the face in frame
    if stick > 0 then return lens.front.aimHeight end
    return lens.front.aimHeight + math.tan(math.rad(cam.pitch)) * FRONT_AIM_SCALE
end

---Stick tilt the phone was last told (degrees, up positive).
local sentTilt = 0.0

---Tells the phone resource where the stick should be raised to (tgiann-phone-lib:cameraStickTilt, local event); the
---phone eases the prop there every frame.
local function sendStickTilt()
    local tilt = stick > 0 and math.floor(cam.pitch * 10.0 + 0.5) / 10.0 or 0.0
    if tilt == sentTilt then return end
    sentTilt = tilt
    TriggerEvent("tgiann-phone-lib:cameraStickTilt", tilt)
end

---Puts the stick away without the panel's notify (the caller sends the camera state itself).
local function dropStick()
    stick = 0
    sendStickTilt()
end

local function pointCam()
    PointCamAtPedBone(cam.handle, cache.ped, HEAD_BONE, 0.0, 0.0, frontAimLift(), true)
end

---Per-frame back cam: position and aim derive from the eased heading, so A/D
---turns swing the view smoothly instead of hard-snapping with the ped.
local function backCamUpdate()
    local back = lens.back
    local ped = cache.ped
    local coords = GetEntityCoords(ped)
    local t = math.min(1.0, GetFrameTime() * back.turnSpeed)
    if not cache.vehicle then cam.yaw = 0.0 end
    cam.smoothHeading = angleLerp(cam.smoothHeading, GetEntityHeading(ped) + cam.yaw, t)

    local fwdX, fwdY, rightX, rightY = axesOf(cam.smoothHeading)
    local x = coords.x + fwdX * back.forward + rightX * back.side
    local y = coords.y + fwdY * back.forward + rightY * back.side
    local z = coords.z + back.height
    SetCamCoord(cam.handle, x, y, z)
    PointCamAtCoord(
        cam.handle,
        x + fwdX * back.aimDistance,
        y + fwdY * back.aimDistance,
        z + math.tan(math.rad(cam.pitch)) * back.aimDistance
    )
end

---Per-frame front cam on a phone prop, offset in world space from the phone (the prop's own axes turn with the hand).
---On the selfie stick the lens sits right at the phone at the end of it.
---@param phone number
local function frontCamUpdate(phone)
    local front = stick > 0 and STICK_LENS or lens.front
    local ped = cache.ped
    local coords = GetEntityCoords(phone)
    local toFace = GetPedBoneCoords(ped, HEAD_BONE, 0.0, 0.0, 0.0) - coords
    local length = #toFace
    local pull = length > front.pull * 2 and toFace / length * front.pull or vector3(0.0, 0.0, 0.0)
    local _, _, rightX, rightY = axesOf(GetEntityHeading(ped))
    SetCamCoord(cam.handle, coords.x + pull.x + rightX * front.side, coords.y + pull.y + rightY * front.side, coords.z + front.lift + pull.z)
end

---Front cam at the phone in the hand, looking back at the face; without a prop, above the hand.
local function attachFront()
    local phone = liveAnchor()
    if phone then
        DetachCam(cam.handle)
        frontCamUpdate(phone)
    else
        local fallback = lens.front.fallback
        AttachCamToPedBone(cam.handle, cache.ped, fallback.bone, fallback.offset.x, fallback.offset.y, fallback.offset.z, true)
    end
    placedOn = phone
    pointCam()
end

local function attachCam()
    if cam.front then
        attachFront()
    else
        DetachCam(cam.handle)
        cam.smoothHeading = GetEntityHeading(cache.ped)
        backCamUpdate()
    end
end

local function applyTripodRot()
    if not tripod then return end
    SetCamRot(cam.handle, tripod.pitch, 0.0, tripod.heading, 2)
end

---Drag look on either lens: drag right turns the view right, drag up tilts it up.
---On the tripod it turns the standing camera instead of the player.
---`dx`: pixels, normalized to a 1080p screen.
---@param dx number
---@param dy number
local function look(dx, dy)
    if not cam.active then return end
    local cfg = config.camera
    local sensitivity = cfg.dragSensitivity or 1.0
    local turn = dx * LOOK_HEADING_PER_PX * sensitivity * (cfg.invertX and -1.0 or 1.0)
    local tilt = -dy * LOOK_PITCH_PER_PX * sensitivity * (cfg.invertY and -1.0 or 1.0)

    if tripod then
        tripod.heading = tripod.heading - turn
        tripod.pitch = math.min(MAX_PITCH, math.max(MIN_PITCH, tripod.pitch + tilt))
        applyTripodRot()
        return
    end

    if cache.vehicle then
        -- The front lens stays on the face in a seat, only the back lens turns
        if cam.front then turn = 0.0 end
        cam.yaw = cam.yaw - turn
    else
        local ped = cache.ped
        SetEntityHeading(ped, GetEntityHeading(ped) - turn)
    end
    local onStick = stick > 0 and cam.front
    cam.pitch = math.min(onStick and STICK_TILT_MAX or MAX_PITCH, math.max(onStick and STICK_TILT_MIN or MIN_PITCH, cam.pitch + tilt))
    if onStick then sendStickTilt() end
    if cam.front then
        pointCam()
    else
        -- Dragging responds instantly; only A/D turns get the easing
        cam.smoothHeading = cam.smoothHeading - turn
    end
end

local function playSelfie()
    TaskPlayAnim(cache.ped, SELFIE_DICT, SELFIE_ANIM, 8.0, -8.0, -1, 50, 0.0, false, false, false)
end

---@param placed { coords: vector3, heading: number, prop?: number|false }
local function spawnTripodProp(placed)
    local model, back, turn = tripodCfg.prop, tripodCfg.propBack, tripodCfg.propHeading or 0.0
    -- the model is a panel text field: a wrong name stands the camera there without a prop
    if not model or not IsModelInCdimage(model) then return end
    local hash = lib.requestModel(model)
    local fwdX, fwdY = axesOf(placed.heading)
    local x = placed.coords.x - fwdX * back
    local y = placed.coords.y - fwdY * back
    local found, groundZ = GetGroundZFor_3dCoord(x, y, placed.coords.z + 0.5, false)
    local prop = CreateObject(hash, x, y, found and groundZ or placed.coords.z - 1.5, true, false, false)
    SetModelAsNoLongerNeeded(hash)
    SetEntityHeading(prop, placed.heading + turn)
    PlaceObjectOnGroundProperly(prop)
    FreezeEntityPosition(prop, true)
    SetEntityCollision(prop, false, false)
    if tripod == placed then
        placed.prop = prop
    else
        DeleteEntity(prop)
    end
end

local function clearTripod()
    if not tripod then return end
    local prop = tripod.prop
    tripod = nil
    if prop and DoesEntityExist(prop) then DeleteEntity(prop) end
end

local function placeTripod()
    if not cam.active or tripod or cache.vehicle then return end
    -- the phone goes onto the tripod, off the stick
    dropStick()
    -- The shot on screen right now stays exactly as it is
    local coords = GetFinalRenderedCamCoord()
    local rot = GetFinalRenderedCamRot(2)
    tripod = { coords = coords, heading = rot.z, pitch = math.min(MAX_PITCH, math.max(MIN_PITCH, rot.x)), prop = false }
    DetachCam(cam.handle)
    StopCamPointing(cam.handle)
    SetCamCoord(cam.handle, coords.x, coords.y, coords.z)
    applyTripodRot()
    if cam.selfieAnim then StopAnimTask(cache.ped, SELFIE_DICT, SELFIE_ANIM, 1.0) end
    TaskClearLookAt(cache.ped)
    notify()
    local placed = tripod
    CreateThread(function() spawnTripodProp(placed) end)
end

---Back to the lens in the hand.
local function pickUpTripod()
    if not tripod then return end
    clearTripod()
    if not cam.active then return end
    cam.pitch = 0.0
    attachCam()
    if cam.selfieAnim then playSelfie() end
    notify()
end

---@param now number
---@param timers { tripod: number }
local function tripodFrame(now, timers)
    if not tripod then return end
    -- Walking keys follow the standing camera's view, so W walks away from it
    SetGameplayCamRelativeHeading(wrapAngle(tripod.heading - GetEntityHeading(cache.ped)))
    if now < timers.tripod then return end
    timers.tripod = now + TRIPOD_CHECK_MS
    if #(GetEntityCoords(cache.ped) - tripod.coords) > tripodCfg.maxDistance then
        pickUpTripod()
        tgiLib.notif(t("TRIPOD_TOO_FAR"), "error")
    end
end

---@return boolean
local function stickEnabled()
    return stickCfg.active == true and stickHost ~= false
end

---@param level integer
local function setStick(level)
    if level == stick then return end
    -- a stick taken out starts level; putting it away straightens it
    if stick == 0 then cam.pitch = 0.0 end
    stick = level
    if level == 0 then cam.pitch = 0.0 end
    sendStickTilt()
    if cam.active and cam.front and not tripod then pointCam() end
    notify()
end

---@param now number
---@param timers { anim: number, lookAt: number, tripod: number }
local function frame(now, timers)
    -- the stick stays outside: no room for it in a seat; it also goes when the panel or the phone stops offering it
    if stick > 0 and (cache.vehicle or not stickEnabled()) then setStick(0) end
    if tripod then
        tripodFrame(now, timers)
    elseif not cam.front then
        backCamUpdate()
        -- The back lens sits in front of the face: the own arms and phone would fill the shot.
        -- Hidden for this player only, everyone else still sees the phone in the hand
        if lens.back.hideSelf then
            SetEntityLocallyInvisible(cache.ped)
            local phone = liveAnchor()
            if phone then SetEntityLocallyInvisible(phone) end
        end
    elseif liveAnchor() ~= placedOn then
        -- The hand prop spawned or was swapped after the lens was placed
        attachFront()
    else
        if placedOn then frontCamUpdate(placedOn) end
        if now >= timers.lookAt then
            -- Selfie: face the lens while standing/walking (not while running)
            timers.lookAt = now + 400
            local ped = cache.ped
            if not IsPedRunning(ped) and not IsPedSprinting(ped) then
                local camCoord = GetCamCoord(cam.handle)
                TaskLookAtCoord(ped, camCoord.x, camCoord.y, camCoord.z, 900, 2048, 3)
            end
        end
    end
    if not tripod then
        -- Movement direction comes from the (hidden) gameplay cam, keep it glued behind the ped so WASD follows the dragged heading
        SetGameplayCamRelativeHeading(0.0)
    end
    -- Movement/jumping cancels the selfie anim, restart it when it drops
    if cam.selfieAnim and not tripod and now >= timers.anim then
        timers.anim = now + 250
        local ped = cache.ped
        if not IsEntityPlayingAnim(ped, SELFIE_DICT, SELFIE_ANIM, 3) and not IsPedRagdoll(ped) then playSelfie() end
    end
    if cam.mouseLook then
        look(GetDisabledControlNormal(0, 1) * MOUSE_LOOK_PX, GetDisabledControlNormal(0, 2) * MOUSE_LOOK_PX)
        -- the page has no focus while the game has the mouse: the wheel zooms through the phone page's zoom steps
        local zoom = IsDisabledControlJustPressed(0, 15) and 1 or IsDisabledControlJustPressed(0, 14) and -1 or 0
        if zoom ~= 0 then TriggerEvent("tgiann-phone-lib:cameraZoomStep", zoom) end
    end
    -- Movement stays live; looking belongs to the phone page or the mouse look above
    DisableControlAction(0, 1, true)   -- look x
    DisableControlAction(0, 2, true)   -- look y
    DisableControlAction(0, 24, true)  -- attack
    DisableControlAction(0, 25, true)  -- aim
    DisableControlAction(0, 37, true)  -- weapon wheel
    DisableControlAction(0, 14, true)  -- weapon wheel next / previous (mouse wheel: zoom)
    DisableControlAction(0, 15, true)
    DisableControlAction(0, 16, true)
    DisableControlAction(0, 17, true)
    DisableControlAction(0, 140, true) -- melee
    DisableControlAction(0, 141, true)
    DisableControlAction(0, 142, true)
    DisableControlAction(0, 199, true) -- pause menu (P)
    DisableControlAction(0, 200, true) -- pause menu (ESC)
end

---@param opts? { selfieAnim?: boolean }
local function start(opts)
    if cam.active then return end
    cam.active = true
    cam.front = true
    cam.fov = DEFAULT_FOV
    cam.pitch = 0.0
    cam.yaw = 0.0
    cam.selfieAnim = type(opts) == "table" and opts.selfieAnim == true

    cam.handle = CreateCam("DEFAULT_SCRIPTED_CAMERA", true)
    SetCamFov(cam.handle, cam.fov)
    attachCam()
    SetCamActive(cam.handle, true)
    RenderScriptCams(true, true, 500, true, true)

    if cam.selfieAnim then
        lib.requestAnimDict(SELFIE_DICT)
        playSelfie()
    end
    notify()

    CreateThread(function()
        local timers = { anim = 0, lookAt = 0, tripod = 0 }
        while cam.active do
            frame(GetGameTimer(), timers)
            Wait(0)
        end
    end)
end

local function stop()
    if not cam.active then return end
    cam.active = false
    dropStick()
    clearTripod()
    RenderScriptCams(false, true, 500, true, true)
    if cam.handle then
        DestroyCam(cam.handle, false)
        cam.handle = nil
    end
    if cam.selfieAnim then StopAnimTask(cache.ped, SELFIE_DICT, SELFIE_ANIM, 1.0) end
    cam.selfieAnim = false
    TaskClearLookAt(cache.ped)
    notify()
end

---`on`: nil = toggle.
---@param on? boolean
local function setTripod(on)
    if on == nil then on = tripod == nil end
    if on then placeTripod() else pickUpTripod() end
end

exports("CameraStart", start)
exports("CameraStop", stop)

exports("CameraLook",
    ---@param dx number
    ---@param dy number
    function(dx, dy)
        look(tonumber(dx) or 0.0, tonumber(dy) or 0.0)
    end)

exports("CameraZoom",
    ---@param fov number
    function(fov)
        if not cam.active or type(fov) ~= "number" then return end
        cam.fov = math.min(MAX_FOV, math.max(MIN_FOV, fov)) + 0.0
        SetCamFov(cam.handle, cam.fov)
    end)

local function flip()
    if not cam.active then return end
    local wasOnTripod = tripod ~= nil
    clearTripod()
    cam.pitch = 0.0
    cam.yaw = 0.0
    cam.front = not cam.front
    -- the stick holds the screen toward the face: the back lens goes back to the hand
    dropStick()
    attachCam()
    if wasOnTripod and cam.selfieAnim then playSelfie() end
    notify()
end
exports("CameraFlip", flip)

---Sets the camera down on a tripod where the lens is, or picks it back up (the tripod buttons of the camera pages).
---`on`: nil = toggle.
---Returns `on` (the camera stands on the tripod now).
exports("CameraTripod",
    ---@param on? boolean
    ---@return boolean
    function(on)
        if cam.active and tripodCfg.active then setTripod(on) end
        return tripod ~= nil
    end)

local stickPressUntil = 0

---Selfie stick of the front lens (the stick buttons of the camera pages): each press makes it one step longer,
---after the longest it is put away.
---`level`: 0..3, nil = next step.
---Returns `level` (the stick has now (0 = none)).
exports("CameraStick",
    ---@param level? integer
    ---@return integer
    function(level)
        local allowed = cam.active and cam.front and not tripod and not cache.vehicle and stickEnabled()
        if type(level) ~= "number" then level = allowed and (stick + 1) % (STICK_LEVELS + 1) or 0 end
        level = math.max(0, math.min(STICK_LEVELS, math.floor(level)))
        -- putting it away always works; each press rebuilds networked props, so presses are spaced
        local now = GetGameTimer()
        if (level > 0 and not allowed) or now < stickPressUntil then return stick end
        stickPressUntil = now + 250
        setStick(level)
        return stick
    end)

---The phone resource that draws the selfie stick with its phone prop says so (false when it stops drawing it).
exports("CameraStickSupport",
    ---@param on boolean
    function(on)
        local invoker = GetInvokingResource()
        if on == true then
            stickHost = invoker
        elseif invoker == stickHost then
            stickHost = false
            setStick(0)
        end
    end)

AddEventHandler("onResourceStop", function(resource)
    if resource == stickHost then
        stickHost = false
        setStick(0)
    end
end)

---The phone prop the front lens sits on (false = none, the hand bone is used).
exports("CameraAnchor",
    ---@param entity number|false
    function(entity)
        if lockedAnchor then return end
        cam.anchor = type(entity) == "number" and entity ~= 0 and entity or false
    end)

---The lens tool of the admin panel holds its preview phone as the anchor (false lets go).
---@param entity number|false
function PhoneLibCameraLockAnchor(entity)
    lockedAnchor = entity
    cam.anchor = entity
end

---@param on boolean
local function mouseLook(on)
    cam.mouseLook = on == true
end
exports("CameraMouseLook", mouseLook)

---@return { active: boolean, front: boolean, tripod: boolean, tripodEnabled: boolean, stick: integer, stickEnabled: boolean }
local function state()
    return { active = cam.active, front = cam.front, tripod = tripod ~= nil, tripodEnabled = tripodCfg.active, stick = stick, stickEnabled = stickEnabled() }
end
exports("CameraState", state)

---The camera for code of this resource (the admin's lens tools), without going through its own exports.
PhoneLibCamera = { start = start, stop = stop, flip = flip, mouseLook = mouseLook, state = state }
---@alias PhoneLibCameraApi typeof PhoneLibCamera

AddEventHandler("onResourceStop", function(resource)
    if resource == cache.resource then stop() end
end)
