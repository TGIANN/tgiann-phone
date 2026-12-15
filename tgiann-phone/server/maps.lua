local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/maps'] = __tlua_m; ---Maps (Maps): saved places, plus helpers shared by the sharing and device files.
local ClipText, SanitizeMapLocation = __tlua['tgiann-phone/server/phoneLib'].ClipText, __tlua['tgiann-phone/server/phoneLib'].SanitizeMapLocation;

local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;
local ContactPhotos = __tlua['tgiann-phone/server/contactPhotos'].ContactPhotos;

local NumberUtility = __tlua['tgiann-phone/server/utilty/number'].NumberUtility;
local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;
;

local MapsServer = {} __tlua_m.MapsServer = MapsServer;

local APP = "maps"
local MAX_NAME = 40
local MAX_ICON = 40
local MAX_NOTE = 120

---Ready session of a player whose phone can use Maps.
function MapsServer.session(source)
    if not PhoneApps.isEnabled(APP) then return nil end
    return Sessions.getReady(source)
end

---@return number epoch ms
function MapsServer.now()
    return os.time() * 1000
end

---Single-line text: control characters removed, trimmed, cut to max characters.
---@return string? text nil when not a string
function MapsServer.cleanText(value, max)
    if type(value) ~= "string" then return nil end
    local text = value:gsub("%c", " "):match("^%s*(.-)%s*$")
    return (ClipText(text, max):match("^(.-)%s*$"))
end

---@return string? digits nil when not a usable phone number
function MapsServer.number(value)
    local digits = __tlua['tgiann-phone/server/exports/phone'].PhoneExports.digits(value)
    if not digits or not NumberUtility.isNumber(digits) then return nil end
    return digits
end

---Name and picture an account shows to others (the viewer's contacts win in the UI).
---@return string? name, string? avatarUrl
function MapsServer.profileOf(account)
    if not account then return nil, nil end
    local settings = account.settings or {}
    local name = type(settings.profileName) == "string" and settings.profileName ~= "" and settings.profileName or nil
    return name, ContactPhotos.sharedUrlOf(settings) or nil
end

---@return string? icon lucide icon name, "" clears
local function sanitizeIcon(value)
    if type(value) ~= "string" then return nil end
    if value == "" then return "" end
    if #value > MAX_ICON or not value:match("^[%w%-_]+$") then return nil end
    return value
end

---@return table savedPlace
local function toSavedPlace(row)
    return {
        id = row.id,
        name = row.name,
        x = row.x,
        y = row.y,
        icon = row.icon,
        note = row.note,
        createdAt = row.created_at,
    }
end

---@return table? row
local function getRow(accountId, id)
    return MySQL.single.await(
        "SELECT id, name, x, y, icon, note, created_at FROM tgiann_phone_map_places WHERE id = ? AND account_id = ?",
        { id, accountId }
    )
end

lib.callback.register("tgiann-phone:mapsSavedList", function(source)
    local session = MapsServer.session(source)
    if not session then return {} end
    local rows = MySQL.query.await(
        "SELECT id, name, x, y, icon, note, created_at FROM tgiann_phone_map_places WHERE account_id = ? ORDER BY id DESC",
        { session.account.id }
    ) or {}
    local list = {}
    for i = 1, #rows do
        list[i] = toSavedPlace(rows[i])
    end
    return list
end)

lib.callback.register("tgiann-phone:mapsSavedAdd", function(source, data)
    local session = MapsServer.session(source)
    if not session or type(data) ~= "table" then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
    local name = MapsServer.cleanText(data.name, MAX_NAME)
    local location = SanitizeMapLocation(data)
    if not name or name == "" or not location then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
    local icon = sanitizeIcon(data.icon)
    local note = MapsServer.cleanText(data.note, MAX_NOTE)

    local accountId = session.account.id
    local count = MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_map_places WHERE account_id = ?", { accountId }) or 0
    if count >= config.maps.maxSavedPlaces then return { ok = false, error = "UI_MAPS_ERR_SAVED_LIMIT" } end

    local now = MapsServer.now()
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_map_places (account_id, name, x, y, icon, note, created_at) VALUES (?, ?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), ?)",
        { accountId, name, location.x, location.y, icon or "", note or "", now }
    )
    if not id then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
    local row = getRow(accountId, id)
    if not row then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
    return { ok = true, place = toSavedPlace(row) }
end)

lib.callback.register("tgiann-phone:mapsSavedUpdate", function(source, data)
    local session = MapsServer.session(source)
    local id = type(data) == "table" and tonumber(data.id) or nil
    if not session or not id then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
    local accountId = session.account.id
    local row = getRow(accountId, id)
    if not row then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end

    if data.name ~= nil then
        local name = MapsServer.cleanText(data.name, MAX_NAME)
        if not name or name == "" then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        row.name = name
    end
    if data.icon ~= nil then
        local icon = sanitizeIcon(data.icon)
        if not icon then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        row.icon = icon ~= "" and icon or nil
    end
    if data.note ~= nil then
        local note = MapsServer.cleanText(data.note, MAX_NOTE)
        row.note = note ~= "" and note or nil
    end

    MySQL.update.await(
        "UPDATE tgiann_phone_map_places SET name = ?, icon = NULLIF(?, ''), note = NULLIF(?, '') WHERE id = ? AND account_id = ?",
        { row.name, row.icon or "", row.note or "", id, accountId }
    )
    return { ok = true, place = toSavedPlace(row) }
end)

lib.callback.register("tgiann-phone:mapsSavedDelete", function(source, data)
    local session = MapsServer.session(source)
    local id = type(data) == "table" and tonumber(data.id) or nil
    if not session or not id then return { ok = false } end
    MySQL.update.await("DELETE FROM tgiann_phone_map_places WHERE id = ? AND account_id = ?", { id, session.account.id })
    return { ok = true }
end)
-- built from maps.tlua by cfx-lua-ls
