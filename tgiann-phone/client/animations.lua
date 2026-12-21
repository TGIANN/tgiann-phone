---Phone in hand: a networked prop on the right hand and upper-body clips that follow the phone's use.
---Driven by the local tgiann-phone:hook:* events; a light watcher keeps the pose while something is wanted.

local cfg = config.animations

local LOOP_FLAG = 49
local HOLD_FLAG = 50
local EXIT_FLAG = 48
local FIGHT_WINDOW_MS = 3000
local FIGHT_STRIKES = 3
local YIELD_MS = 15000

---@type table<PhoneAnimState, string>
local POSTURE = { text = "text", typing = "text", speaker = "text", call = "call", selfie = "selfie", stick = "selfie", photo = "photo", landscape = "landscape" }

---Situation sets from the most specific to the plainest (config dicts keys).
---@type table<string, string[]>
local CONTEXT_CHAIN = {
    driverFirstPerson = { "driverFirstPerson", "driver", "onFoot" },
    driver = { "driver", "onFoot" },
    passenger = { "passenger", "onFoot" },
    firstPerson = { "firstPerson", "onFoot" },
    stealth = { "stealth", "onFoot" },
    female = { "female", "onFoot" },
    onFoot = { "onFoot" },
}
local FIRST_PERSON = 4

---@type table<number, boolean>
local hiddenClasses = {}

---Vehicle classes with no phone in hand (admin panel, Animations), built again after every edit there.
local function buildHiddenClasses()
    hiddenClasses = {}
    for _, class in ipairs(cfg.hideWhen.vehicleClasses or {}) do
        hiddenClasses[class] = true
    end
end
buildHiddenClasses()

local input = {
    open = false,
    typing = false,
    camera = false,
    front = true,
    tripod = false,
    -- Selfie stick length of the front lens (tgiann-phone-lib CameraStick), 0 = none
    stick = 0,
    call = nil --[[@as PhoneCallView?]],
    itemName = nil --[[@as string?]],
    vehicle = cache.vehicle,
    landscape = false,
    unfolded = false,
}

local current = {
    state = "none" --[[@as PhoneAnimState]],
    posture = "none",
    dict = nil --[[@as string?]],
    clip = nil --[[@as string?]],
    token = 0,
    busyUntil = 0,
}

local prop = {
    entity = nil --[[@as number?]],
    model = nil --[[@as string?]],
    token = 0,
    reported = false,
    -- the phone sits on the selfie stick instead of the hand
    onStick = false,
}

local STICK_HANDLE = "tgiann_selfie_stick"
local STICK_PARTS = { "tgiann_selfie_stick_t2", "tgiann_selfie_stick_t3", "tgiann_selfie_stick_t4" }
---Where each part sits along the handle (its +Y, meters) for every stick length, 0 = folded.
local STICK_SLIDE = {
    [0] = { 0.07, 0.09, 0.132 },
    { 0.07, 0.09, 0.235 },
    { 0.07, 0.241, 0.386 },
    { 0.25, 0.421, 0.566 },
}
---The phone on the clamp of the last part, from that part.
local STICK_PHONE = vector3(0.0, 0.1352, 0.1066)
local STICK_SLIDE_MS = 300
local STICK_SLIDE_STEPS = 10

---The selfie stick in the hand: the handle on the hand bone, the parts and the phone attached to the handle.
local stick = {
    handle = nil --[[@as number?]],
    parts = {} --[=[@as number[]]=],
    ---where the parts are now.
    at = nil --[=[@as number[]?]=],
    -- length the parts slide to
    level = 0,
    sliding = false,
    -- put away: it folds in first, then the phone goes back to the hand
    folding = false,
    -- raised (+) or lowered (-) at the grip by the camera's up / down look, degrees: where it is now and where the
    -- look wants it (tgiann-phone-lib); easeTilt moves one to the other every frame
    tilt = 0.0,
    tiltTarget = 0.0,
    easing = false,
}
---How fast the stick follows the look (per second, exponential): the look arrives in uneven steps.
local STICK_TILT_SPEED = 14.0

