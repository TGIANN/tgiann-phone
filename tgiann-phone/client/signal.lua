---Cell signal bars: the best tower wins (full bars inside its full range, then 3/2/1 in equal steps up to its max range),
---minus the interior penalty or the highest dead zone penalty the player stands in. config.signal.active turns it on;
---towers and zones are admin lib records (shared/admin/signal.lua) kept up to date by the lib (snapshot + deltas).
---No signal drops the call in progress. The panel's map editor (ui ?adminEmbed=signal) runs the "signal" action here.

local TOWERS, ZONES = "signalTowers", "signalZones"
local MLO_MATCH = 1.0
local PREVIEW_REFRESH_MS = 500
local PREVIEW_TOWERS = 3        -- closest towers whose ring spheres are drawn in the world
local COVERAGE_CELL = 200.0     -- pause map coverage squares
local COVERAGE_AREA = { minX = -4000.0, maxX = 4600.0, minY = -4000.0, maxY = 8000.0 }
---Colours by bars (index = bars): pause map blip colour and world marker colour
local BAR_COLORS = {
    { blip = 1, rgb = { 229, 35, 35 } },
    { blip = 17, rgb = { 255, 150, 40 } },
    { blip = 5, rgb = { 255, 220, 60 } },
    { blip = 2, rgb = { 54, 255, 159 } },
}

local PhoneSignal = {
    bars = 4,
}

-- while tgiann-voice runs it measures the bars from this phone's towers (server/voiceBridge.lua), jammers included
local VOICE = "tgiann-voice"

---@return boolean
local function voiceRunning()
    return GetResourceState(VOICE) == "started"
end

---@class (exact) SignalTower
---@field x number
---@field y number
---@field z number
---@field full number
---@field max number
---@class (exact) SignalZone
---@field type string
---@field x number
---@field y number
---@field z number
---@field radius? number
---@field penalty number

---@type { interiorPenalty: number, towers: SignalTower[], zones: SignalZone[] }
local settings = { interiorPenalty = 1, towers = {}, zones = {} }

---Ring radius where the bars drop below `bars`
---`bars`: 1-4.
---@param tower { full: number, max: number }
---@param bars number
---@return number
local function ringRadius(tower, bars)
    return tower.full + (tower.max - tower.full) * (4 - bars) / 3
end

---Returns `bars` (0-4).
---@param distance number
---@param tower { full: number, max: number }
---@return number
local function towerBars(distance, tower)
    if distance <= tower.full then return 4 end
    if distance >= tower.max then return 0 end
    return 3 - math.floor((distance - tower.full) / (tower.max - tower.full) * 3)
end

---Returns `origin` (of the interior the player is in).
---@return vector3?
local function interiorOrigin()
    local interior = GetInteriorFromEntity(cache.ped)
    if interior == 0 then return nil end
    local origin = GetInteriorLocationAndNamehash(interior)
    return origin
end

