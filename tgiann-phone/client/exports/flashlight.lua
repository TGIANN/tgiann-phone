local HAND_BONE = 57005
local DRAW_RANGE = 60.0

---@type table<number, true> server ids with the flashlight on
local lit = {}
local drawInterval = nil
local flashlightOn = false

local function drawLights()
    local myCoords = GetEntityCoords(cache.ped)
    for serverId in pairs(lit) do
        local player = GetPlayerFromServerId(serverId)
        local ped = player ~= -1 and GetPlayerPed(player) or 0
        if ped ~= 0 and DoesEntityExist(ped) and #(GetEntityCoords(ped) - myCoords) < DRAW_RANGE then
            local hand = GetPedBoneCoords(ped, HAND_BONE, 0.0, 0.0, 0.0)
            local forward = GetEntityForwardVector(ped)
            DrawSpotLight(
                hand.x + forward.x * 0.3, hand.y + forward.y * 0.3, hand.z,
                forward.x, forward.y, forward.z - 0.15,
                255, 255, 255,
                25.0, 4.0, 0.0, 25.0, 1.0
            )
        end
    end
end

local function refreshDrawing()
    if next(lit) and not drawInterval then
        drawInterval = SetInterval(drawLights, 0)
    elseif not next(lit) and drawInterval then
        ClearInterval(drawInterval)
        drawInterval = nil
    end
end

---@param serverId number
---@param on boolean
local function setLit(serverId, on)
    lit[serverId] = on or nil
    refreshDrawing()
end

AddStateBagChangeHandler("flashlight", nil, function(bagName, _, value)
    local serverId = tonumber((bagName:gsub("^player:", "")))
    if not serverId then return end
    setLit(serverId, value == true)
end)

---@param on boolean
local function publish(on)
    if LocalPlayer.state.flashlight == on then return end
    LocalPlayer.state:set("flashlight", on, true)
end

---@param on boolean true lights the phone flashlight (nearby players see it too)
local function setPhoneFlashlight(on)
    flashlightOn = on == true
    publish(flashlightOn)
    setLit(cache.serverId, flashlightOn)
    UiUtility.sendNuiMessage("flashlight", flashlightOn)
end

---@return boolean on the phone flashlight is on
local function isPhoneFlashlightOn()
    return flashlightOn
end

publish(false)

RegisterNuiCallback("setFlashlight", function(data, cb)
    setPhoneFlashlight(type(data) == "table" and data.on == true)
    cb(flashlightOn)
end)

AddEventHandler("tgiann-phone:hook:visibility", function(_, onScreen)
    if flashlightOn and not onScreen then setPhoneFlashlight(false) end
end)

AddEventHandler("tgiCore:Client:OnPlayerLogout", function()
    setPhoneFlashlight(false)
end)

AddEventHandler("onResourceStop", function(resource)
    if resource == cache.resource then publish(false) end
end)

PhoneExports.setPhoneFlashlight = setPhoneFlashlight
PhoneExports.isPhoneFlashlightOn = isPhoneFlashlightOn

Export("SetPhoneFlashlight", setPhoneFlashlight)
Export("IsPhoneFlashlightOn", isPhoneFlashlightOn)
