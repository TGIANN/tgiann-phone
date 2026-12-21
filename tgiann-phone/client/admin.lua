-- Buttons of the phone admin panel: each asks the server, which checks the admin again and answers { ok, msgKey }.

AdminPanel.OnAction("billingRunTaxes", function()
    return lib.callback.await("tgiann-phone:admin:billingRunTaxes", false)
end)

AdminPanel.OnAction("billingLogoApprove",
    ---@param data PhoneAdminActionData
    function(data)
        return lib.callback.await("tgiann-phone:admin:billingLogo", false, data.key, true)
    end)

AdminPanel.OnAction("billingLogoReject",
    ---@param data PhoneAdminActionData
    function(data)
        return lib.callback.await("tgiann-phone:admin:billingLogo", false, data.key, false)
    end)

-- People: the person is the open record (its key is the citizen id), the number / account is the list row the
-- button sits in
---@param action string
---@param name string
local function peopleAction(action, name)
    AdminPanel.OnAction(action,
        ---@param data PhoneAdminActionData
        function(data)
            ---@type table<string, any>
            local values = type(data.values) == "table" and data.values or {}
            ---@type table<string, any>
            local row = type(values.row) == "table" and values.row or {}
            ---@type table<string, any>
            local form = type(values.form) == "table" and values.form or {}
            return lib.callback.await("tgiann-phone:admin:people", false, name, {
                citizenid = data.key,
                accountId = row.id,
                number = row.number,
                password = form.password,
                newNumber = form.newNumber,
            })
        end)
end

-- the password stays on the account card of this admin's panel only (not a toast that fades)
AdminPanel.OnAction("peopleRevealPassword",
    ---@param data PhoneAdminActionData
    function(data)
        ---@type table<string, any>
        local row = type(data.values) == "table" and type(data.values.row) == "table" and data.values.row or {}
        local result = lib.callback.await("tgiann-phone:admin:people", false, "revealPassword", { citizenid = data.key, accountId = row.id })
        if not result or not result.ok then return result end
        AdminPanel.ShowLookup("peoplePassword", data.key, { text = "UI_ADMIN_PEOPLE_PASSWORD_OF", args = { row.email or "", result.password }, tone = "info" })
        return { ok = true }
    end)

peopleAction("peopleGiveSim", "giveSim")
peopleAction("peopleCancelSim", "cancelSim")
peopleAction("peopleSetPassword", "setPassword")
peopleAction("peopleChangeNumber", "changeNumber")
peopleAction("peopleSignOut", "signOut")

-- a distance setting seen as a ring on the ground around the admin (TDrop, show phone nearby...)
-- the limits of each ring field (shared/admin/general.lua)
---@type table<string, number[]>
local RING_LIMITS = {
    ["tDrop.range"] = { 1, 50 },
    ["showPhoneNearby.range"] = { 0.5, 10 },
    ["calls.voice.speakerRadius"] = { 0.5, 15 },
    ["calls.voice.speakerSettings.fullVolumeDistance"] = { 0, 15 },
    ["calls.recording.radius"] = { 0.5, 30 },
    ["camera.voice.radius"] = { 1, 50 },
    ["voiceRecorder.radius"] = { 1, 30 },
    ["garage.valet.spawnDistanceMin"] = { 10, 200 },
    ["garage.valet.spawnDistanceMax"] = { 10, 200 },
    ["garage.remote.range"] = { 5, 150 },
}

---@param v vector3
---@param digits integer
---@return { x: number, y: number, z: number }
local function roundVec(v, digits)
    local round = AdminPanel.Tools.Round
    return { x = round(v.x, digits), y = round(v.y, digits), z = round(v.z, digits) }
end

---Phone in hand (Animations): the phone prop in the admin's hand in the reading pose, moved with the gizmo.
---`data`: data.value = the prop section.
---`open`: the unfolded phone.
---@param data PhoneAdminWorldEdit
---@param open boolean
---@return table|nil
local function editPhoneProp(data, open)
    if type(data.value) ~= "table" then return nil end
    ---@type PhoneAnimPropConfig
    local v = data.value
    local model = joaat(open and v.openModel or v.model)
    if not IsModelInCdimage(model) then return nil end
    local ped = cache.ped
    local dict, clip = config.animations.dicts.onFoot, config.animations.text.base
    lib.requestAnimDict(dict)
    lib.requestModel(model)
    FreezeEntityPosition(ped, true)
    TaskPlayAnim(ped, dict, clip, 8.0, 8.0, -1, 49, 0.0, false, false, false)
    local entity
    -- whatever fails in between, the admin is unfrozen and the preview phone is gone. The dict stays loaded: the
    -- phone animations use it too
    local ok, result = pcall(function()
        local tries = 0
        while not IsEntityPlayingAnim(ped, dict, clip, 3) and tries < 50 do
            Wait(10)
            tries = tries + 1
        end
        local o, r = open and v.openOffset or v.offset, open and v.openRotation or v.rotation
        local offset, rotation = vector3(o.x + 0.0, o.y + 0.0, o.z + 0.0), vector3(r.x + 0.0, r.y + 0.0, r.z + 0.0)
        local boneIndex = GetPedBoneIndex(ped, v.bone)
        local c = GetEntityCoords(ped)
        entity = CreateObject(model, c.x, c.y, c.z, false, false, false)
        SetModelAsNoLongerNeeded(model)
        SetEntityCollision(entity, false, false)
        AttachEntityToEntity(entity, ped, boneIndex, offset.x, offset.y, offset.z, rotation.x, rotation.y, rotation.z, true, true, false, false, 2, true)
        return AdminPanel.Tools.EditAttachment(entity, ped, boneIndex, offset, rotation, { anim = { ped = ped, dict = dict, clip = clip } })
    end)
    if entity and DoesEntityExist(entity) then DeleteEntity(entity) end
    StopAnimTask(ped, dict, clip, 2.0)
    FreezeEntityPosition(ped, false)
    if not ok then
        lib.print.error(result)
        return nil
    end
    if not result then return nil end
    local copy = lib.table.deepclone(v)
    copy[open and "openOffset" or "offset"] = roundVec(result.pos, 3)
    copy[open and "openRotation" or "rotation"] = roundVec(result.rot, 1)
    return copy
