---Battery of the phone in use: drains by the minute (pocket / open / call), charges from an export or a powerbank,
---turns the phone off at 0%. The server keeps the level per physical phone (server/battery.lua).

local TICK_MS = 60000
local cfg = config.battery

PhoneBattery = {
    level = 100.0,
    charging = false,
    ---game time a timed charge (powerbank) ends.
    chargeUntil = nil --[[@as number?]],
    known = false,
}

local function send()
    UiUtility.sendNuiMessageAsync("battery", { active = cfg.active, level = math.floor(PhoneBattery.level + 0.5), charging = PhoneBattery.charging })
end

---Returns `dead` (the battery is on and empty).
---@return boolean
function PhoneBattery.isDead()
    return cfg.active and PhoneBattery.known and PhoneBattery.level <= 0
end

local function died()
    Phone:forceClose()
    if Phone.callOngoing then
        CreateThread(function()
            lib.callback.await("tgiann-phone:callHangup", false)
        end)
    end
    Notify("PHONE_BATTERY_DEAD", "error")
    TriggerEvent("tgiann-phone:phoneDied")
end

---`level`: percent.
---`report`: also tell the server.
---@param level number
---@param report? boolean
function PhoneBattery.set(level, report)
    local before = PhoneBattery.level
    local wasDead = PhoneBattery.isDead()
    PhoneBattery.level = math.max(0.0, math.min(100.0, level + 0.0))
    PhoneBattery.known = true
    send()
    if report then TriggerServerEvent("tgiann-phone:batteryReport", PhoneBattery.level) end
    if not cfg.active then return end
    if not wasDead and PhoneBattery.isDead() then
        died()
        return
    end
    if not PhoneBattery.charging and PhoneBattery.level > 0 then
        -- one tick can cross several marks: the lowest one is told
        local crossed
        for _, mark in ipairs(cfg.lowWarning) do
            if before > mark and PhoneBattery.level <= mark and (not crossed or mark < crossed) then crossed = mark end
        end
        if crossed then Notify("PHONE_BATTERY_LOW", "error", nil, crossed) end
    end
end

---`minutes`: stops by itself after this long.
---@param charging boolean
---@param minutes? number
function PhoneBattery.setCharging(charging, minutes)
    charging = charging == true
    PhoneBattery.chargeUntil = charging and minutes and GetGameTimer() + minutes * 60000 or nil
    if PhoneBattery.charging == charging then return end
    PhoneBattery.charging = charging
    send()
    if charging and cfg.active then Notify("PHONE_BATTERY_CHARGING", "success") end
end

RegisterNetEvent("tgiann-phone:battery", function(level)
    PhoneBattery.set(tonumber(level) or 100.0)
end)

RegisterNetEvent("tgiann-phone:batteryCharge", function(minutes)
    PhoneBattery.setCharging(true, tonumber(minutes))
end)

-- runs always: the battery can be turned on in the admin panel at any time
SetInterval(function()
    if not cfg.active or not PhoneBattery.known then return end
    if PhoneBattery.chargeUntil and GetGameTimer() >= PhoneBattery.chargeUntil then PhoneBattery.setCharging(false) end
    local delta
    if PhoneBattery.charging then
        delta = cfg.charge
    elseif Phone.callOngoing then
        delta = -cfg.drain.call
    elseif Phone.isOpen then
        delta = -cfg.drain.open
    else
        delta = -cfg.drain.idle
    end
    local wasFull = PhoneBattery.level >= 100
    PhoneBattery.set(PhoneBattery.level + delta, true)
    if PhoneBattery.charging and not wasFull and PhoneBattery.level >= 100 then Notify("PHONE_BATTERY_FULL", "success") end
end, TICK_MS)

-- the battery turned on / off in the admin panel: the status bar follows, a phone already empty turns off
local wasActive = cfg.active
AdminPanel.OnReady(function()
    wasActive = cfg.active
    send()
end)
AdminPanel.OnChange("phone", nil,
    ---@param _ any
    ---@param patch? AdminPanelPatch
    function(_, patch)
        if patch and patch.section and patch.section ~= "battery" then return end
        send()
        if cfg.active and not wasActive and PhoneBattery.isDead() then died() end
        wasActive = cfg.active
    end)

-- A dead phone does not ring: incoming calls are turned down at once
AddEventHandler("tgiann-phone:hook:callState", function(view)
    if not PhoneBattery.isDead() or type(view) ~= "table" then return end
    if view.status == "ringing" and view.direction == "incoming" then
        CreateThread(function()
            lib.callback.await("tgiann-phone:callDecline", false)
        end)
    end
end)

AddEventHandler("tgiann-phone:hook:phoneState", function(payload)
    if type(payload) == "table" and payload.status == "ready" then send() end
end)

Export("GetPhoneBattery",
    ---@return integer
    function() return cfg.active and math.floor(PhoneBattery.level + 0.5) or 100 end)
Export("SetPhoneBattery",
    ---@param level any
    function(level)
        if tonumber(level) then PhoneBattery.set(tonumber(level) --[[@as number]], true) end
    end)
Export("IsPhoneBatteryDead", PhoneBattery.isDead)
Export("SetPhoneCharging",
    ---@param charging any
    function(charging) PhoneBattery.setCharging(charging == true) end)
Export("IsPhoneCharging",
    ---@return boolean
    function() return PhoneBattery.charging end)
