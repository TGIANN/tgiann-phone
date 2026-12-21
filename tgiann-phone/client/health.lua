---Health tracker: what the character's body does, measured once a second and sent to the server every minute.
---The server keeps it only while the player's phone is signed in.
local Health = { heartRate = 0, activity = "rest" }

local TICK_MS = 1000
local TELEPORT_M = 30
local MAX_CLIMB_STEP = 2.5
local HR_SMOOTH = 0.12
local EXERCISE_HR = 110
local CYCLE_CLASS = 13

---Active MET (above resting) per activity; cycling adds per m/s.
---@type table<string, number>
local MET = { rest = 0, vehicle = 0.3, walk = 2.5, run = 7.0, sprint = 10.0, swim = 6.0, cycle = 3.0 }
local CYCLE_MET_PER_MS = 0.55
local CYCLE_MET_MAX = 11

---@type PhoneHealthMinute
local acc
local lastPos
local nextFlush = 0

local function resetAcc()
    acc = { steps = 0, walk = 0, cycle = 0, swim = 0, climb = 0, kcal = 0, exercise = 0, stand = 0, hrMin = 0, hrMax = 0, hrSum = 0, hrCount = 0, restSum = 0, restCount = 0 }
end
resetAcc()

---Returns `activity`, `speed` (m/s).
---@param ped number
---@return string, number
local function activityOf(ped)
    local speed = GetEntitySpeed(ped)
    if IsPedSwimming(ped) or IsPedSwimmingUnderWater(ped) then return "swim", speed end
    local vehicle = GetVehiclePedIsIn(ped, false)
    if vehicle ~= 0 then
        if GetVehicleClass(vehicle) == CYCLE_CLASS and GetPedInVehicleSeat(vehicle, -1) == ped then return "cycle", speed end
        return "vehicle", speed
    end
    if IsPedSprinting(ped) then return "sprint", speed end
    if IsPedRunning(ped) then return "run", speed end
    if IsPedWalking(ped) then return "walk", speed end
    return "rest", speed
end

---@param ped number
---@param activity string
---@param speed number
---@return number
local function targetHeartRate(ped, activity, speed)
    local model = config.health.heartRate
    local target = (model --[[@as table<string, number>]])[activity] or model.rest
    if activity == "cycle" then target = model.cycleBase + speed * model.cyclePerMs end
    local fatigue = GetPlayerSprintStaminaRemaining(cache.playerId) / 100
    target = target + model.fatigue * fatigue
    if GetEntityHealth(ped) - 100 < (GetEntityMaxHealth(ped) - 100) / 2 then target = target + model.injured end
    return math.min(model.max, target)
end

---Returns `kcal` (for one second).
---@param activity string
---@param speed number
---@return number
local function kcalOf(activity, speed)
    local met = MET[activity] or 0
    if activity == "cycle" then met = math.min(CYCLE_MET_MAX, met + speed * CYCLE_MET_PER_MS) end
    return met * config.health.bodyWeight / 3600
end

---@param hr number
---@param resting boolean
local function sampleHeartRate(hr, resting)
    local bpm = math.floor(hr + 0.5)
    acc.hrMin = acc.hrCount == 0 and bpm or math.min(acc.hrMin, bpm)
    acc.hrMax = math.max(acc.hrMax, bpm)
    acc.hrSum = acc.hrSum + bpm
    acc.hrCount = acc.hrCount + 1
    if resting then
        acc.restSum = acc.restSum + bpm
        acc.restCount = acc.restCount + 1
    end
end

local function tick()
    local ped = cache.ped
    local pos = GetEntityCoords(ped)
    if IsEntityDead(ped) or IsPedDeadOrDying(ped, true) then
        Health.heartRate = 0
        lastPos = pos
        return
    end

    local activity, speed = activityOf(ped)
    Health.activity = activity
    if Health.heartRate == 0 then Health.heartRate = config.health.heartRate.rest end
    local target = targetHeartRate(ped, activity, speed)
    Health.heartRate = Health.heartRate + (target - Health.heartRate) * HR_SMOOTH + (math.random() - 0.5)

    if lastPos then
        local flat = #(pos.xy - lastPos.xy)
        local rise = pos.z - lastPos.z
        if flat < TELEPORT_M and math.abs(rise) < TELEPORT_M then
            if activity == "walk" or activity == "run" or activity == "sprint" then
                acc.walk = acc.walk + flat
                acc.steps = acc.steps + flat / (activity == "walk" and config.health.strideWalk or config.health.strideRun)
                if rise > 0 and rise < MAX_CLIMB_STEP then acc.climb = acc.climb + rise end
            elseif activity == "swim" then
                acc.swim = acc.swim + flat
            elseif activity == "cycle" then
                acc.cycle = acc.cycle + flat
            end
        end
    end
    lastPos = pos

    acc.kcal = acc.kcal + kcalOf(activity, speed)
    if activity == "run" or activity == "sprint" or activity == "swim" or (activity == "cycle" and speed > 4) or Health.heartRate >= EXERCISE_HR then
        acc.exercise = acc.exercise + 1
    end
    if activity == "rest" or activity == "walk" or activity == "run" or activity == "sprint" then acc.stand = acc.stand + 1 end
    sampleHeartRate(Health.heartRate, activity == "rest")
end

local function flush()
    if acc.hrCount > 0 or acc.steps > 0 or acc.kcal > 0 then
        TriggerServerEvent("tgiann-phone:healthFlush", acc)
    end
    resetAcc()
end

CreateThread(function()
    nextFlush = GetGameTimer() + config.health.flushSeconds * 1000
    while true do
        tick()
        if GetGameTimer() >= nextFlush then
            nextFlush = GetGameTimer() + config.health.flushSeconds * 1000
            flush()
        end
        Wait(TICK_MS)
    end
end)

RegisterNuiCallback("healthGet", function(data, cb)
    local res = lib.callback.await("tgiann-phone:healthGet", false, data)
    -- The minute not uploaded yet rides along, so today's numbers are current
    if type(res) == "table" then res.pending = acc end
    cb(res or false)
end)

RegisterNuiCallback("healthGoals", function(data, cb)
    cb(lib.callback.await("tgiann-phone:healthGoals", false, data) == true)
end)

RegisterNuiCallback("healthBoard", function(data, cb)
    cb(lib.callback.await("tgiann-phone:healthBoard", false, data) or false)
end)

RegisterNuiCallback("healthHidden", function(data, cb)
    cb(lib.callback.await("tgiann-phone:healthHidden", false, type(data) == "table" and data.hidden == true) == true)
end)

RegisterNuiCallback("healthLive", function(_, cb)
    cb({ heartRate = math.floor(Health.heartRate + 0.5), activity = Health.activity })
end)
