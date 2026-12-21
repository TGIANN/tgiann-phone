local MAX_TITLE = 80
local MAX_DESCRIPTION = 1000
local MAX_LOCATION = 80
local MAX_SPAN_MS = 31 * 24 * 60 * 60 * 1000
local MAX_RANGE_MS = 100 * 24 * 60 * 60 * 1000
local MAX_BROWSE = 200
local MAX_QUERY = 60
local REMINDER_TICK_MS = 30000
local REMINDER_GRACE_MS = 15 * 60 * 1000
local STAT_PERIODS = { thisWeek = true, thisMonth = true, last7 = true, last15 = true, last30 = true, allTime = true }
local TYPE_PALETTE = {
    "#FF9500", "#5856D6", "#34C759", "#FF2D55", "#5AC8FA", "#A2845E", "#AF52DE", "#FFCC00",
    "#007AFF", "#FF3B30", "#00C7BE", "#BF5AF2", "#30B0C7", "#FF6B22", "#6E8B3D", "#E0457B",
}
local EVENT_ERRORS = {
    EVENT_INVALID_TITLE = "UI_CAL_ERR_TITLE",
    EVENT_INVALID_DESCRIPTION = "UI_CAL_ERR_DESCRIPTION",
    EVENT_INVALID_IMAGE = "UI_CAL_ERR_IMAGE",
    EVENT_IMAGE_BLOCKED = "UI_CAL_ERR_IMAGE_BLOCKED",
    EVENT_INVALID_DATE = "UI_CAL_ERR_DATE",
    EVENT_INVALID_TYPE = "UI_CAL_ERR_CATEGORY",
    EVENT_INVALID_COORDS = "UI_CAL_ERR_COORDS",
    EVENT_COOLDOWN = "UI_CAL_ERR_COOLDOWN",
    EVENT_NOT_FOUND = "UI_CAL_ERR_NOT_FOUND",
    EVENT_NO_PERMISSION = "UI_CAL_ERR_NO_PERMISSION",
    EVENT_ALREADY_APPROVED = "UI_CAL_ERR_ALREADY_APPROVED",
    EVENT_INVALID_DATA = "UI_CAL_ERR_FAILED",
    EVENT_PLAYER_NOT_FOUND = "UI_CAL_ERR_FAILED",
    EVENT_CREATE_FAILED = "UI_CAL_ERR_FAILED",
}
local PERSONAL_COLUMNS = "id, title, description, start_at, end_at, all_day, location, coords, category, reminder"

---@type table<number, boolean>
local loadedSources = {}

---@type table<number, boolean>
local reminderSet = {}
local maxReminder = 0
---@type table<string, boolean>
local categorySet = {}
---@type table<string, string>
local categoryColor = {}

---Lookups of the Calendar settings (admin panel, App settings), built again after every edit there.
local function buildSets()
    reminderSet, maxReminder, categorySet, categoryColor = {}, 0, {}, {}
    for _, minutes in ipairs(config.calendar.reminderOptions) do
        reminderSet[minutes] = true
        if minutes > maxReminder then maxReminder = minutes end
    end
    for _, category in ipairs(config.calendar.categories) do
        categorySet[category.id] = true
        categoryColor[category.id] = category.color
    end
end
buildSets()
AdminPanel.OnReady(buildSets)
AdminPanel.OnApplied("appSettings", buildSets)

---@param label string|table<string, string>|nil
---@param id string
---@return string
local function resolveTypeLabel(label, id)
    if type(label) == "string" and label ~= "" then return label end
    if type(label) == "table" then
        return label[config.lang] or label.en or select(2, next(label)) or id
    end
    return id
end

---@return boolean
local function eventsEnabled()
    return config.calendar.useTgiannEvent and IsResourceStarted("tgiann-event")
end

---@param value any
---@return boolean
local function isBool(value)
    return value == true or value == 1
end

---@param value any
---@return boolean
local function isFiniteNumber(value)
    return type(value) == "number" and value == value and value > -math.huge and value < math.huge
end

