---World tools of the phone admin panel's camera tab (shared/admin/settings.lua) and the "waiting work" notice trigger.

local LEFT, RIGHT, UP, DOWN = 174, 175, 172, 173
local FAST, SLOW = 21, 36
local CONFIRM, CANCEL = 191, 194
local PREVIEW_PHONE = "prop_npc_phone_02"
local HAND_BONE = 28422

local playerLoaded = false

OnPlayerLoaded(function()
    if playerLoaded then return end
    playerLoaded = true
    TriggerServerEvent("tgiann-phone-lib:admin:playerLoaded")
end)

---The data spec of a camera setting (min / max come from the panel schema, so the tool and the field agree).
---`path`: keys under the camera section.
---@param path string[]
---@return { min: number, max: number }
local function specOf(path)
    local sections = PhoneLibPanel.files.settings.sections
    local spec = sections and sections.camera
    for _, key in ipairs(path) do spec = spec and spec.fields and spec.fields[key] end
    assert(spec and spec.min and spec.max, "camera setting without a range: " .. table.concat(path, "."))
    return { min = spec.min, max = spec.max }
end

---@class (exact) PhoneLibTuneValue
---@field key string
---@field label string already translated
---@field min number
---@field max number
---@field speed number change per second while the key is held
---@field decimals integer
---@field unit string

