---Battery of every physical phone (Find device id). The client runs the drain and reports the level; the server keeps
---it per device, hands it to whoever uses that phone next and writes it to the database every few minutes.

local SAVE_INTERVAL_MS = 300000

---@type table<string, { level: number, dirty: boolean }>
local levels = {}
---source -> device id its level belongs to.
---@type table<number, string>
local deviceOf = {}

BatteryStore = {}

---@param deviceId string
---@return number
local function levelOf(deviceId)
    local entry = levels[deviceId]
    if entry then return entry.level end
    local stored = MySQL.scalar.await("SELECT level FROM tgiann_phone_battery WHERE device_id = ?", { deviceId })
    entry = { level = tonumber(stored) or 100.0, dirty = false }
    levels[deviceId] = entry
    return entry.level
end

---@param deviceId string
local function save(deviceId)
    local entry = levels[deviceId]
    if not entry or not entry.dirty then return end
    entry.dirty = false
    MySQL.insert.await(
        "INSERT INTO tgiann_phone_battery (device_id, level, updated_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE level = VALUES(level), updated_at = VALUES(updated_at)",
        { deviceId, entry.level, os.time() * 1000 }
    )
end

---@param source number
---@return string?
local function currentDevice(source)
    local session = Sessions.get(source)
    return session and session:getDeviceId() or nil
end

---Battery percent of the phone the player uses (100 with the battery off or without a phone).
---@param source number
---@return number
function BatteryStore.get(source)
    if not config.battery.active then return 100 end
    local deviceId = currentDevice(source)
    return deviceId and levelOf(deviceId) or 100
end

---@param source number
---@return boolean
function BatteryStore.isDead(source)
    return config.battery.active and BatteryStore.get(source) <= 0
end

---Sets the level of the player's phone and tells their client.
---@param source number
---@param level number
function BatteryStore.set(source, level)
    local deviceId = currentDevice(source)
    if not deviceId then return end
    levelOf(deviceId)
    levels[deviceId] = { level = math.max(0.0, math.min(100.0, level + 0.0)), dirty = true }
    deviceOf[source] = deviceId
    TriggerClientEvent("tgiann-phone:battery", source, levels[deviceId].level)
end

---@param source number
function BatteryStore.save(source)
    local deviceId = deviceOf[source] or currentDevice(source)
    if deviceId then save(deviceId) end
end

function BatteryStore.saveAll()
    for deviceId in pairs(levels) do
        save(deviceId)
    end
end

-- The phone in use changed (item swap, relog): its client gets that phone's level
AddEventHandler("tgiann-phone:hook:sessionChanged", function(source)
    if not config.battery.active then return end
    local deviceId = currentDevice(source)
    if not deviceId then return end
    local previous = deviceOf[source]
    if previous and previous ~= deviceId then save(previous) end
    deviceOf[source] = deviceId
    TriggerClientEvent("tgiann-phone:battery", source, levelOf(deviceId))
end)

RegisterNetEvent("tgiann-phone:batteryReport",
    ---@param level any
    function(level)
        local source = source
        level = tonumber(level)
        if not config.battery.active or not level then return end
        local deviceId = currentDevice(source)
        if not deviceId or deviceOf[source] ~= deviceId then return end
        levels[deviceId] = { level = math.max(0.0, math.min(100.0, level)), dirty = true }
    end)

---@param source number
local function usePowerbank(source)
    local powerbank = config.battery.powerbank
    if not config.battery.active or not powerbank.active or not currentDevice(source) then return end
    if powerbank.consume then
        local xPlayer = tgiLib.getPlayer(source)
        if not xPlayer or not xPlayer:removeItem(powerbank.item, 1) then return end
    end
    TriggerClientEvent("tgiann-phone:batteryCharge", source, powerbank.minutes)
end

-- the item name comes from the admin panel (Phone > Battery)
local function bindPowerbank()
    local powerbank = config.battery.powerbank
    SetUseableItem("batteryPowerbank", config.battery.active and powerbank.active and powerbank.item or false, usePowerbank)
end
local wasActive = config.battery.active
AdminPanel.OnReady(function()
    wasActive = config.battery.active
    bindPowerbank()
end)
AdminPanel.OnApplied("phone",
    ---@param patch AdminPanelPatch
    function(patch)
        if patch.section ~= "battery" then return end
        bindPowerbank()
        local turnedOn = config.battery.active and not wasActive
        wasActive = config.battery.active
        if not turnedOn then return end
        -- just turned on: every phone in use gets its level once (one query), its client starts draining from there
        ---@type { source: number, deviceId: string }[], string[]
        local targets, missing = {}, {}
        for source in pairs(Sessions.bySource) do
            local deviceId = currentDevice(source)
            if deviceId then
                targets[#targets + 1] = { source = source, deviceId = deviceId }
                if not levels[deviceId] then missing[#missing + 1] = deviceId end
            end
        end
        for i = 1, #missing, 500 do
            local chunk = { table.unpack(missing, i, math.min(i + 499, #missing)) }
            local rows = MySQL.query.await("SELECT device_id, level FROM tgiann_phone_battery WHERE device_id IN (?)", { chunk }) or {}
            for _, row in ipairs(rows) do
                if not levels[row.device_id] then levels[row.device_id] = { level = (tonumber(row.level) or 100) + 0.0, dirty = false } end
            end
        end
        -- a phone never saved starts full
        for _, deviceId in ipairs(missing) do
            if not levels[deviceId] then levels[deviceId] = { level = 100.0, dirty = false } end
        end
        for _, target in ipairs(targets) do
            if Sessions.bySource[target.source] then
                deviceOf[target.source] = target.deviceId
                TriggerClientEvent("tgiann-phone:battery", target.source, levelOf(target.deviceId))
            end
        end
    end)

AddEventHandler("playerDropped", function()
    local deviceId = deviceOf[source]
    deviceOf[source] = nil
    if deviceId then save(deviceId) end
end)

AddEventHandler("onResourceStop", function(resource)
    if resource == cache.resource then BatteryStore.saveAll() end
end)

-- runs always: the battery can be turned on in the admin panel at any time (nothing to save while it is off)
SetInterval(BatteryStore.saveAll, SAVE_INTERVAL_MS)

Export("GetPhoneBattery", BatteryStore.get)
Export("SetPhoneBattery", BatteryStore.set)
Export("IsPhoneBatteryDead", BatteryStore.isDead)
Export("SavePhoneBattery", BatteryStore.save)
Export("SaveAllPhoneBatteries", BatteryStore.saveAll)