---@param value any
---@return CalendarCoords?
local function sanitizeCoords(value)
    if type(value) ~= "table" then return nil end
    local x, y, z = (value.x --[[@as any]]), (value.y --[[@as any]]), (value.z --[[@as any]])
    if not isFiniteNumber(x) or not isFiniteNumber(y) or not isFiniteNumber(z) then return nil end
    if math.abs(x) > 100000 or math.abs(y) > 100000 or math.abs(z) > 100000 then return nil end
    return { x = x + 0.0, y = y + 0.0, z = z + 0.0 }
end

---@param value any
---@return string
local function trim(value)
    return TrimText(value) or ""
end

---@param text string
---@return integer?
local function charCount(text)
    return utf8.len(text)
end

---@param errorKey string?
---@return string
local function mapEventError(errorKey)
    return EVENT_ERRORS[errorKey] or "UI_CAL_ERR_FAILED"
end

---@param errorKey string
---@return CalendarResult
local function fail(errorKey)
    return { ok = false, error = errorKey }
end

---@param key any
---@return "p"|"e"|nil, integer?
local function parseKey(key)
    if type(key) ~= "string" then return nil end
    local kind, id = key:match("^([pe]):(%d+)$")
    if not kind then return nil end
    return kind, tonumber(id)
end

---@param row table
---@return CalendarEvent
local function toPersonal(row)
    local coords = type(row.coords) == "string" and row.coords ~= "" and json.decode(row.coords) or nil
    return {
        key = "p:" .. row.id,
        id = row.id,
        source = "personal",
        title = row.title,
        description = row.description or "",
        start = row.start_at,
        ["end"] = row.end_at,
        allDay = isBool(row.all_day),
        location = row.location or "",
        coords = sanitizeCoords(coords),
        category = row.category,
        mine = true,
        approved = true,
        reminder = row.reminder,
    }
end

---@param record TgiannEventRecord
---@param citizenId string
---@return CalendarEvent
local function toPublic(record, citizenId)
    return {
        key = "e:" .. record.id,
        id = record.id,
        source = "public",
        title = record.title or "",
        description = record.description or "",
        start = math.floor((record.unixTime or 0) * 1000),
        allDay = false,
        location = "",
        coords = sanitizeCoords(record.coords),
        category = record.type or "",
        image = type(record.img) == "string" and record.img ~= "" and record.img or nil,
        creatorName = record.creatorName,
        creatorImage = record.creatorImg,
        mine = record.creatorCitizenId == tostring(citizenId),
        approved = record.approved == true,
    }
end

---@param source number
---@return boolean
local function isEventAdmin(source)
    return exports["tgiann-event"]:IsAdmin(source) == true
end

---@param source number
---@param delta CalendarDelta
local function pushDelta(source, delta)
    TriggerClientEvent("tgiann-phone:calendarDelta", source, delta)
end

---@param accountId number
---@param exceptSource number
---@param delta CalendarDelta
local function pushToAccount(accountId, exceptSource, delta)
    Sessions.forEachOfAccount(accountId, function(session)
        if session.source ~= exceptSource and loadedSources[session.source] then
            pushDelta(session.source, delta)
        end
    end)
end

---@param source number
---@return PhoneSession?
local function readySession(source)
    if not PhoneApps.isEnabled("calendar") then return nil end
    return Sessions.getReady(source)
end

---@param session PhoneSession
---@param filter TgiannEventFilter
---@return TgiannEventRecord[]
local function fetchPublic(session, filter)
    filter.includePending = isEventAdmin(session.source)
    return exports["tgiann-event"]:GetEvents(filter) or {}
end

---@param account PhoneAccount
---@param record TgiannEventRecord
---@param messageKey string
local function notifyEventOwner(account, record, messageKey)
    Notifications.add(account, {
        app = "calendar",
        category = "event",
        title = record.title or "",
        message = t(messageKey),
    })
end

---`now`: epoch ms.
---`start`: epoch ms.
---@param now number
---@param start number
---@param reminder number?
---@return integer
local function reminderState(now, start, reminder)
    if reminder == nil or start < now then return 1 end
    return 0
end