local fight = { strikes = 0, lastApply = 0, yieldUntil = 0 }

---Selfie poses (tgiann-phone-assets tgiann_selfie_poses.ycd): the free hand, the face turned to the lens. Each pose also
---has <pose>_stick on the selfie-stick hold, and "stick" is the hold alone. On foot only, and not while another script
---set the selfie pose (setPoses). The choice is kept per player (resource KVP).
local POSE_DICT = "tgiann_selfie_poses"
local POSE_KVP = "selfiePose"
local SELFIE_POSES = {
    "peace", "thumbs_up", "wave", "heart", "kiss", "finger_heart", "ok", "rock", "point", "point_up", "frame",
    "call_me", "shush", "chin", "cute", "cover_mouth", "facepalm", "laugh", "shrug", "salute", "flex", "fist_pump",
    "behind_head", "eye_peace", "cool",
}
---@type table<string, boolean>
local isSelfiePose = {}
for _, name in ipairs(SELFIE_POSES) do isSelfiePose[name] = true end
---@type string|false
local selfiePose = isSelfiePose[GetResourceKvpString(POSE_KVP) or ""] and GetResourceKvpString(POSE_KVP) or false

PhoneAnimations = {}

---Phone prop in the player's hand, nil while there is none.
---@return number?
function PhoneAnimations.propEntity()
    local entity = prop.entity
    return entity and DoesEntityExist(entity) and entity or nil
end
local watching = false

---@type table<string, boolean>
local loadedDicts = {}
---@type table<string, number>
local clipLength = {}

-- dict -> game time before which a failed dict is not requested again
---@type table<string, integer>
local failedDicts = {}

---`timeout`: ms, ox_lib's default (30 s) when nil.
---@param dict string
---@param timeout? number
---@return boolean
local function loadDict(dict, timeout)
    if loadedDicts[dict] then return true end
    if (failedDicts[dict] or 0) > GetGameTimer() then return false end
    if not DoesAnimDictExist(dict) then return false end
    -- lib.requestAnimDict throws after its timeout: the watcher thread calling this would die. A failed dict waits a
    -- minute, or every watcher pass would block for the whole timeout
    if not pcall(lib.requestAnimDict, dict, timeout) then
        failedDicts[dict] = GetGameTimer() + 60000
        return false
    end
    loadedDicts[dict] = true
    return true
end

local function releaseDicts()
    for dict in pairs(loadedDicts) do
        RemoveAnimDict(dict)
    end
    loadedDicts = {}
end

---Returns `ms` (0 when the clip is missing).
---@param dict string
---@param clip string|false|nil
---@return number
local function clipMs(dict, clip)
    if not clip then return 0 end
    local key = dict .. "/" .. clip
    local length = clipLength[key]
    if length == nil then
        length = math.floor((GetAnimDuration(dict, clip) or 0.0) * 1000)
        clipLength[key] = length
    end
    return length
end

---The player's situation, picks the animation set.
---@return string
local function situation()
    local ped = cache.ped
    local vehicle = input.vehicle
    if vehicle then
        if GetPedInVehicleSeat(vehicle, -1) ~= ped then return "passenger" end
        return GetFollowVehicleCamViewMode() == FIRST_PERSON and "driverFirstPerson" or "driver"
    end
    if GetFollowPedCamViewMode() == FIRST_PERSON then return "firstPerson" end
    if GetPedStealthMovement(ped) then return "stealth" end
    if not IsPedMale(ped) then return "female" end
    return "onFoot"
end

---@param dict string?
---@param clip string|false|nil
---@return boolean
local function hasClip(dict, clip)
    return dict ~= nil and clip and loadDict(dict) and clipMs(dict, clip) > 0 or false
end