---Returns `bars` (0-4).
---@return number
local function measure()
    local coords = GetEntityCoords(cache.ped)
    local best = 0
    for _, tower in ipairs(settings.towers) do
        local bars = towerBars(#(coords.xy - vector2(tower.x, tower.y)), tower)
        if bars > best then
            best = bars
            if best == 4 then break end
        end
    end
    if best == 0 then return 0 end
    local penalty = 0
    local origin = interiorOrigin()
    if origin then penalty = settings.interiorPenalty or 0 end
    for _, zone in ipairs(settings.zones) do
        if zone.penalty > penalty then
            if zone.type == "mlo" then
                if origin and math.abs(origin.x - zone.x) < MLO_MATCH and math.abs(origin.y - zone.y) < MLO_MATCH then penalty = zone.penalty end
            elseif #(coords - vector3(zone.x, zone.y, zone.z)) <= zone.radius then
                penalty = zone.penalty
            end
        end
    end
    return math.max(0, best - penalty)
end

---The phone shows and checks the signal: the panel's switch, or a jammer cut it with the switch off
---@return boolean
local function signalOn()
    return config.signal.active == true or PhoneSignal.bars < 4
end

local function send()
    UiUtility.sendNuiMessageAsync("signal", { active = signalOn(), bars = PhoneSignal.bars })
end

---@return boolean
function PhoneSignal.noService()
    return signalOn() and PhoneSignal.bars <= 0
end

---@param bars number
local function setBars(bars)
    if bars == PhoneSignal.bars then return end
    PhoneSignal.bars = bars
    send()
    TriggerServerEvent("tgiann-phone:signal", bars)
    TriggerEvent("tgiann-phone:signalChanged", bars)
    if bars == 0 and Phone.callOngoing then
        CreateThread(function()
            lib.callback.await("tgiann-phone:callHangup", false)
        end)
        Notify("PHONE_NO_SIGNAL_CALL_DROPPED", "error")
    end
end

AddEventHandler("tgiann-phone:hook:phoneState", function(payload)
    if type(payload) == "table" and payload.status == "ready" then send() end
end)

-- Admin panel: in-game preview (map blips + world markers) and helpers for the map editor

---@type { on: boolean, blips: number[], build: number }
local preview = { on = false, blips = {}, build = 0 }

local function clearPreviewBlips()
    for _, blip in ipairs(preview.blips) do RemoveBlip(blip) end
    preview.blips = {}
end

---@param blip number
---@param label string
local function nameBlip(blip, label)
    BeginTextCommandSetBlipName("STRING")
    AddTextComponentSubstringPlayerName(label)
    EndTextCommandSetBlipName(blip)
end

---`x`: left edge.
---`y`: cell centre.
---@param x number
---@param y number
---@param width number
---@param bars number
local function addCoverageRun(x, y, width, bars)
    local blip = AddBlipForArea(x + width / 2, y, 0.0, width, COVERAGE_CELL)
    SetBlipColour(blip, BAR_COLORS[bars].blip)
    SetBlipAlpha(blip, 110)
    SetBlipRotation(blip, 0)
    SetBlipDisplay(blip, 3)
    preview.blips[#preview.blips + 1] = blip
end

---Best tower bars of every pause map square; each tower only walks the squares inside its range
---Returns `best` (bars by square index), `cols`, `rows`.
---@return table<number, number>, number, number
local function coverageGrid()
    local area = COVERAGE_AREA
    local cols = math.ceil((area.maxX - area.minX) / COVERAGE_CELL)
    local rows = math.ceil((area.maxY - area.minY) / COVERAGE_CELL)
    ---@type table<integer, number>
    local best = {}
    for _, tower in ipairs(settings.towers) do
        local c0 = math.max(0, math.floor((tower.x - tower.max - area.minX) / COVERAGE_CELL))
        local c1 = math.min(cols - 1, math.floor((tower.x + tower.max - area.minX) / COVERAGE_CELL))
        local r0 = math.max(0, math.floor((tower.y - tower.max - area.minY) / COVERAGE_CELL))
        local r1 = math.min(rows - 1, math.floor((tower.y + tower.max - area.minY) / COVERAGE_CELL))
        for row = r0, r1 do
            local y = area.minY + (row + 0.5) * COVERAGE_CELL
            for col = c0, c1 do
                local x = area.minX + (col + 0.5) * COVERAGE_CELL
                local bars = towerBars(math.sqrt((x - tower.x) ^ 2 + (y - tower.y) ^ 2), tower)
                local index = row * cols + col
                if bars > (best[index] or 0) then best[index] = bars end
            end
        end
    end
    return best, cols, rows
end

---Pause map: squares coloured by their bars, runs of one colour on a row become one blip (nothing overlaps)
local function buildCoverageBlips()
    local build = preview.build
    local best, cols, rows = coverageGrid()
    local area = COVERAGE_AREA
    for row = 0, rows - 1 do
        if not preview.on or preview.build ~= build then return end
        local y = area.minY + (row + 0.5) * COVERAGE_CELL
        local runStart, runBars = 0, best[row * cols] or 0
        for col = 1, cols do
            local bars = col < cols and (best[row * cols + col] or 0) or -1
            if bars ~= runBars then
                if runBars > 0 then addCoverageRun(area.minX + runStart * COVERAGE_CELL, y, (col - runStart) * COVERAGE_CELL, runBars) end
                runStart, runBars = col, bars
            end
        end
        if row % 10 == 9 then Wait(0) end
    end
end

local function buildPreviewBlips()
    clearPreviewBlips()
    preview.build = (preview.build or 0) + 1
    local blips = preview.blips
    for _, tower in ipairs(settings.towers) do
        local blip = AddBlipForCoord(tower.x, tower.y, tower.z)
        SetBlipSprite(blip, 459)
        SetBlipColour(blip, 2)
        SetBlipScale(blip, 0.6)
        SetBlipDisplay(blip, 3)
        nameBlip(blip, t("SIGNAL_TOWER_BLIP"))
        blips[#blips + 1] = blip
    end
    for _, zone in ipairs(settings.zones) do
        if zone.type == "sphere" then
            local radius = AddBlipForRadius(zone.x, zone.y, zone.z, zone.radius + 0.0)
            SetBlipColour(radius, 40)
            SetBlipAlpha(radius, 160)
            SetBlipDisplay(radius, 3)
            blips[#blips + 1] = radius
        end
        local blip = AddBlipForCoord(zone.x, zone.y, zone.z)
        SetBlipSprite(blip, zone.type == "mlo" and 40 or 310)
        SetBlipColour(blip, 1)
        SetBlipScale(blip, 0.6)
        SetBlipDisplay(blip, 3)
        nameBlip(blip, t("SIGNAL_DEAD_ZONE_BLIP"))
        blips[#blips + 1] = blip
    end
    CreateThread(buildCoverageBlips)
end

---@param x number
---@param y number
---@param z number
---@param scale number
---@param height number
---@param rgb number[]
---@param alpha number
local function drawCylinder(x, y, z, scale, height, rgb, alpha)
    DrawMarker(1, x, y, z, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, scale, scale, height, rgb[1], rgb[2], rgb[3], alpha, false, false, 2, false, nil, nil, false)
end

---@param x number
---@param y number
---@param z number
---@param radius number
---@param rgb number[]
---@param alpha number
local function drawSphere(x, y, z, radius, rgb, alpha)
    DrawMarker(28, x, y, z, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, radius, radius, radius, rgb[1], rgb[2], rgb[3], alpha, false, false, 2, false, nil, nil, false)
end

---Closest towers that reach the player and the dead zones around, rebuilt every PREVIEW_REFRESH_MS
---@param coords vector3
---@return { towers: SignalTower[], zones: SignalZone[] }
local function previewScene(coords)
    local reaching = {}
    for _, tower in ipairs(settings.towers) do
        local distance = #(coords.xy - vector2(tower.x, tower.y))
        if distance <= tower.max then reaching[#reaching + 1] = { tower = tower, distance = distance } end
    end
    table.sort(reaching,
        ---@param a { distance: number }
        ---@param b { distance: number }
        ---@return boolean
        function(a, b) return a.distance < b.distance end)
    local scene = { towers = {}, zones = {} }
    for index = 1, math.min(PREVIEW_TOWERS, #reaching) do scene.towers[index] = reaching[index].tower end
    for _, zone in ipairs(settings.zones) do
        if #(coords - vector3(zone.x, zone.y, zone.z)) <= (zone.radius or 0.0) + 300.0 then scene.zones[#scene.zones + 1] = zone end
    end
    return scene
end

local function previewLoop()
    local scene, nextRefresh = previewScene(GetEntityCoords(cache.ped)), GetGameTimer() + PREVIEW_REFRESH_MS
    while preview.on do
        if GetGameTimer() >= nextRefresh then
            scene = previewScene(GetEntityCoords(cache.ped))
            nextRefresh = GetGameTimer() + PREVIEW_REFRESH_MS
        end
        for _, tower in ipairs(scene.towers) do
            drawCylinder(tower.x, tower.y, tower.z - 1.0, 2.0, 80.0, BAR_COLORS[4].rgb, 150)
            for bars = 1, 4 do
                drawSphere(tower.x, tower.y, tower.z, ringRadius(tower, bars), BAR_COLORS[bars].rgb, 30)
            end
        end
        for _, zone in ipairs(scene.zones) do
            if zone.type == "sphere" then
                drawSphere(zone.x, zone.y, zone.z, zone.radius, { 40, 40, 40 }, 90)
            else
                drawCylinder(zone.x, zone.y, zone.z - 1.0, 1.5, 30.0, BAR_COLORS[1].rgb, 140)
            end
        end
        Wait(0)
    end
end

---@param on boolean
local function setPreview(on)
    if on == preview.on then return end
    preview.on = on
    if on then
        buildPreviewBlips()
        CreateThread(previewLoop)
    else
        clearPreviewBlips()
    end
end

-- Records -> the flat lists measure() walks (one rebuild per change, a few hundred entries at most)

local function rebuild()
    local towers, zones = {}, {}
    -- a hand-edited data file skips the editor's checks: one without coords is left out, missing numbers get defaults
    for _, row in pairs(AdminPanel.All(TOWERS)) do
        if tonumber(row.x) and tonumber(row.y) then
            local full = tonumber(row.fullRange) or 500
            towers[#towers + 1] = { x = row.x, y = row.y, z = tonumber(row.z) or 0.0, full = full, max = math.max(tonumber(row.maxRange) or 1500, full + 1) }
        end
    end
    for _, row in pairs(AdminPanel.All(ZONES)) do
        if tonumber(row.x) and tonumber(row.y) then
            zones[#zones + 1] = { type = row.type, x = row.x, y = row.y, z = tonumber(row.z) or 0.0, radius = row.type == "sphere" and (tonumber(row.radius) or 100.0) or nil, penalty = tonumber(row.penalty) or 0 }
        end
    end
    settings = { interiorPenalty = AdminPanel.Settings("signal").interiorPenalty or 1, towers = towers, zones = zones }
    if preview.on then buildPreviewBlips() end
end

local measuring = false
-- tower / zone patches applied here: a write waits for its own before it answers the editor
local applied = 0

---Bars measured here: 0 in a jammer, 4 with the signal off
local function measureHere()
    if JammerClient.covered("phone") then return setBars(0) end
    setBars(config.signal.active and measure() or 4)
end

---Bars from tgiann-voice, or measured here; while tgiann-voice is stopping its state still reads started but the
---export call fails, and the bars are measured here
local function remeasure()
    if voiceRunning() then
        ---@type boolean, any
        local ok, bars = pcall(function() return exports[VOICE]:getSignal("phone") end)
        if ok and tonumber(bars) then return setBars(tonumber(bars) --[[@as number]]) end
    end
    measureHere()
end

AdminPanel.OnReady(function()
    rebuild()
    -- measured only once the towers are known: an empty list would read 0 bars and drop the call on join
    measuring = true
    remeasure()
    send()
end)

-- runs always: the system and its interval can change in the admin panel at any time
CreateThread(function()
    while true do
        Wait(config.signal.checkInterval)
        if measuring and config.signal.active and not voiceRunning() and not JammerClient.covered("phone") then setBars(measure()) end
    end
end)

JammerClient.onChange(function(kind)
    if kind == "phone" and measuring then remeasure() end
end)

AddEventHandler("tgiann-voice:signalChanged",
    ---@param kind string
    ---@param bars integer
    function(kind, bars)
        local level = tonumber(bars)
        if kind == "phone" and measuring and level then setBars(level) end
    end)

AddEventHandler("onClientResourceStart", function(resource)
    if resource == VOICE and measuring then remeasure() end
end)

AddEventHandler("onClientResourceStop", function(resource)
    if resource == VOICE and measuring then measureHere() end
end)

for _, file in ipairs({ TOWERS, ZONES, "signal" }) do
    AdminPanel.OnChange(file, nil,
        ---@param _ any
        ---@param patch? AdminPanelPatch
        function(_, patch)
            if file ~= "signal" then applied = applied + 1 end
            if file == "signal" and patch and patch.section == "active" then
                if measuring then remeasure() end
                return send()
            end
            if file == "signal" and patch and patch.section and patch.section ~= "interiorPenalty" then return end
            rebuild()
        end)
end

---@param x number
---@param y number
---@param z number
local function teleport(x, y, z)
    local ped = cache.ped
    RequestCollisionAtCoord(x, y, z)
    SetPedCoordsKeepVehicle(ped, x, y, z + 1.0)
    if z ~= 0.0 then return end
    for _ = 1, 40 do
        local found, ground = GetGroundZFor_3dCoord(x, y, 1000.0, false)
        if found then
            SetPedCoordsKeepVehicle(ped, x, y, ground + 1.0)
            return
        end
        Wait(50)
    end
end

---Ground height under a map point, 0.0 when that spot is not loaded in this game.
---@param x number
---@param y number
---@return number
local function groundZ(x, y)
    local found, ground = GetGroundZFor_3dCoord(x + 0.0, y + 0.0, 1000.0, false)
    return found and ground or 0.0
end

---"Street, Area" of a point, only the area when no street is known there
---@param x number
---@param y number
---@param z number
---@return string
local function placeName(x, y, z)
    local area = GetFilenameForAudioConversation(GetNameOfZone(x, y, z))
    if area == "NULL" then area = "" end
    local streetHash = GetStreetNameAtCoord(x, y, z)
    local street = streetHash ~= 0 and GetStreetNameFromHashKey(streetHash) or ""
    if street ~= "" and area ~= "" then return ("%s, %s"):format(street, area) end
    return street ~= "" and street or area
end

---Texts of the map editor page (it has no language of its own)
---@return table<string, string>
local function editorTexts()
    ---@type table<string, string>
    local texts, lang = {}, GetLang()
    for key, text in pairs(config.langs.en) do
        if key:find("^UI_ADMIN_SIGNAL_") then texts[key] = rawget(lang, key) or text end
    end
    return texts
end

---The point a write puts its place at, read in this game (ground height, interior, street name)
---Returns `payload`.
---@param values table
---@return table
local function writePayload(values)
    local payload = {
        key = values.key, kind = values.kind, type = values.type, label = values.label,
        fullRange = values.fullRange, maxRange = values.maxRange, radius = values.radius, penalty = values.penalty,
        interior = nil --[[@as { x: number, y: number, z: number }?]],
        here = nil --[[@as boolean?]],
        x = nil --[[@as number?]], y = nil --[[@as number?]], z = nil --[[@as number?]],
        name = nil --[[@as string?]],
    }
    local origin = interiorOrigin()
    if origin then payload.interior = { x = origin.x, y = origin.y, z = origin.z } end
    local x, y, z
    local valueX, valueY = tonumber(values.x), tonumber(values.y)
    if values.here then
        payload.here = true
        local coords = GetEntityCoords(cache.ped)
        x, y, z = coords.x, coords.y, coords.z
    elseif valueX and valueY then
        x, y = valueX + 0.0, valueY + 0.0
        z = groundZ(x, y)
        payload.x, payload.y, payload.z = x, y, z
    end
    if values.type == "mlo" or values.mlo then
        if origin then x, y, z = origin.x, origin.y, origin.z end
    end
    if x then payload.name = placeName(x, y, z) end
    return payload
end

local WRITES = { addTower = true, addZone = true, update = true, move = true, remove = true }

AdminPanel.OnAction("signal",
    ---@param data table
    function(data)
        local values = type(data.values) == "table" and data.values or {}
        ---@type any
        local op = values.op
        if op == "status" then
            local coords = GetEntityCoords(cache.ped)
            -- measured now: the interval's value lags a teleport or an edit by up to config.signal.checkInterval
            return { ok = true, value = {
                x = coords.x, y = coords.y, bars = config.signal.active and measure() or 0, active = config.signal.active == true, preview = preview.on,
                tileUrl = config.maps.tileUrl ~= "" and config.maps.tileUrl or nil, maxNativeZoom = config.maps.maxNativeZoom or 5, texts = values.texts and editorTexts() or nil,
            } }
        end
        if op == "preview" then
            setPreview(values.on == true)
            return { ok = true, value = { preview = preview.on } }
        end
        if op == "teleport" then
            local x, y = tonumber(values.x), tonumber(values.y)
            if not x or not y then return { ok = false } end
            local z = tonumber(values.z) or groundZ(x, y)
            teleport(x + 0.0, y + 0.0, z + 0.0)
            return { ok = true, value = { x = x, y = y } }
        end
        if not WRITES[op] then return { ok = false } end
        local before = applied
        local result = lib.callback.await("tgiann-phone:admin:signal", false, op, writePayload(values))
        if type(result) ~= "table" then return { ok = false } end
        -- the patch comes as a latent event, the answer as a normal one: their order is not promised. Waiting for the
        -- patch lets the editor measure the bars and open the new record right after (1 s at most; core holds one action at a time)
        if result.ok and not result.same then
            local deadline = GetGameTimer() + 1000
            while applied == before and GetGameTimer() < deadline do Wait(0) end
        end
        return { ok = result.ok == true, value = result }
    end)

Export("GetSignalBars",
    ---@return integer
    function() return signalOn() and PhoneSignal.bars or 4 end)
Export("HasNoSignal", PhoneSignal.noService)