---Returns `payload` (or an error key).
---@param data CalendarSavePayload
---@return table|string
local function sanitizeSave(data)
    local title = trim(data.title)
    local titleLength = charCount(title)
    if not titleLength or titleLength < 1 or titleLength > MAX_TITLE then return "UI_CAL_ERR_TITLE" end

    local description = type(data.description) == "string" and data.description or ""
    local descriptionLength = charCount(description)
    if not descriptionLength or descriptionLength > MAX_DESCRIPTION then return "UI_CAL_ERR_DESCRIPTION" end

    local location = trim(data.location)
    local locationLength = charCount(location)
    if not locationLength or locationLength > MAX_LOCATION then return "UI_CAL_ERR_LOCATION" end

    if not isFiniteNumber(data.start) or not isFiniteNumber(data["end"]) then return "UI_CAL_ERR_DATE" end
    local start, finish = math.floor(data.start), math.floor(data["end"])
    if start <= 0 or finish < start then return "UI_CAL_ERR_DATE" end
    if finish - start > MAX_SPAN_MS then return "UI_CAL_ERR_SPAN" end

    if type(data.category) ~= "string" or not categorySet[data.category] then return "UI_CAL_ERR_CATEGORY" end

    local reminder = nil
    if data.reminder ~= nil then
        if not isFiniteNumber(data.reminder) or not reminderSet[math.floor(data.reminder)] then return "UI_CAL_ERR_REMINDER" end
        reminder = math.floor(data.reminder)
    end

    local coords = sanitizeCoords(data.coords)
    return {
        title = title,
        description = description,
        location = location,
        start = start,
        finish = finish,
        allDay = data.allDay == true,
        coords = coords,
        category = data.category,
        reminder = reminder,
    }
end