---Sets to look in for a pose, level by level from the situation's own to the plainest.
---A pose with a fixed dict (selfie) has just that one.
---@param set PhoneAnimPoseConfig?
---@return string[][]
local function levelsOf(set)
    local own = set and set.dict
    if type(own) == "string" then return { { own } } end
    local levels = {}
    for _, key in ipairs(CONTEXT_CHAIN[situation()]) do
        local level = {}
        if type(own) == "table" and own[key] then level[#level + 1] = own[key] end
        if cfg.dicts[key] then level[#level + 1] = cfg.dicts[key] end
        levels[#levels + 1] = level
    end
    return levels
end

---Pose tables another script set (lb-phone compat SetAnimations) until resetPoses. Kept apart from config.animations:
---the panel refills that table in place and would overwrite them, and a reset would bring back a stale copy.
---@type table<string, PhoneAnimPoseConfig>
local overrides = {}

---@param key string
---@return PhoneAnimPoseConfig
local function pose(key)
    return overrides[key] or cfg[key]
end

---The chosen selfie pose's clip for a selfie state, nil for the panel's own selfie pose. The stick always holds the
---stick ("stick" without a pose), the panel's selfie arm does not point it at the face. nil with an assets resource
---from before the poses (the dict is missing) too: the stock clip plays.
---@param state PhoneAnimState
---@return string?
local function selfiePoseClip(state)
    if (state ~= "selfie" and state ~= "stick") or input.vehicle or overrides.selfie then return nil end
    -- the first load waits: the pose is read after it, a pick made meanwhile wins
    if not loadDict(POSE_DICT, 3000) then return nil end
    local clip = state == "stick" and (selfiePose and selfiePose .. "_stick" or "stick") or selfiePose
    if clip and hasClip(POSE_DICT, clip) then return clip end
    return nil
end

---Looped clip of a state: its clip in the closest set that has it, else the reading pose of the same set.
---Returns `dict`, `clip`.
---@param state PhoneAnimState
---@return string?, string?
local function baseOf(state)
    local own = selfiePoseClip(state)
    if own then return POSE_DICT, own end
    local posture = POSTURE[state]
    local set = pose(state) or pose(posture)
    local clip = set.base or pose(posture).base
    for _, level in ipairs(levelsOf(set)) do
        for _, dict in ipairs(level) do
            if hasClip(dict, clip) then return dict, clip end
        end
        for _, dict in ipairs(level) do
            if hasClip(dict, pose("text").base) then return dict, pose("text").base end
        end
    end
    for _, level in ipairs(levelsOf(pose("text"))) do
        for _, dict in ipairs(level) do
            if hasClip(dict, pose("text").base) then return dict, pose("text").base end
        end
    end
    return nil, nil
end

---A step of a pose: "" (left empty in the panel) means no clip.
---@param clip any
---@return string|false
local function clipOf(clip)
    return type(clip) == "string" and clip ~= "" and clip or false
end

---`from`: posture.
---`to`: posture.
---Returns `posture` (whose set holds the clip), `clip`.
---@param from string
---@param to string
---@return string?, string|false|nil
local function transitionOf(from, to)
    if from == to then return nil, nil end
    if from == "none" then return to, clipOf(pose(to).enter) end
    if to == "none" then return from, clipOf(pose(from).exit) end
    if from == "text" then return to, clipOf(pose(to).fromText) end
    if to == "text" then return from, clipOf(pose(from).toText) end
    return nil, nil
end

---Set holding a transition clip, only in the situation's own sets (a standing clip would look wrong in a seat).
---@param posture string
---@param clip string|false|nil
---@return string?
local function transitionDict(posture, clip)
    local level = levelsOf(pose(posture))[1] or {}
    for _, dict in ipairs(level) do
        if hasClip(dict, clip) then return dict end
    end
    return nil
end

---@param view PhoneCallView
---@return table?
local function mySeat(view)
    for _, seat in ipairs(view.participants or {}) do
        if seat.number == view.me then return seat end
    end
end

---@return PhoneAnimState?
local function callPose()
    local view = input.call
    if not view then return nil end
    local status = view.status
    local talking = status == "active" or status == "voicemail" or (status == "ringing" and view.direction == "outgoing")
    if not talking then return nil end
    local seat = mySeat(view)
    if seat and seat.speaker then return "speaker" end
    if input.open and (view.video or (seat and seat.video)) then return "speaker" end
    return "call"
end

---@return PhoneAnimState
local function desiredState()
    if not cfg.active or Phone.isDead then return "none" end
    if input.camera and input.open then
        if input.tripod then return "none" end
        if input.front then
            return (input.stick > 0 or stick.folding) and cfg.prop.active and "stick" or "selfie"
        end
        return input.landscape and "landscape" or "photo"
    end
    if input.open and input.typing then return "typing" end
    local call = callPose()
    if call then return call end
    if input.open then return input.landscape and "landscape" or "text" end
    return "none"
end

---The phone has to leave the hand for now (pose comes back once this clears).
---@param ped number
---@return boolean
local function isHidden(ped)
    if GetGameTimer() < fight.yieldUntil then return true end
    if not Editable.canHoldPhone() then return true end
    local hide = cfg.hideWhen
    if input.vehicle then
        if not cfg.inVehicle or hiddenClasses[GetVehicleClass(input.vehicle)] then return true end
    end
    if hide.swimming and (IsPedSwimming(ped) or IsPedSwimmingUnderWater(ped)) then return true end
    if hide.ragdoll and (IsPedRagdoll(ped) or IsPedGettingUp(ped)) then return true end
    if hide.falling and (IsPedFalling(ped) or IsPedInParachuteFreeFall(ped) or GetPedParachuteState(ped) > 0) then return true end
    if hide.cuffed and IsPedCuffed(ped) then return true end
    if hide.aiming and IsPlayerFreeAiming(cache.playerId) then return true end
    if hide.scenario and IsPedUsingAnyScenario(ped) then return true end
    return false
end

---Short full-body moves that cancel upper-body clips: wait them out instead of replaying.
---@param ped number
---@return boolean
local function isBusyMoving(ped)
    return IsPedJumping(ped) or IsPedClimbing(ped) or IsPedVaulting(ped) or IsPedInCover(ped, false)
        or IsPedGettingIntoAVehicle(ped) or GetIsTaskActive(ped, 2)
end

---`netIds`: the phone first, then the stick parts it hangs on.
---@param netIds number[]|false
local function reportProp(netIds)
    if not netIds and not prop.reported then return end
    prop.reported = netIds ~= false
    TriggerServerEvent("tgiann-phone:animProp", netIds)
end

local function deleteStick()
    for _, part in ipairs(stick.parts) do
        if DoesEntityExist(part) then DeleteEntity(part) end
    end
    if stick.handle and DoesEntityExist(stick.handle) then DeleteEntity(stick.handle) end
    stick.handle = nil
    stick.parts = {}
    stick.at = nil
    stick.folding = false
end

local ZERO_PLACE = { x = 0.0, y = 0.0, z = 0.0 }

---Rotation order 2 angles (x pitch, y roll, z yaw: R = Rz * Rx * Ry) of `rotation` turned by `tilt` degrees about its
---own X axis, so the handle's +Y (the stick) swings up toward its +Z; tilt 0 gives `rotation` back.
---@param rotation { x: number, y: number, z: number }
---@param tilt number
---@return vector3
local function tiltedRotation(rotation, tilt)
    if tilt == 0.0 then return vector3(rotation.x + 0.0, rotation.y + 0.0, rotation.z + 0.0) end
    local x, y, z, t = math.rad(rotation.x), math.rad(rotation.y), math.rad(rotation.z), math.rad(tilt)
    local cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    local right = vector3(cz * cy - sz * sx * sy, sz * cy + cz * sx * sy, -cx * sy)
    local fwd = vector3(-sz * cx, cz * cx, sx)
    local up = vector3(cz * sy + sz * sx * cy, sz * sy - cz * sx * cy, cx * cy)
    local ct, st = math.cos(t), math.sin(t)
    fwd, up = fwd * ct + up * st, up * ct - fwd * st
    local pitch = math.deg(math.asin(math.max(-1.0, math.min(1.0, fwd.z))))
    -- straight up or down: yaw and roll fold into one angle, read it from the right axis (it does not tilt)
    if math.abs(fwd.z) > 0.99999 then return vector3(pitch, 0.0, math.deg(math.atan(right.y, right.x))) end
    return vector3(pitch, math.deg(math.atan(-right.z, up.z)), math.deg(math.atan(-fwd.x, fwd.y)))
end

---The stick's handle on the hand bone, at the panel's offset and rotation plus the tilt.
local function attachHandle()
    local ped = cache.ped
    -- saves from before the stick have no stick placement
    local offset = cfg.prop.stickOffset or ZERO_PLACE
    local rotation = tiltedRotation(cfg.prop.stickRotation or ZERO_PLACE, stick.tilt)
    AttachEntityToEntity(stick.handle, ped, GetPedBoneIndex(ped, cfg.prop.bone), offset.x, offset.y, offset.z, rotation.x, rotation.y, rotation.z, true, true, false, false, 2, true)
end

---Moves the stick toward stick.tiltTarget every frame until it is there; one thread follows the latest target.
local function easeTilt()
    if stick.easing then return end
    stick.easing = true
    CreateThread(function()
        while stick.tilt ~= stick.tiltTarget do
            local diff = stick.tiltTarget - stick.tilt
            if math.abs(diff) < 0.05 then
                stick.tilt = stick.tiltTarget
            else
                stick.tilt = stick.tilt + diff * math.min(1.0, GetFrameTime() * STICK_TILT_SPEED)
            end
            if stick.handle and DoesEntityExist(stick.handle) then attachHandle() end
            Wait(0)
        end
        stick.easing = false
    end)
end

local function deleteProp()
    prop.token = prop.token + 1
    local entity = prop.entity
    prop.entity = nil
    prop.model = nil
    prop.onStick = false
    if entity and DoesEntityExist(entity) then
        DetachEntity(entity, true, false)
        DeleteEntity(entity)
    end
    deleteStick()
    reportProp(false)
end

---@return string
local function propModel()
    if input.itemName then
        for _, row in ipairs(cfg.prop.itemModels or {}) do
            if row.item == input.itemName then return row.model end
        end
    end
    return input.unfolded and cfg.prop.openModel or cfg.prop.model
end

---The parts and the phone at these spots along the handle.
---@param at number[]
local function placeStick(at)
    stick.at = at
    local handle = stick.handle --@as number
    for i, part in ipairs(stick.parts) do
        AttachEntityToEntity(part, handle, 0, 0.0, at[i], 0.0, 0.0, 0.0, 0.0, false, false, false, false, 2, true)
    end
    if prop.entity then
        AttachEntityToEntity(prop.entity, handle, 0, STICK_PHONE.x, at[#at] + STICK_PHONE.y, STICK_PHONE.z, 0.0, 0.0, 0.0, false, false, false, false, 2, true)
    end
end

local evaluate

---Slides the parts to stick.level; one thread follows the latest level until it gets there.
local function slideStick()
    if stick.sliding or not stick.handle then return end
    stick.sliding = true
    CreateThread(function()
        while stick.handle and stick.at do
            local from, target = stick.at, stick.level
            local to = STICK_SLIDE[target]
            if from[1] == to[1] and from[2] == to[2] and from[3] == to[3] then break end
            for step = 1, STICK_SLIDE_STEPS do
                if target ~= stick.level or not stick.handle then break end
                local k = step / STICK_SLIDE_STEPS
                -- the last step lands exactly on the target, a float lerp may miss it and start another pass
                placeStick(step == STICK_SLIDE_STEPS and to or { from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k, from[3] + (to[3] - from[3]) * k })
                Wait(STICK_SLIDE_MS // STICK_SLIDE_STEPS)
            end
        end
        stick.sliding = false
        if stick.folding and stick.level == 0 then
            stick.folding = false
            evaluate()
        end
    end)
end

---Returns `entity` (0 when it could not be made).
---@param hash number
---@return number
local function makeProp(hash)
    local coords = GetEntityCoords(cache.ped)
    local entity = CreateObject(hash, coords.x, coords.y, coords.z, true, true, false)
    SetModelAsNoLongerNeeded(hash)
    if entity ~= 0 then SetEntityCollision(entity, false, false) end
    return entity
end

---@return boolean
local function propReady()
    return prop.entity ~= nil and DoesEntityExist(prop.entity) and prop.model == propModel() and prop.onStick == (current.state == "stick")
end

---Creates (or swaps) the hand prop, or the selfie stick with the phone on it; yields while the models load.
local function ensureProp()
    if not cfg.prop.active then return end
    if propReady() then return end
    deleteProp()
    local model = propModel()
    local onStick = current.state == "stick"
    local hash = (type(model) == "string" and joaat(model) or model) --@as number
    if not IsModelInCdimage(hash) then return end
    ---@type number[]
    local stickHashes = {}
    if onStick then
        stickHashes[1] = joaat(STICK_HANDLE)
        for i, name in ipairs(STICK_PARTS) do stickHashes[i + 1] = joaat(name) end
    end
    local token = prop.token
    -- lib.requestModel throws after its timeout: the caller (the go thread or the watcher) must not die with it
    local loaded = pcall(function()
        lib.requestModel(hash)
        for _, stickHash in ipairs(stickHashes) do lib.requestModel(stickHash) end
    end)
    if not loaded or token ~= prop.token or current.posture == "none" or onStick ~= (current.state == "stick") then
        SetModelAsNoLongerNeeded(hash)
        for _, stickHash in ipairs(stickHashes) do SetModelAsNoLongerNeeded(stickHash) end
        return
    end

    local ped = cache.ped
    local entity = makeProp(hash)
    if entity == 0 then return end
    prop.entity = entity
    prop.model = model
    prop.onStick = onStick
    ---@type integer[]
    local netIds = {}
    local boneIndex = GetPedBoneIndex(ped, cfg.prop.bone)
    if onStick then
        stick.handle = makeProp(stickHashes[1])
        for i = 2, #stickHashes do stick.parts[i - 1] = makeProp(stickHashes[i]) end
        -- object pool full: no half stick with a phone floating where the ped stood
        if stick.handle == 0 or #stick.parts ~= #STICK_PARTS or lib.table.contains(stick.parts, 0) then
            deleteProp()
            return
        end
        attachHandle()
        placeStick(STICK_SLIDE[0])
        slideStick()
    else
        local unfolded = model == cfg.prop.openModel
        local offset, rotation = unfolded and cfg.prop.openOffset or cfg.prop.offset, unfolded and cfg.prop.openRotation or cfg.prop.rotation
        AttachEntityToEntity(entity, ped, boneIndex, offset.x, offset.y, offset.z, rotation.x, rotation.y, rotation.z, true, true, false, false, 2, true)
    end
    for _, part in ipairs({ entity, stick.handle, table.unpack(stick.parts) }) do
        if part and part ~= 0 and NetworkGetEntityIsNetworked(part) then netIds[#netIds + 1] = ObjToNet(part) end
    end
    if #netIds > 0 then reportProp(netIds) end
end

---@param dict string
---@param clip string
---@param flag number
local function play(dict, clip, flag)
    TaskPlayAnim(cache.ped, dict, clip, cfg.blend, cfg.blend, -1, flag, 0.0, false, false, false)
    current.dict = dict
    current.clip = clip
end

local function stopClip()
    if current.dict and current.clip then
        StopAnimTask(cache.ped, current.dict, current.clip, cfg.blend)
    end
    current.dict = nil
    current.clip = nil
end

---Drops everything at once (death, hidden, logout): no exit clip.
local function stopNow()
    current.token = current.token + 1
    current.state = "none"
    current.posture = "none"
    current.busyUntil = 0
    stopClip()
    deleteProp()
    releaseDicts()
end

local startWatch

---@param target PhoneAnimState
local function go(target)
    local from = current.posture
    local to = POSTURE[target] or "none"
    if from == to and to ~= "none" and GetGameTimer() < current.busyUntil then
        current.state = target
        return
    end
    current.token = current.token + 1
    local token = current.token
    current.state = target
    current.posture = to
    current.busyUntil = math.huge

    CreateThread(function()
        local transPosture, transClip = transitionOf(from, to)
        local transDict = transPosture and transitionDict(transPosture, transClip)
        local transMs = transDict and clipMs(transDict, transClip) or 0
        if token ~= current.token then return end

        if to == "none" then
            if transDict and transClip and transMs > 0 then
                play(transDict, transClip, EXIT_FLAG)
                Wait(transMs)
                if token ~= current.token then return end
            else
                stopClip()
            end
            current.busyUntil = 0
            current.dict = nil
            current.clip = nil
            deleteProp()
            releaseDicts()
            return
        end

        ensureProp()
        if token ~= current.token then return end

        if transDict and transClip and transMs > 0 then
            play(transDict, transClip, HOLD_FLAG)
            current.busyUntil = GetGameTimer() + transMs
            Wait(math.max(0, transMs - 150))
            if token ~= current.token then return end
        end

        local dict, clip = baseOf(current.state)
        if token ~= current.token then return end
        if not (dict and clip) then
            stopClip()
        elseif dict ~= current.dict or clip ~= current.clip or not IsEntityPlayingAnim(cache.ped, dict, clip, 3) then
            play(dict, clip, LOOP_FLAG)
        end
        current.busyUntil = 0
        startWatch()
    end)
end

evaluate = function()
    local target = desiredState()
    local hard = Phone.isDead
    if target ~= "none" then
        startWatch()
        if isHidden(cache.ped) then
            target = "none"
            hard = true
        end
    end
    if target == current.state then return end
    if target == "none" and hard then
        stopNow()
    else
        go(target)
    end
end

---Something stopped the pose: replay it, unless another script keeps taking the ped (then step aside for a while).
local function refresh()
    if current.state == "none" or GetGameTimer() < current.busyUntil then return end
    local ped = cache.ped
    if isBusyMoving(ped) then return end
    local token = current.token

    if cfg.prop.active and not propReady() then
        ensureProp()
        if token ~= current.token then return end
    end

    local dict, clip = baseOf(current.state)
    if token ~= current.token or not dict or not clip then return end
    if dict == current.dict and clip == current.clip and IsEntityPlayingAnim(ped, dict, clip, 3) then return end

    if dict == current.dict and clip == current.clip then
        local now = GetGameTimer()
        fight.strikes = now - fight.lastApply <= FIGHT_WINDOW_MS and fight.strikes + 1 or 1
        fight.lastApply = now
        if fight.strikes >= FIGHT_STRIKES then
            fight.strikes = 0
            fight.yieldUntil = now + YIELD_MS
            stopNow()
            return
        end
    end
    play(dict, clip, LOOP_FLAG)
end

---Plays other pose tables (text, call, selfie, photo...) instead of the panel's until resetPoses.
---@param poses table<string, PhoneAnimPoseConfig>
function PhoneAnimations.setPoses(poses)
    for key, value in pairs(poses) do
        if cfg[key] ~= nil then overrides[key] = value end
    end
    refresh()
    PhoneCamera.refreshButtons() -- the pose button is hidden while another script sets the selfie pose
end

function PhoneAnimations.resetPoses()
    overrides = {}
    refresh()
    PhoneCamera.refreshButtons()
end

---Returns `available` (the assets resource has the poses, the phone in hand plays animations and no other script), `poses`, `current`.
---set the selfie pose
---@return boolean, string[], string|false
function PhoneAnimations.selfiePoses()
    return cfg.active == true and not overrides.selfie and DoesAnimDictExist(POSE_DICT), SELFIE_POSES, selfiePose
end

---Picks the selfie pose (false / unknown = the panel's own); a selfie in progress switches to it at once.
---@param name any
---@return string|false
function PhoneAnimations.setSelfiePose(name)
    selfiePose = isSelfiePose[name] and name or false
    if selfiePose then
        SetResourceKvp(POSE_KVP, selfiePose)
    else
        DeleteResourceKvp(POSE_KVP)
    end
    if current.state == "selfie" or current.state == "stick" then CreateThread(refresh) end
    return selfiePose
end

startWatch = function()
    if watching then return end
    watching = true
    CreateThread(function()
        while desiredState() ~= "none" or current.state ~= "none" do
            Wait(cfg.checkInterval)
            evaluate()
            refresh()
        end
        watching = false
    end)
end

local function resetInput()
    input.open = false
    input.typing = false
    input.camera = false
    input.front = true
    input.tripod = false
    input.stick = 0
    input.call = nil
    input.landscape = false
end

AddEventHandler("tgiann-phone:hook:visibility", function(isOpen)
    input.open = isOpen == true
    if not input.open then
        input.typing = false
        input.camera = false
    end
    evaluate()
end)

AddEventHandler("tgiann-phone:hook:landscape", function(landscape)
    input.landscape = landscape == true
    evaluate()
end)

AddEventHandler("tgiann-phone:hook:fold", function(unfolded)
    input.unfolded = unfolded == true
    if prop.entity and current.posture ~= "none" then CreateThread(ensureProp) end
end)

AddEventHandler("tgiann-phone:hook:typing", function(focused)
    input.typing = focused == true and input.open
    evaluate()
end)

AddEventHandler("tgiann-phone:hook:callState", function(view)
    local ended = type(view) ~= "table" or view.status == "ended"
    input.call = not ended and view or nil
    evaluate()
end)

AddEventHandler("tgiann-phone:hook:cameraToggled", function(active)
    input.camera = active == true
    input.front = PhoneCamera.front ~= false
    evaluate()
end)

AddEventHandler("tgiann-phone:hook:cameraTripod", function(tripod)
    input.tripod = tripod == true
    evaluate()
end)

AddEventHandler("tgiann-phone:hook:cameraStick", function(level)
    level = math.max(0, math.min(#STICK_SLIDE, math.tointeger(level) or 0))
    local wasOut = input.stick > 0
    input.stick = level
    stick.level = level
    -- putting it away (also by a lens swap or the tripod) straightens it
    if level == 0 and stick.tiltTarget ~= 0.0 then
        stick.tiltTarget = 0.0
        easeTilt()
    end
    if level == 0 and wasOut and stick.handle then
        -- folds in on the stick first, slideStick then puts the phone back in the hand
        stick.folding = true
        slideStick()
        return
    end
    stick.folding = false
    if stick.handle then slideStick() end
    evaluate()
end)

AddEventHandler("tgiann-phone-lib:cameraStickTilt", function(degrees)
    stick.tiltTarget = math.max(-90.0, math.min(90.0, tonumber(degrees) or 0.0))
    easeTilt()
end)

AddEventHandler("tgiann-phone:hook:cameraLens", function(front)
    input.front = front ~= false
    evaluate()
end)

AddEventHandler("tgiann-phone:hook:phoneState", function(payload)
    if type(payload) ~= "table" then return end
    local itemName = type(payload.itemName) == "string" and payload.itemName or nil
    if itemName == input.itemName then return end
    input.itemName = itemName
    if prop.entity and current.posture ~= "none" then CreateThread(ensureProp) end
end)

AddEventHandler("tgiann-phone:deadChanged", function()
    evaluate()
end)

OnPlayerLogout(function()
    resetInput()
    stopNow()
end)

lib.onCache("vehicle", function(vehicle)
    input.vehicle = vehicle
    evaluate()
    if current.state ~= "none" then CreateThread(refresh) end
end)

lib.onCache("ped", function()
    if current.state == "none" then return end
    stopNow()
    SetTimeout(0, evaluate)
end)

AddEventHandler("onResourceStop", function(resourceName)
    if resourceName ~= cache.resource then return end
    stopNow()
end)

AdminPanel.OnReady(buildHiddenClasses)

-- a panel edit (Animations) shows on a phone in hand at once: new prop, pose or rules. The prop is made again only
-- when its own settings changed, not for every pose or hiding rule edit
local lastProp = json.encode(cfg.prop)
AdminPanel.OnChange("animations", nil, function()
    buildHiddenClasses()
    local propNow = json.encode(cfg.prop)
    local propChanged = propNow ~= lastProp
    lastProp = propNow
    if current.state == "none" then return end
    if propChanged then deleteProp() end
    evaluate()
    CreateThread(refresh)
end)