end

---Selfie stick (Animations): the stick at full length with the phone on it in the admin's hand, in the selfie pose,
---the handle moved with the gizmo (the same parts and spots as client/animations.lua).
---`data`: data.value = the prop section.
---@param data PhoneAdminWorldEdit
---@return table|nil
local function editStickProp(data)
    if type(data.value) ~= "table" then return nil end
    ---@type PhoneAnimPropConfig
    local v = data.value
    local models = { "tgiann_selfie_stick", "tgiann_selfie_stick_t2", "tgiann_selfie_stick_t3", "tgiann_selfie_stick_t4", v.model }
    for i, model in ipairs(models) do models[i] = joaat(model) end
    -- the stick parts come with tgiann-phone-assets (version checked), the phone model is the owner's choice
    if not IsModelInCdimage(models[#models]) then return nil end
    local ped = cache.ped
    local selfie = config.animations.selfie
    local dict, clip = selfie.dict, selfie.base
    lib.requestAnimDict(dict)
    for _, model in ipairs(models) do lib.requestModel(model) end
    FreezeEntityPosition(ped, true)
    TaskPlayAnim(ped, dict, clip, 8.0, 8.0, -1, 49, 0.0, false, false, false)
    ---@type number[]
    local entities = {}
    local ok, result = pcall(function()
        local tries = 0
        while not IsEntityPlayingAnim(ped, dict, clip, 3) and tries < 50 do
            Wait(10)
            tries = tries + 1
        end
        local c = GetEntityCoords(ped)
        for i, model in ipairs(models) do
            entities[i] = CreateObject(model, c.x, c.y, c.z, false, false, false)
            SetModelAsNoLongerNeeded(model)
            SetEntityCollision(entities[i], false, false)
        end
        local handle = entities[1]
        -- full length: the parts along the handle, the phone on the clamp of the last one
        local slide = { 0.25, 0.421, 0.566 }
        for i = 2, 4 do
            AttachEntityToEntity(entities[i], handle, 0, 0.0, slide[i - 1], 0.0, 0.0, 0.0, 0.0, false, false, false, false, 2, true)
        end
        AttachEntityToEntity(entities[5], handle, 0, 0.0, slide[3] + 0.1352, 0.1066, 0.0, 0.0, 0.0, false, false, false, false, 2, true)
        local o, r = v.stickOffset, v.stickRotation
        local offset, rotation = vector3(o.x + 0.0, o.y + 0.0, o.z + 0.0), vector3(r.x + 0.0, r.y + 0.0, r.z + 0.0)
        local boneIndex = GetPedBoneIndex(ped, v.bone)
        AttachEntityToEntity(handle, ped, boneIndex, offset.x, offset.y, offset.z, rotation.x, rotation.y, rotation.z, true, true, false, false, 2, true)
        return AdminPanel.Tools.EditAttachment(handle, ped, boneIndex, offset, rotation, { anim = { ped = ped, dict = dict, clip = clip } })
    end)
    for _, entity in ipairs(entities) do
        if DoesEntityExist(entity) then DeleteEntity(entity) end
    end
    StopAnimTask(ped, dict, clip, 2.0)
    FreezeEntityPosition(ped, false)
    if not ok then
        lib.print.error(result)
        return nil
    end
    if not result then return nil end
    local copy = lib.table.deepclone(v)
    copy.stickOffset = roundVec(result.pos, 3)
    copy.stickRotation = roundVec(result.rot, 1)
    return copy
end

AdminPanel.OnWorldEdit("phoneProp",
    ---@param data PhoneAdminWorldEdit
    function(data) return editPhoneProp(data, false) end)
AdminPanel.OnWorldEdit("stickProp", editStickProp)
AdminPanel.OnWorldEdit("phonePropOpen",
    ---@param data PhoneAdminWorldEdit
    function(data) return editPhoneProp(data, true) end)

-- the bone the phone sits on: every bone of the admin's character is a dot, click one
AdminPanel.OnWorldEdit("bone",
    ---@param data PhoneAdminWorldEdit
    function(data)
        local ped = cache.ped
        FreezeEntityPosition(ped, true)
        local bone = AdminPanel.Tools.PickBone(ped, data.value)
        FreezeEntityPosition(ped, false)
        return bone
    end)

AdminPanel.OnWorldEdit("ring",
    ---@param data PhoneAdminWorldEdit
    function(data)
        local ped = cache.ped
        local limits = RING_LIMITS[data.path] or { 0.5, 100 }
        local values = AdminPanel.Tools.EditRings(GetEntityCoords(ped), GetEntityHeading(ped), {
            { key = "d", label = t("UI_ADMIN_RING_LABEL"), min = limits[1], max = limits[2], color = { 54, 255, 159 } },
        }, { d = tonumber(data.value) or 5.0 })
        return values and AdminPanel.Tools.Round(values.d, 1) or nil
    end)
