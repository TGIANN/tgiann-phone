---Find > Devices: phones bound to an account, their last seen position, Play Sound and Lost Mode.
---A device is the physical phone (item uid) in item metadata mode, the character otherwise (PhoneSession:getDeviceId).

MapsDevices = {}

local TRACK_SAVE_MS = 60 * 1000
---A device that moved less than this since its last write is only refreshed every STILL_REFRESH_MS
local STILL_M = 10.0
local STILL_REFRESH_MS = 10 * 60 * 1000
local SOUND_COOLDOWN_MS = 10 * 1000
local MAX_DEVICES = 20
local MAX_LABEL = 60
local MAX_LOST_MESSAGE = 160

---}> source -> device its session runs on.
---@type table<number, { deviceId: string, accountId: number, label: string, savedAt: number, x?: number, y?: number }>
local tracked = {}
---@type table<string, { accountId: number, message: string, number?: string }>?
local lostByDevice = nil
---device id -> game timer until the next Play Sound.
---@type table<string, number>
local soundUntil = {}

---@param value number
---@return number
local function round(value)
    return math.floor(value * 100 + 0.5) / 100
end

---Returns `x`, `y`.
---@param source number
---@return number?, number?
local function pedPosition(source)
    local ped = GetPlayerPed(source)
    if ped == 0 then return nil, nil end
    local coords = GetEntityCoords(ped)
    return round(coords.x), round(coords.y)
end

---@return table<string, { accountId: number, message: string, number?: string }>
local function loadLost()
    if lostByDevice then return lostByDevice end
    local rows = MySQL.query.await("SELECT device_id, account_id, message, number FROM tgiann_phone_device_lost") or {}
    if lostByDevice then return lostByDevice --[[@as table]] end
    ---@type table<string, { accountId: number, message: string, number?: string }>
    local map = {}
    for _, row in ipairs(rows) do
        map[row.device_id] = { accountId = row.account_id, message = row.message or "", number = row.number }
    end
    lostByDevice = map
    return map
end

---Lost Mode shown on the device's lock screen.
---@param deviceId string?
---@return { message: string, number?: string }?
function MapsDevices.getLostMode(deviceId)
    if not deviceId then return nil end
    local lost = loadLost()[deviceId]
    if not lost then return nil end
    return { message = lost.message, number = lost.number }
end

---@param deviceId string
local function clearLost(deviceId)
    MySQL.update.await("DELETE FROM tgiann_phone_device_lost WHERE device_id = ?", { deviceId })
    loadLost()[deviceId] = nil
end

---Item label (or "Phone") plus the last characters of the device id.
---@param session PhoneSession
---@param deviceId string
---@return string
local function labelOf(session, deviceId)
    local def = session.itemName and GetItemDef(session.itemName) or nil
    local base = def and type(def.label) == "string" and def.label ~= "" and def.label or t("MAPS_DEVICE_PHONE")
    return ClipText(("%s %s"):format(base, deviceId:sub(-4)), MAX_LABEL)
end

---@param deviceId string
---@param source number
local function savePosition(deviceId, source)
    local x, y = pedPosition(source)
    if not x then return end
    MySQL.update("UPDATE tgiann_phone_device_last SET x = ?, y = ?, updated_at = ? WHERE device_id = ?", { x, y, MapsServer.now(), deviceId })
end

---Binds the session's device to its account and stores where it is (at most once a minute unless forced).
---@param source number
---@param session PhoneSession
---@param force? boolean
local function track(source, session, force)
    local deviceId = session:getDeviceId()
    local previous = tracked[source]
    if not deviceId or not session.account or (session.status ~= "ready" and session.status ~= "locked") then
        if previous then
            tracked[source] = nil
            savePosition(previous.deviceId, source)
        end
        return
    end

    local accountId = session.account.id
    local now = MapsServer.now()
    local same = previous and previous.deviceId == deviceId and previous.accountId == accountId
    if same and not force and now - previous.savedAt < TRACK_SAVE_MS then return end
    if previous and previous.deviceId ~= deviceId then savePosition(previous.deviceId, source) end

    local label = labelOf(session, deviceId)
    tracked[source] = { deviceId = deviceId, accountId = accountId, label = label, savedAt = now }
    local x, y = pedPosition(source)
    if x then
        tracked[source].x, tracked[source].y = x, y
        MySQL.query.await(
            "INSERT INTO tgiann_phone_device_last (device_id, account_id, label, x, y, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE account_id = VALUES(account_id), label = VALUES(label), x = VALUES(x), y = VALUES(y), updated_at = VALUES(updated_at)",
            { deviceId, accountId, label, x, y, now }
        )
    else
        MySQL.query.await(
            "INSERT INTO tgiann_phone_device_last (device_id, account_id, label) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE account_id = VALUES(account_id), label = VALUES(label)",
            { deviceId, accountId, label }
        )
    end

    local lost = loadLost()[deviceId]
    if lost and lost.accountId ~= accountId then clearLost(deviceId) end