lib.callback.register("tgiann-phone:calendarBoot", function(source)
    local session = readySession(source)
    local categories = {}
    local lang = GetLang()
    for i, category in ipairs(config.calendar.categories) do
        categories[i] = {
            id = category.id,
            label = rawget(lang, "UI_CAL_CAT_" .. category.id:upper()) or (category.label ~= "" and category.label) or category.id,
            icon = category.icon,
            color = category.color,
        }
    end

    ---@type CalendarBoot
    local boot = {
        eventsEnabled = false,
        isAdmin = false,
        needApproval = false,
        categories = categories,
        eventTypes = {},
        reminderOptions = config.calendar.reminderOptions,
    }
    if not session then return boot end
    loadedSources[source] = true

    if eventsEnabled() then
        local eventApi = exports["tgiann-event"]
        for i, entry in ipairs(eventApi:GetEventTypeList() or {}) do
            boot.eventTypes[i] = {
                id = entry.id,
                label = resolveTypeLabel(entry.label, entry.id),
                labels = type(entry.label) == "table" and entry.label or nil,
                icon = entry.icon or "",
                color = TYPE_PALETTE[(i - 1) % #TYPE_PALETTE + 1],
            }
        end
        boot.eventsEnabled = true
        boot.isAdmin = eventApi:IsAdmin(source) == true
        boot.needApproval = eventApi:NeedsApproval() == true
    end
    return boot
end)

lib.callback.register("tgiann-phone:calendarMonth",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" or not isFiniteNumber(data.from) or not isFiniteNumber(data.to) then
            return { events = {} }
        end
        loadedSources[source] = true

        local from = math.floor(data.from)
        local to = math.floor(data.to)
        if to < from then return { events = {} } end
        if to - from > MAX_RANGE_MS then to = from + MAX_RANGE_MS end

        ---@type CalendarEvent[]
        local events = {}
        local rows = MySQL.query.await(
            "SELECT " .. PERSONAL_COLUMNS .. " FROM tgiann_phone_calendar_events WHERE account_id = ? AND start_at <= ? AND end_at >= ? ORDER BY start_at LIMIT ?",
            { session.account.id, to, from, config.calendar.maxPersonalEvents }
        )
        for i = 1, #rows do
            events[#events + 1] = toPersonal(rows[i])
        end

        if eventsEnabled() then
            local records = fetchPublic(session, { from = math.floor(from / 1000), to = math.floor(to / 1000) })
            for i = 1, #records do
                events[#events + 1] = toPublic(records[i], session.citizenid)
            end
        end
        return { events = events }
    end)

lib.callback.register("tgiann-phone:calendarSave",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return fail("UI_CAL_ERR_FAILED") end

        local clean = sanitizeSave(data)
        if type(clean) == "string" then return fail(clean) end

        local accountId = session.account.id
        local now = os.time() * 1000
        local coordsJson = clean.coords and json.encode(clean.coords) or nil
        local id

        if data.id ~= nil then
            if not isFiniteNumber(data.id) then return fail("UI_CAL_ERR_NOT_FOUND") end
            id = math.floor(data.id)
            local old = MySQL.single.await(
                "SELECT start_at, reminder, reminded FROM tgiann_phone_calendar_events WHERE account_id = ? AND id = ?",
                { accountId, id }
            )
            if not old then return fail("UI_CAL_ERR_NOT_FOUND") end

            local reminded = reminderState(now, clean.start, clean.reminder)
            if old.start_at == clean.start and old.reminder == clean.reminder then
                reminded = isBool(old.reminded) and 1 or 0
            end
            MySQL.update.await(
                "UPDATE tgiann_phone_calendar_events SET title = ?, description = ?, start_at = ?, end_at = ?, all_day = ?, location = ?, coords = ?, category = ?, reminder = ?, reminded = ?, updated_at = ? WHERE account_id = ? AND id = ?",
                { clean.title, clean.description, clean.start, clean.finish, clean.allDay and 1 or 0, clean.location, coordsJson, clean.category, clean.reminder, reminded, now, accountId, id }
            )
        else
            local count = MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_calendar_events WHERE account_id = ?", { accountId })
            if count >= config.calendar.maxPersonalEvents then return fail("UI_CAL_ERR_LIMIT") end

            id = MySQL.insert.await(
                "INSERT INTO tgiann_phone_calendar_events (account_id, title, description, start_at, end_at, all_day, location, coords, category, reminder, reminded, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                { accountId, clean.title, clean.description, clean.start, clean.finish, clean.allDay and 1 or 0, clean.location, coordsJson, clean.category, clean.reminder, reminderState(now, clean.start, clean.reminder), now, now }
            )
            if not id then return fail("UI_CAL_ERR_FAILED") end
        end

        ---@type CalendarEvent
        local event = toPersonal({
            id = id,
            title = clean.title,
            description = clean.description,
            start_at = clean.start,
            end_at = clean.finish,
            all_day = clean.allDay,
            location = clean.location,
            coords = coordsJson,
            category = clean.category,
            reminder = clean.reminder,
        })
        pushToAccount(accountId, source, { type = "upsert", event = event })
        return { ok = true, event = event }
    end)

lib.callback.register("tgiann-phone:calendarDelete",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return fail("UI_CAL_ERR_FAILED") end

        local kind, id = parseKey(data.key)
        if not kind or not id then return fail("UI_CAL_ERR_NOT_FOUND") end

        if kind == "p" then
            local affected = MySQL.update.await(
                "DELETE FROM tgiann_phone_calendar_events WHERE account_id = ? AND id = ?",
                { session.account.id, id }
            )
            if affected == 0 then return fail("UI_CAL_ERR_NOT_FOUND") end
            pushToAccount(session.account.id, source, { type = "remove", key = data.key })
            return { ok = true }
        end

        if not eventsEnabled() then return fail("UI_CAL_ERR_EVENTS_OFF") end
        local ok, errorKey = exports["tgiann-event"]:DeleteEvent(source, id)
        if not ok then return fail(mapEventError(errorKey)) end
        return { ok = true }
    end)

lib.callback.register("tgiann-phone:calendarPublish",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return fail("UI_CAL_ERR_FAILED") end
        if not eventsEnabled() then return fail("UI_CAL_ERR_EVENTS_OFF") end

        if type(data.title) ~= "string" then return fail("UI_CAL_ERR_TITLE") end
        if type(data.description) ~= "string" then return fail("UI_CAL_ERR_DESCRIPTION") end
        if type(data.image) ~= "string" then return fail("UI_CAL_ERR_IMAGE") end
        if not isFiniteNumber(data.start) then return fail("UI_CAL_ERR_DATE") end
        if type(data.category) ~= "string" then return fail("UI_CAL_ERR_CATEGORY") end
        local coords = sanitizeCoords(data.coords)
        if not coords then return fail("UI_CAL_ERR_COORDS") end

        local eventApi = exports["tgiann-event"]
        local id, errorKey = eventApi:CreateEvent(source, {
            eventName = trim(data.title),
            imgUrl = trim(data.image),
            date = math.floor(data.start),
            selectedEventType = data.category,
            description = data.description,
            coords = coords,
        })
        if not id then return fail(mapEventError(errorKey)) end

        local record = eventApi:GetEvent(id)
        if not record then return { ok = true } end
        if record.approved ~= true then
            notifyEventOwner(session.account, record, "CALENDAR_EVENT_SUBMITTED")
            if not isEventAdmin(source) then return { ok = true } end
        end
        return { ok = true, event = toPublic(record, session.citizenid) }
    end)

lib.callback.register("tgiann-phone:calendarApprove",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" or not isFiniteNumber(data.id) then return fail("UI_CAL_ERR_FAILED") end
        if not eventsEnabled() then return fail("UI_CAL_ERR_EVENTS_OFF") end

        local id = math.floor(data.id)
        local eventApi = exports["tgiann-event"]
        local ok, errorKey = eventApi:ApproveEvent(source, id)
        if not ok then return fail(mapEventError(errorKey)) end

        local record = eventApi:GetEvent(id)
        if not record then return { ok = true } end
        return { ok = true, event = toPublic(record, session.citizenid) }
    end)

lib.callback.register("tgiann-phone:calendarBrowse",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" or not eventsEnabled() then return { events = {} } end

        local nowSec = os.time()
        ---@type any
        local mode = data.filter
        if mode == "pending" and not isEventAdmin(source) then return { events = {} } end
        ---@type TgiannEventFilter
        local filter = {}
        if mode == "today" then
            local date = os.date("*t", nowSec)
            local dayStart = os.time({ year = date.year, month = date.month, day = date.day, hour = 0, min = 0, sec = 0 })
            filter.from = dayStart
            filter.to = dayStart + 86399
        elseif mode == "upcoming" then
            filter.from = nowSec
        elseif mode == "expired" then
            filter.to = nowSec
        elseif mode ~= "mine" and mode ~= "pending" then
            return { events = {} }
        end

        local typeSet
        if type(data.types) == "table" and #data.types > 0 then
            typeSet = {}
            for i = 1, math.min(#data.types, 64) do
                if type(data.types[i]) == "string" then typeSet[data.types[i]] = true end
            end
        end

        local query = type(data.query) == "string" and trim(data.query):sub(1, MAX_QUERY):lower() or ""

        local records = fetchPublic(session, filter)
        local first, last, step = 1, #records, 1
        if mode == "expired" then first, last, step = #records, 1, -1 end

        ---@type CalendarEvent[]
        local events = {}
        for i = first, last, step do
            local record = records[i]
            local visible = (mode ~= "mine" or record.creatorCitizenId == tostring(session.citizenid))
                and (mode ~= "pending" or record.approved ~= true)
                and (not typeSet or typeSet[record.type])
                and (query == "" or (record.title or ""):lower():find(query, 1, true) ~= nil)
            if visible then
                events[#events + 1] = toPublic(record, session.citizenid)
                if #events >= MAX_BROWSE then break end
            end
        end
        return { events = events }
    end)

lib.callback.register("tgiann-phone:calendarStats",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" or not eventsEnabled() then return { ok = false } end
        if not STAT_PERIODS[data.period] then return { ok = false } end
        local stats = exports["tgiann-event"]:GetStats(data.period)
        if type(stats) ~= "table" then return { ok = false } end
        if not isEventAdmin(source) then stats.pending = nil end
        return stats
    end)

AddEventHandler("tgiann-event:server:eventChanged",
    ---@param action "created"|"approved"|"deleted"
    ---@param record TgiannEventRecord
    function(action, record)
        if not PhoneApps.isEnabled("calendar") or not config.calendar.useTgiannEvent then return end
        if type(record) ~= "table" or not isFiniteNumber(record.id) then return end

        if action == "deleted" then
            local delta = { type = "remove", key = "e:" .. record.id }
            for source, session in pairs(Sessions.bySource) do
                if loadedSources[source] and session.status == "ready" and session.account then
                    pushDelta(source, delta)
                end
            end
            return
        end

        if action ~= "created" and action ~= "approved" then return end
        local ownerNotified = action ~= "approved"
        for source, session in pairs(Sessions.bySource) do
            if session.status == "ready" and session.account then
                if loadedSources[source] and (record.approved == true or isEventAdmin(source)) then
                    pushDelta(source, { type = "upsert", event = toPublic(record, session.citizenid) })
                end
                if not ownerNotified and tostring(session.citizenid) == record.creatorCitizenId then
                    ownerNotified = true
                    notifyEventOwner(session.account, record, "CALENDAR_EVENT_APPROVED")
                end
            end
        end
    end)

AddEventHandler("playerDropped", function()
    loadedSources[source] = nil
end)

---@param remainingMs number
---@return string
local function reminderMessage(remainingMs)
    local minutes = math.ceil(remainingMs / 60000)
    if minutes <= 0 then return t("CALENDAR_REMINDER_NOW") end
    if minutes < 60 then return t("CALENDAR_REMINDER_MINUTES", minutes) end
    local hours = math.floor(minutes / 60 + 0.5)
    if minutes < 1440 then
        if hours == 1 then return t("CALENDAR_REMINDER_HOUR") end
        return t("CALENDAR_REMINDER_HOURS", hours)
    end
    local days = math.floor(minutes / 1440 + 0.5)
    if days == 1 then return t("CALENDAR_REMINDER_DAY") end
    return t("CALENDAR_REMINDER_DAYS", days)
end

local function processReminders()
    local now = os.time() * 1000
    local rows = MySQL.query.await(
        "SELECT id, account_id, title, start_at, end_at, all_day, location, category, reminder FROM tgiann_phone_calendar_events WHERE reminded = 0 AND start_at <= ? ORDER BY start_at LIMIT 200",
        { now + maxReminder * 60000 }
    )

    local stale = {}
    for i = 1, #rows do
        local row = rows[i]
        if row.reminder == nil or row.start_at < now - REMINDER_GRACE_MS then
            stale[#stale + 1] = row.id
        elseif row.start_at - row.reminder * 60000 <= now then
            local affected = MySQL.update.await(
                "UPDATE tgiann_phone_calendar_events SET reminded = 1 WHERE id = ? AND reminded = 0 AND start_at = ? AND reminder = ?",
                { row.id, row.start_at, row.reminder }
            )
            local account = affected > 0 and Accounts.getById(row.account_id)
            if account then
                local location = row.location ~= "" and row.location or nil
                local message = reminderMessage(row.start_at - now)
                ---@type CalendarReminderClickData
                local clickData = {
                    type = "calendar",
                    key = "p:" .. row.id,
                    start = row.start_at,
                    ["end"] = row.end_at,
                    allDay = isBool(row.all_day),
                    location = location,
                    color = categoryColor[row.category],
                }
                Notifications.add(account, {
                    app = "calendar",
                    category = "reminder",
                    title = row.title,
                    message = location and (message .. " · " .. location) or message,
                    clickData = clickData,
                })
            end
        end
    end

    if #stale > 0 then
        MySQL.update.await(
            "UPDATE tgiann_phone_calendar_events SET reminded = 1 WHERE id IN (" .. string.rep("?,", #stale):sub(1, -2) .. ")",
            stale
        )
    end
end

CreateThread(function()
    while true do
        Wait(REMINDER_TICK_MS)
        -- the Apps tab can turn the calendar on or off at any time
        if PhoneApps.isEnabled("calendar") then processReminders() end
    end
end)