---`mouse`: the mouse turns the view.
---@param list PhoneLibTuneValue[]
---@param v table<string, number>
---@param selected integer
---@param mouse boolean
---@return table[]
local function rows(list, v, selected, mouse)
    local lang = AdminPanel.Tools.Lang()
    local out = { { icon = { "arrowLeftKey", "arrowRightKey" }, label = t("UI_ADMIN_LIB_TOOL_PICK") } }
    for i, item in ipairs(list) do
        out[#out + 1] = { label = ("%s%s: %." .. item.decimals .. "f %s"):format(i == selected and "> " or "", item.label, v[item.key], item.unit), style = i == selected and "title" or "hint" }
    end
    out[#out + 1] = { icon = { "arrowUpKey", "arrowDownKey" }, label = t("UI_ADMIN_LIB_TOOL_CHANGE") }
    out[#out + 1] = { icon = { "shiftKey", "ctrlKey" }, label = lang.ADMIN_TOOL_SPEED }
    if mouse then out[#out + 1] = { label = t("UI_ADMIN_LIB_TOOL_MOUSE"), style = "hint" } end
    out[#out + 1] = { icon = "enterKey", label = lang.ADMIN_TOOL_SAVE }
    out[#out + 1] = { icon = "backspaceKey", label = lang.ADMIN_TOOL_CANCEL }
    return out
end

---Left / right picks a value, up / down changes it (shift / ctrl faster / slower); onChange shows the draft at once.
---Returns the values, nil when cancelled.
---`opts`: frame runs every frame (a preview drawn by the tool); mouse = the mouse turns the view.
---@param list PhoneLibTuneValue[]
---@param values table<string, number>
---@param onChange fun(values: table<string, number>)
---@param opts { frame?: fun(), mouse?: boolean }
---@return table<string, number>|nil
local function tune(list, values, onChange, opts)
    ---@type table<string, number>, table<string, number>
    local v, raw = {}, {}
    for _, item in ipairs(list) do
        local n = math.max(item.min, math.min(item.max, tonumber(values[item.key]) or item.min)) + 0.0
        v[item.key], raw[item.key] = n, n
    end
    onChange(v)
    local selected, lastHelp = 1, 0
    tgiLibExports:OpenKeyHelpMenu(rows(list, v, selected, opts.mouse == true))
    local result
    while true do
        DisableAllControlActions(0)
        HideHudAndRadarThisFrame()
        if IsDisabledControlJustPressed(0, CONFIRM) then
            result = v
            break
        end
        if IsDisabledControlJustPressed(0, CANCEL) then break end
        local changed = false
        if IsDisabledControlJustPressed(0, LEFT) then
            selected = selected == 1 and #list or selected - 1
            changed = true
        elseif IsDisabledControlJustPressed(0, RIGHT) then
            selected = selected == #list and 1 or selected + 1
            changed = true
        end
        local dir = (IsDisabledControlPressed(0, UP) and 1 or 0) - (IsDisabledControlPressed(0, DOWN) and 1 or 0)
        if dir ~= 0 then
            local item = list[selected]
            local mult = IsDisabledControlPressed(0, FAST) and 4.0 or IsDisabledControlPressed(0, SLOW) and 0.2 or 1.0
            -- the unrounded value keeps the small per frame steps, the shown one is rounded
            raw[item.key] = math.max(item.min, math.min(item.max, raw[item.key] + dir * item.speed * mult * GetFrameTime()))
            v[item.key] = AdminPanel.Tools.Round(raw[item.key], item.decimals)
            onChange(v)
            changed = true
        end
        if opts.frame then opts.frame() end
        if changed and GetGameTimer() - lastHelp > 120 then
            lastHelp = GetGameTimer()
            tgiLibExports:OpenKeyHelpMenu(rows(list, v, selected, opts.mouse == true))
        end
        Wait(0)
    end
    tgiLibExports:CloseKeyHelpMenu()
    return result
end

---@param lensName "front"|"back"
---@param key string
---@param label string
---@param speed number
---@param decimals integer
---@param unit? string
---@return PhoneLibTuneValue
local function lensValue(lensName, key, label, speed, decimals, unit)
    local spec = specOf({ "lens", lensName, key })
    return { key = key, label = t(label), min = spec.min, max = spec.max, speed = speed, decimals = decimals, unit = unit or "m" }
end

local LENS_VALUES = {
    front = {
        lensValue("front", "lift", "UI_ADMIN_LIB_CAM_LIFT", 0.15, 2),
        lensValue("front", "pull", "UI_ADMIN_LIB_CAM_PULL", 0.15, 2),
        lensValue("front", "side", "UI_ADMIN_LIB_CAM_SIDE", 0.15, 2),
        lensValue("front", "aimHeight", "UI_ADMIN_LIB_CAM_AIM_HEIGHT", 0.15, 2),
    },
    back = {
        lensValue("back", "forward", "UI_ADMIN_LIB_CAM_FORWARD", 0.3, 2),
        lensValue("back", "height", "UI_ADMIN_LIB_CAM_HEIGHT", 0.3, 2),
        lensValue("back", "side", "UI_ADMIN_LIB_CAM_SIDE", 0.3, 2),
        lensValue("back", "aimDistance", "UI_ADMIN_LIB_CAM_AIM_DISTANCE", 2.0, 1),
    },
}

---The real phone camera of this lib on the admin, with the draft lens values: the mouse turns the view.
---`data`: data.value = the lens section.
---@param lensName "front"|"back"
---@param data PhoneAdminWorldEdit
---@return table|nil
local function editLens(lensName, data)
    local value = data.value
    if type(value) ~= "table" then return nil end
    local state = PhoneLibCamera.state()
    if state.active then return nil end
    local lens = config.camera.lens
    ---@type table<string, any>
    local live = lensName == "front" and lens.front or lens.back
    ---@type table<string, any>
    local saved = lib.table.deepclone(live)

    local prop
    -- everything that can fail runs inside: the camera, the phone and the anchor are always cleaned up below
    local ok, result = pcall(function()
        if lensName == "front" then
            -- the front lens sits at the phone in the hand: a phone stands in for the phone resource's own
            local hash = lib.requestModel(PREVIEW_PHONE)
            local coords = GetEntityCoords(cache.ped)
            prop = CreateObject(hash, coords.x, coords.y, coords.z, false, false, false)
            SetModelAsNoLongerNeeded(hash)
            AttachEntityToEntity(prop, cache.ped, GetPedBoneIndex(cache.ped, HAND_BONE), 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, true, true, false, true, 1, true)
            PhoneLibCameraLockAnchor(prop)
        end
        PhoneLibCamera.start({ selfieAnim = lensName == "front" })
        if lensName == "back" then PhoneLibCamera.flip() end
        PhoneLibCamera.mouseLook(true)
        return tune(LENS_VALUES[lensName], value, function(v)
            for key, n in pairs(v) do live[key] = n end
        end, { mouse = true })
    end)

    PhoneLibCamera.mouseLook(false)
    PhoneLibCamera.stop()
    PhoneLibCameraLockAnchor(false)
    if prop and DoesEntityExist(prop) then DeleteEntity(prop) end
    -- the saved value comes back from the server as a panel edit; until then the old one stays
    for key, n in pairs(saved) do
        if type(n) ~= "table" then live[key] = n end
    end
    if not ok then
        lib.print.error(result)
        return nil
    end
    if not result then return nil end
    local out = lib.table.deepclone(value)
    for key, n in pairs(result) do out[key] = n end
    return out
end

AdminPanel.OnWorldEdit("lensFront",
    ---@param data PhoneAdminWorldEdit
    ---@return table?
    function(data) return editLens("front", data) end)
AdminPanel.OnWorldEdit("lensBack",
    ---@param data PhoneAdminWorldEdit
    ---@return table?
    function(data) return editLens("back", data) end)

---Tripod model: where it stands behind the lens and its turn, seen from the side with the lens spot marked.
AdminPanel.OnWorldEdit("tripodProp",
    ---@param data PhoneAdminWorldEdit
    ---@return any
    function(data)
        local value = data.value
        if type(value) ~= "table" or type(value.prop) ~= "string" or not IsModelInCdimage(value.prop) then return nil end
        local ped = cache.ped
        local heading = GetEntityHeading(ped)
        local rad = math.rad(heading)
        local fwd = vector3(-math.sin(rad), math.cos(rad), 0.0)
        local right = vector3(fwd.y, -fwd.x, 0.0)
        -- the lens stands 2 m in front of the admin, facing them, at chest height
        local lensAt = GetEntityCoords(ped) + fwd * 2.0 + vector3(0.0, 0.0, 0.4)
        local lensHeading = heading + 180.0
        local hash = lib.requestModel(value.prop)
        local prop = CreateObject(hash, lensAt.x, lensAt.y, lensAt.z, false, false, false)
        SetModelAsNoLongerNeeded(hash)
        FreezeEntityPosition(prop, true)
        SetEntityCollision(prop, false, false)

        local function place(v)
            -- the same placement as the real tripod (client/camera.lua spawnTripodProp): behind the lens, on the ground
            local lr = math.rad(lensHeading)
            local x = lensAt.x + math.sin(lr) * v.propBack
            local y = lensAt.y - math.cos(lr) * v.propBack
            local found, groundZ = GetGroundZFor_3dCoord(x, y, lensAt.z + 0.5, false)
            SetEntityCoords(prop, x, y, found and groundZ or lensAt.z - 1.5, false, false, false, false)
            SetEntityHeading(prop, lensHeading + v.propHeading)
            PlaceObjectOnGroundProperly(prop)
        end

        local cam = CreateCam("DEFAULT_SCRIPTED_CAMERA", false)
        local camAt = lensAt + right * 3.0 - fwd * 0.5 + vector3(0.0, 0.0, 0.6)
        SetCamCoord(cam, camAt.x, camAt.y, camAt.z)
        PointCamAtCoord(cam, lensAt.x, lensAt.y, lensAt.z - 0.4)
        SetCamActive(cam, true)
        RenderScriptCams(true, true, 400, true, true)

        local back, turn = specOf({ "tripod", "propBack" }), specOf({ "tripod", "propHeading" })
        local ok, result = pcall(tune, {
            { key = "propBack", label = t("UI_ADMIN_LIB_CAM_TRIPOD_BACK"), min = back.min, max = back.max, speed = 0.4, decimals = 2, unit = "m" },
            { key = "propHeading", label = t("UI_ADMIN_LIB_CAM_TRIPOD_HEADING"), min = turn.min, max = turn.max, speed = 60.0, decimals = 0, unit = "°" },
        }, value, place, { frame = function()
            -- the lens spot: the picture is taken from here
            DrawMarker(28, lensAt.x, lensAt.y, lensAt.z, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.08, 0.08, 0.08, 54, 255, 159, 220, false, false, 2, false, nil, nil, false)
        end })

        RenderScriptCams(false, true, 400, true, true)
        DestroyCam(cam, false)
        DeleteEntity(prop)
        if not ok then
            lib.print.error(result)
            return nil
        end
        if not result then return nil end
        local out = lib.table.deepclone(value)
        out.propBack, out.propHeading = result.propBack, result.propHeading
        return out
    end)

-- the bone the front lens sits on without a phone in the hand: every bone of the admin's character is a dot
AdminPanel.OnWorldEdit("bone",
    ---@param data PhoneAdminWorldEdit
    ---@return any
    function(data)
        local ped = cache.ped
        FreezeEntityPosition(ped, true)
        local bone = AdminPanel.Tools.PickBone(ped, data.value)
        FreezeEntityPosition(ped, false)
        return bone
    end)

AdminPanel.OnWorldEdit("ring",
    ---@param data PhoneAdminWorldEdit
    ---@return any
    function(data)
        local ped = cache.ped
        local spec = specOf({ "tripod", "maxDistance" })
        local values = AdminPanel.Tools.EditRings(GetEntityCoords(ped), GetEntityHeading(ped), {
            { key = "d", label = t("UI_ADMIN_LIB_CAM_TRIPOD_DISTANCE"), min = spec.min, max = spec.max, color = { 54, 255, 159 } },
        }, { d = tonumber(data.value) or 15.0 })
        return values and AdminPanel.Tools.Round(values.d, 1) or nil
    end)