end

---Source of the player whose ready phone runs the device and still carries it.
---`includeLocked`: also match a phone showing the account-locked screen.
---@param deviceId string
---@param accountId number
---@param includeLocked boolean?
---@return number?
local function holderOf(deviceId, accountId, includeLocked)
    ---@type PhoneSession[]
    local candidates = {}
    for _, session in pairs(Sessions.bySource) do
        if (session.status == "ready" or (includeLocked and session.status == "locked")) and session.account and session.account.id == accountId and session:getDeviceId() == deviceId then
            candidates[#candidates + 1] = session
        end
    end
    for _, session in ipairs(candidates) do
        if session:checkItem() then return session.source end
    end
    return nil
end

---A number changed (admin, SIM cards off): lock screens that ask to call it show the new one.
---@param old string
---@param new string
function MapsDevices.numberMoved(old, new)
    if not lostByDevice then return end
    for deviceId, lost in pairs(lostByDevice) do
        if lost.number == old then
            lost.number = new
            local holder = holderOf(deviceId, lost.accountId, true)
            if holder then TriggerClientEvent("tgiann-phone:lostModeChanged", holder, { message = lost.message, number = new }) end
        end
    end
end

---@param deviceId string
---@param accountId number
---@return boolean
local function ownsDevice(deviceId, accountId)
    return MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_device_last WHERE device_id = ? AND account_id = ? LIMIT 1",
        { deviceId, accountId }
    ) ~= nil
end

---@param data any
---@return string?
local function deviceIdOf(data)
    local deviceId = type(data) == "table" and data.deviceId or nil
    if type(deviceId) ~= "string" or deviceId == "" or #deviceId > 64 then return nil end
    return deviceId
end

lib.callback.register("tgiann-phone:mapsDevicesBoot", function(source)
    local session = MapsServer.session(source)
    if not session then return {} end
    local accountId = session.account.id
    local thisId = session:getDeviceId()
    track(source, session, true)

    local rows = MySQL.query.await(
        "SELECT device_id, label, x, y, updated_at FROM tgiann_phone_device_last WHERE account_id = ? ORDER BY updated_at DESC LIMIT ?",
        { accountId, MAX_DEVICES }
    ) or {}
    local lost = loadLost()
    local now = MapsServer.now()
    local list = {}
    for _, row in ipairs(rows) do
        local holder = holderOf(row.device_id, accountId)
        local lostEntry = lost[row.device_id]
        local device = {
            deviceId = row.device_id,
            label = row.label,
            isThis = row.device_id == thisId,
            online = holder ~= nil,
            lostMode = lostEntry and { message = lostEntry.message, number = lostEntry.number } or nil,
            x = nil --[[@as number?]], y = nil --[[@as number?]], updatedAt = nil --[[@as number?]],
        }
        local x, y = nil, nil
        if holder then x, y = pedPosition(holder) end
        if x then
            device.x, device.y, device.updatedAt = x, y, now
        elseif (row.updated_at or 0) > 0 then
            device.x, device.y, device.updatedAt = row.x, row.y, row.updated_at
        end
        list[#list + 1] = device
    end
    return list
end)

lib.callback.register("tgiann-phone:mapsDevicePlaySound",
    ---@param data any
    function(source, data)
        local session = MapsServer.session(source)
        local deviceId = deviceIdOf(data)
        if not session or not deviceId then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        local holder = holderOf(deviceId, session.account.id)
        if not holder then return { ok = false, error = "UI_MAPS_ERR_DEVICE_OFFLINE" } end
        local timer = GetGameTimer()
        if (soundUntil[deviceId] or 0) > timer then return { ok = true } end
        soundUntil[deviceId] = timer + SOUND_COOLDOWN_MS
        TriggerClientEvent("tgiann-phone:mapsDeviceSound", holder)
        return { ok = true }
    end)

lib.callback.register("tgiann-phone:mapsDeviceLostMode",
    ---@param data any
    function(source, data)
        local session = MapsServer.session(source)
        local deviceId = deviceIdOf(data)
        if not session or not deviceId then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        local accountId = session.account.id
        if not ownsDevice(deviceId, accountId) then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end

        local lostMode = nil
        if data.enabled == true then
            local message = MapsServer.cleanText(data.message, math.min(config.maps.lostModeMessageMax, MAX_LOST_MESSAGE)) or ""
            local number = MapsServer.number(data.number)
            MySQL.query.await(
                "INSERT INTO tgiann_phone_device_lost (device_id, account_id, message, number, created_at) VALUES (?, ?, ?, NULLIF(?, ''), ?) ON DUPLICATE KEY UPDATE account_id = VALUES(account_id), message = VALUES(message), number = VALUES(number)",
                { deviceId, accountId, message, number or "", MapsServer.now() }
            )
            loadLost()[deviceId] = { accountId = accountId, message = message, number = number }
            lostMode = { message = message, number = number }
        else
            clearLost(deviceId)
        end

        local holder = holderOf(deviceId, accountId, true)
        if holder then TriggerClientEvent("tgiann-phone:lostModeChanged", holder, lostMode) end
        return { ok = true }
    end)

AddEventHandler("tgiann-phone:hook:sessionChanged", function(playerId)
    CreateThread(function()
        local session = Sessions.bySource[playerId]
        if session then
            track(playerId, session, false)
        elseif tracked[playerId] then
            tracked[playerId] = nil
        end
    end)
end)

AddEventHandler("tgiann-phone:hook:sessionDestroyed", function(playerId)
    local previous = tracked[playerId]
    if not previous then return end
    tracked[playerId] = nil
    savePosition(previous.deviceId, playerId)
end)

---The account was erased from the phone: it is no longer the account's device.
AddEventHandler("tgiann-phone:hook:factoryReset", function(playerId)
    local session = Sessions.bySource[playerId]
    local deviceId = session and session:getDeviceId() or nil
    if not deviceId then return end
    tracked[playerId] = nil
    CreateThread(function()
        MySQL.update.await("DELETE FROM tgiann_phone_device_last WHERE device_id = ?", { deviceId })
        clearLost(deviceId)
    end)
end)

CreateThread(function()
    while true do
        Wait(TRACK_SAVE_MS)
        ---@type number[]
        local sources = {}
        for source in pairs(tracked) do
            sources[#sources + 1] = source
        end
        local now = MapsServer.now()
        ---@type string[]
        local values, params = {}, {}
        for _, source in ipairs(sources) do
            local entry = tracked[source]
            local session = Sessions.bySource[source]
            if entry then
                if not session or not session.account or session.account.id ~= entry.accountId or session:getDeviceId() ~= entry.deviceId or not session:checkItem() then
                    tracked[source] = nil
                else
                    local x, y = pedPosition(source)
                    local still = x and entry.x and math.abs(x - entry.x) < STILL_M and math.abs(y - entry.y) < STILL_M
                    if x and (not still or now - entry.savedAt >= STILL_REFRESH_MS) then
                        entry.savedAt, entry.x, entry.y = now, x, y
                        values[#values + 1] = "(?, ?, ?, ?, ?, ?)"
                        params[#params + 1] = entry.deviceId
                        params[#params + 1] = entry.accountId
                        params[#params + 1] = entry.label
                        params[#params + 1] = x
                        params[#params + 1] = y
                        params[#params + 1] = now
                    end
                end
            end
        end
        if #values > 0 then
            MySQL.query(
                ("INSERT INTO tgiann_phone_device_last (device_id, account_id, label, x, y, updated_at) VALUES %s ON DUPLICATE KEY UPDATE account_id = VALUES(account_id), x = VALUES(x), y = VALUES(y), updated_at = VALUES(updated_at)"):format(table.concat(values, ", ")),
                params
            )
        end
    end
end)
