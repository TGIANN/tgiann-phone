---Find > People: location sharing between accounts, share requests, the live people loop and last known positions.

local MapsShare = {}

local APP = "maps"
local REQUEST_TTL_MS = 24 * 60 * 60 * 1000
local REQUEST_RENOTIFY_MS = 60 * 1000
local LAST_SAVE_MS = 30 * 1000

---A share pointing at a viewer: the share's row id, its owner's account id, when it ends (epoch ms).
---@alias MapsActiveShare { id: number, owner: number, expiresAt?: number }
---A last position written to tgiann_phone_location_last.
---@alias MapsLastSave { accountId: number, x: number, y: number, heading: number, updatedAt: number }

---watcher source -> viewer account id.
---@type table<number, number>
local watchers = {}
---watcher source -> signature of the last pushed list.
---@type table<number, string>
local lastSent = {}
---viewer account id -> shares pointing at it.
---@type table<number, MapsActiveShare[]>
local sharesByTarget = {}
---viewer account id -> cache generation (a load started before a change is dropped).
---@type table<number, number>
local cacheGen = {}
---}> owner account id -> last known position.
---@type table<number, { x: number, y: number, heading: number, updatedAt: number }>
local lastKnown = {}
---owner account ids already looked up in tgiann_phone_location_last.
---@type table<number, true>
local lastKnownLoaded = {}
---owner account id -> ms of the last tgiann_phone_location_last write.
---@type table<number, number>
local lastSaved = {}
---source -> account id of its ready session.
---@type table<number, number>
local readyAccount = {}
local loopRunning = false

---@param value number
---@return number
local function round(value)
    return math.floor(value * 100 + 0.5) / 100
end

---Returns `valid`, `expiresAt` (epoch ms, nil = never).
---@param duration any
---@return boolean, number?
function MapsShare.expiresFor(duration)
    local allowed = false
    for _, entry in ipairs(config.maps.shareDurations) do
        if entry == duration then
            allowed = true
            break
        end
    end
    if not allowed then return false, nil end
    if duration == "1h" then return true, (os.time() + 3600) * 1000 end
    if duration == "eod" then
        local date = os.date("*t") --@as osdate
        date.hour, date.min, date.sec = 23, 59, 59
        return true, os.time(date) * 1000
    end
    if duration == "forever" then return true, nil end
    return false, nil
end

---@param accountId number
local function pushChanged(accountId)
    Sessions.forEachOfAccount(accountId, function(session)
        TriggerClientEvent("tgiann-phone:mapsSharesChanged", session.source)
    end)
end

---@param accountId number
local function invalidate(accountId)
    sharesByTarget[accountId] = nil
    cacheGen[accountId] = (cacheGen[accountId] or 0) + 1
end

---@param ownerId number
---@param targetId number
local function sharesChanged(ownerId, targetId)
    invalidate(targetId)
    pushChanged(ownerId)
    pushChanged(targetId)
end

---LocationShare as seen by the viewer; nil when the other account is gone.
---@param id number
---@param otherId number
---@param expiresAt number?
---@param since number
---@return table?
local function toShare(id, otherId, expiresAt, since)
    local other = Accounts.getById(otherId)
    if not other then return nil end
    local name, avatarUrl = MapsServer.profileOf(other)
    return {
        id = id,
        number = other:getNumber() or "",
        name = name,
        avatarUrl = avatarUrl,
        expiresAt = expiresAt,
        since = since,
    }
end

---Deletes the account's expired shares and tells the other side.
---@param accountId number
local function pruneExpired(accountId)
    local rows = MySQL.query.await(
        "SELECT id, owner_account, target_account FROM tgiann_phone_location_shares WHERE (owner_account = ? OR target_account = ?) AND expires_at IS NOT NULL AND expires_at <= ?",
        { accountId, accountId, MapsServer.now() }
    ) or {}
    if #rows == 0 then return end
    local ids = {}
    for i = 1, #rows do ids[i] = rows[i].id end
    MySQL.update.await("DELETE FROM tgiann_phone_location_shares WHERE id IN (?)", { ids })
    for _, row in ipairs(rows) do
        invalidate(row.target_account)
        pushChanged(row.owner_account == accountId and row.target_account or row.owner_account)
    end
end

---Creates or refreshes the share owner -> target; the target is told about a new share.
---`session`: owner.
---Returns `share`.
---@param session PhoneSession
---@param target PhoneAccount
---@param expiresAt number?
---@return table?
local function startShare(session, target, expiresAt)
    local ownerId = session.account.id
    local existing = MySQL.scalar.await(
        "SELECT id FROM tgiann_phone_location_shares WHERE owner_account = ? AND target_account = ?",
        { ownerId, target.id }
    )
    if existing then
        MySQL.update.await("UPDATE tgiann_phone_location_shares SET expires_at = NULLIF(?, 0) WHERE id = ?", { expiresAt or 0, existing })
    else
        MySQL.insert.await(
            "INSERT IGNORE INTO tgiann_phone_location_shares (owner_account, target_account, expires_at, created_at) VALUES (?, ?, NULLIF(?, 0), ?)",
            { ownerId, target.id, expiresAt or 0, MapsServer.now() }
        )
    end
    local row = MySQL.single.await(
        "SELECT id, expires_at, created_at FROM tgiann_phone_location_shares WHERE owner_account = ? AND target_account = ?",
        { ownerId, target.id }
    )
    if not row then return nil end
    MySQL.update.await("DELETE FROM tgiann_phone_location_requests WHERE from_account = ? AND to_account = ?", { target.id, ownerId })

    if not existing then
        local _, avatarUrl = MapsServer.profileOf(session.account)
        Notifications.add(target, {
            app = APP,
            category = "location",
            title = session:getDisplayName(),
            message = t("MAPS_NOTIF_SHARE_STARTED"),
            avatarUrl = avatarUrl or "",
            clickData = { app = APP, tab = "find", number = session:getNumber() },
        })
    end
    sharesChanged(ownerId, target.id)
    return toShare(row.id, target.id, row.expires_at, row.created_at)
end

---Target account behind a number coming from the NUI.
---Returns `target`, `error`.
---@param session PhoneSession
---@param value any
---@return PhoneAccount?, string?
local function targetOf(session, value)
    local number = MapsServer.number(value)
    local target = number and Accounts.getByNumber(number) or nil
    if not target then return nil, "UI_MAPS_ERR_NO_NUMBER" end
    if target.id == session.account.id then return nil, "UI_MAPS_ERR_SELF" end
    return target
end

lib.callback.register("tgiann-phone:mapsPeopleBoot", function(source)
    local result = { sharingWith = {}, sharedWithMe = {}, requests = {} }
    local session = MapsServer.session(source)
    if not session then return result end
    local accountId = session.account.id
    pruneExpired(accountId)

    local rows = MySQL.query.await(
        "SELECT id, owner_account, target_account, expires_at, created_at FROM tgiann_phone_location_shares WHERE owner_account = ? OR target_account = ? ORDER BY id DESC",
        { accountId, accountId }
    ) or {}
    for _, row in ipairs(rows) do
        if row.owner_account == accountId then
            result.sharingWith[#result.sharingWith + 1] = toShare(row.id, row.target_account, row.expires_at, row.created_at)
        else
            result.sharedWithMe[#result.sharedWithMe + 1] = toShare(row.id, row.owner_account, row.expires_at, row.created_at)
        end
    end

    MySQL.update.await(
        "DELETE FROM tgiann_phone_location_requests WHERE to_account = ? AND created_at <= ?",
        { accountId, MapsServer.now() - REQUEST_TTL_MS }
    )
    local requests = MySQL.query.await(
        "SELECT id, from_account, created_at FROM tgiann_phone_location_requests WHERE to_account = ? ORDER BY id DESC",
        { accountId }
    ) or {}
    for _, row in ipairs(requests) do
        local from = Accounts.getById(row.from_account)
        if from then
            local name, avatarUrl = MapsServer.profileOf(from)
            result.requests[#result.requests + 1] = {
                id = row.id,
                number = from:getNumber() or "",
                name = name,
                avatarUrl = avatarUrl,
                time = row.created_at,
            }
        end
    end
    return result
end)

lib.callback.register("tgiann-phone:mapsShareStart",
    ---@param data any
    function(source, data)
        if config.locationSharing == false then return { ok = false, error = "UI_LOCATION_SHARING_OFF" } end
        local session = MapsServer.session(source)
        if not session or type(data) ~= "table" then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        local target, err = targetOf(session, data.number)
        if not target then return { ok = false, error = err } end
        local valid, expiresAt = MapsShare.expiresFor(data.duration)
        if not valid then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        local share = startShare(session, target, expiresAt)
        if not share then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        return { ok = true, share = share }
    end)

lib.callback.register("tgiann-phone:mapsShareStop",
    ---@param data any
    function(source, data)
        local session = MapsServer.session(source)
        local id = type(data) == "table" and tonumber(data.id) or nil
        if not session or not id then return { ok = false } end
        local accountId = session.account.id
        local row = MySQL.single.await(
            "SELECT owner_account, target_account FROM tgiann_phone_location_shares WHERE id = ? AND (owner_account = ? OR target_account = ?)",
            { id, accountId, accountId }
        )
        if not row then return { ok = true } end
        MySQL.update.await("DELETE FROM tgiann_phone_location_shares WHERE id = ?", { id })
        sharesChanged(row.owner_account, row.target_account)
        return { ok = true }
    end)

lib.callback.register("tgiann-phone:mapsShareRequest",
    ---@param data any
    function(source, data)
        if config.locationSharing == false then return { ok = false, error = "UI_LOCATION_SHARING_OFF" } end
        local session = MapsServer.session(source)
        if not session or type(data) ~= "table" then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        local target, err = targetOf(session, data.number)
        if not target then return { ok = false, error = err } end
        local accountId = session.account.id
        local now = MapsServer.now()

        local sharing = MySQL.scalar.await(
            "SELECT 1 FROM tgiann_phone_location_shares WHERE owner_account = ? AND target_account = ? AND (expires_at IS NULL OR expires_at > ?) LIMIT 1",
            { target.id, accountId, now }
        )
        if sharing then return { ok = true } end

        local existing = MySQL.single.await(
            "SELECT id, created_at FROM tgiann_phone_location_requests WHERE from_account = ? AND to_account = ?",
            { accountId, target.id }
        )
        if existing and now - existing.created_at < REQUEST_RENOTIFY_MS then return { ok = true } end

        local id
        if existing then
            id = existing.id
            MySQL.update.await("UPDATE tgiann_phone_location_requests SET created_at = ? WHERE id = ?", { now, id })
        else
            id = MySQL.insert.await(
                "INSERT INTO tgiann_phone_location_requests (from_account, to_account, created_at) VALUES (?, ?, ?)",
                { accountId, target.id, now }
            )
        end
        if not id then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end

        local _, avatarUrl = MapsServer.profileOf(session.account)
        Notifications.add(target, {
            app = APP,
            category = "location",
            title = session:getDisplayName(),
            message = t("MAPS_NOTIF_SHARE_REQUEST"),
            avatarUrl = avatarUrl or "",
            clickData = { app = APP, tab = "find", request = id },
        })
        pushChanged(target.id)
        return { ok = true }
    end)

lib.callback.register("tgiann-phone:mapsShareRespond",
    ---@param data any
    function(source, data)
        if config.locationSharing == false then return { ok = false, error = "UI_LOCATION_SHARING_OFF" } end
        local session = MapsServer.session(source)
        local id = type(data) == "table" and tonumber(data.id) or nil
        if not session or not id then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        local accountId = session.account.id
        local row = MySQL.single.await(
            "SELECT id, from_account FROM tgiann_phone_location_requests WHERE id = ? AND to_account = ?",
            { id, accountId }
        )
        if not row then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end

        if data.accept ~= true then
            MySQL.update.await("DELETE FROM tgiann_phone_location_requests WHERE id = ?", { id })
            return { ok = true }
        end

        local valid, expiresAt = MapsShare.expiresFor(data.duration or config.maps.shareDurations[1])
        if not valid then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        local requester = Accounts.getById(row.from_account)
        if not requester then
            MySQL.update.await("DELETE FROM tgiann_phone_location_requests WHERE id = ?", { id })
            return { ok = false, error = "UI_MAPS_ERR_FAILED" }
        end
        if not startShare(session, requester, expiresAt) then return { ok = false, error = "UI_MAPS_ERR_FAILED" } end
        return { ok = true }
    end)

---Active shares pointing at a viewer (cached); expired ones are deleted and both sides told.
---@param accountId number
---@param now number
---@return MapsActiveShare[]
local function activeShares(accountId, now)
    ---@type MapsActiveShare[]?
    local shares = sharesByTarget[accountId]
    if not shares then
        local gen = cacheGen[accountId]
        local rows = MySQL.query.await(
            "SELECT id, owner_account, expires_at FROM tgiann_phone_location_shares WHERE target_account = ?",
            { accountId }
        ) or {}
        shares = {}
        for i = 1, #rows do
            shares[i] = { id = rows[i].id, owner = rows[i].owner_account, expiresAt = rows[i].expires_at }
        end
        if cacheGen[accountId] == gen then sharesByTarget[accountId] = shares end
    end

    ---@type MapsActiveShare[], MapsActiveShare[]
    local active, expired = {}, {}
    for _, share in ipairs(shares) do
        if share.expiresAt and share.expiresAt <= now then
            expired[#expired + 1] = share
        else
            active[#active + 1] = share
        end
    end
    if #expired > 0 then
        for _, share in ipairs(expired) do
            MySQL.update("DELETE FROM tgiann_phone_location_shares WHERE id = ?", { share.id })
            pushChanged(share.owner)
        end
        invalidate(accountId)
        sharesByTarget[accountId] = active
        pushChanged(accountId)
    end
    return active
end

---Loads the saved positions of owners not seen yet in one query.
---@param ownerIds number[]
local function loadLastKnown(ownerIds)
    ---@type number[], string[]
    local missing, placeholders = {}, {}
    for _, id in ipairs(ownerIds) do
        if not lastKnownLoaded[id] then
            lastKnownLoaded[id] = true
            missing[#missing + 1] = id
            placeholders[#placeholders + 1] = "?"
        end
    end
    if #missing == 0 then return end
    local rows = MySQL.query.await(
        ("SELECT account_id, x, y, heading, updated_at FROM tgiann_phone_location_last WHERE account_id IN (%s)"):format(table.concat(placeholders, ", ")),
        missing
    ) or {}
    for _, row in ipairs(rows) do
        if not lastKnown[row.account_id] then
            lastKnown[row.account_id] = { x = row.x, y = row.y, heading = row.heading, updatedAt = row.updated_at }
        end
    end
end

---@param saves MapsLastSave[]
local function writeLastKnown(saves)
    if #saves == 0 then return end
    ---@type string[], number[]
    local values, params = {}, {}
    for _, save in ipairs(saves) do
        values[#values + 1] = "(?, ?, ?, ?, ?)"
        params[#params + 1] = save.accountId
        params[#params + 1] = save.x
        params[#params + 1] = save.y
        params[#params + 1] = save.heading
        params[#params + 1] = save.updatedAt
    end
    MySQL.query(
        ("INSERT INTO tgiann_phone_location_last (account_id, x, y, heading, updated_at) VALUES %s ON DUPLICATE KEY UPDATE x = VALUES(x), y = VALUES(y), heading = VALUES(heading), updated_at = VALUES(updated_at)"):format(table.concat(values, ", ")),
        params
    )
end

---Live position of a player's ped (OneSync), nil without a ped.
---@param source number
---@return { x: number, y: number, heading: number }?
local function pedPosition(source)
    local ped = GetPlayerPed(source)
    if ped == 0 then return nil end
    local coords = GetEntityCoords(ped)
    return { x = round(coords.x), y = round(coords.y), heading = round(GetEntityHeading(ped)) }
end

---Pushes PersonLocation[] to every watcher (or only one), skipping unchanged lists.
---@param only? number
local function tick(only)
    local now = MapsServer.now()
    ---@type { source: number, accountId: number }[]
    local list = {}
    for src, accountId in pairs(watchers) do
        if not only or only == src then
            local session = Sessions.bySource[src]
            if not session or session.status ~= "ready" or not session.account or session.account.id ~= accountId then
                watchers[src] = nil
                lastSent[src] = nil
            else
                list[#list + 1] = { source = src, accountId = accountId }
            end
        end
    end
    if #list == 0 then return end

    -- turned off in the admin panel: watchers get an empty list once (turning it on again differs from it)
    if config.locationSharing == false then
        for _, watcher in ipairs(list) do
            if lastSent[watcher.source] ~= "" then
                lastSent[watcher.source] = ""
                TriggerClientEvent("tgiann-phone:mapsPeople", watcher.source, {})
            end
        end
        return
    end

    ---@type table<number, number>
    local sourceOfAccount = {}
    for src, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session.account and not sourceOfAccount[session.account.id] then
            sourceOfAccount[session.account.id] = src
        end
    end

    ---@type table<number, MapsActiveShare[]>, number[], table<number, true>
    local sharesOf, owners, ownerSeen = {}, {}, {}
    for _, watcher in ipairs(list) do
        local shares = sharesOf[watcher.accountId] or activeShares(watcher.accountId, now)
        sharesOf[watcher.accountId] = shares
        for _, share in ipairs(shares) do
            if not ownerSeen[share.owner] then
                ownerSeen[share.owner] = true
                owners[#owners + 1] = share.owner
            end
        end
    end

    ---@type number[]
    local offline = {}
    for _, ownerId in ipairs(owners) do
        if not sourceOfAccount[ownerId] then offline[#offline + 1] = ownerId end
    end
    loadLastKnown(offline)

    ---@type table<number, PersonLocation>, MapsLastSave[]
    local people, saves = {}, {}
    for _, ownerId in ipairs(owners) do
        local account = Accounts.getById(ownerId)
        local src = sourceOfAccount[ownerId]
        local position = src and pedPosition(src) or nil
        if account and position then
            lastKnown[ownerId] = { x = position.x, y = position.y, heading = position.heading, updatedAt = now }
            lastKnownLoaded[ownerId] = true
            if now - (lastSaved[ownerId] or 0) >= LAST_SAVE_MS then
                lastSaved[ownerId] = now
                saves[#saves + 1] = { accountId = ownerId, x = position.x, y = position.y, heading = position.heading, updatedAt = now }
            end
            people[ownerId] = { number = account:getNumber() or "", x = position.x, y = position.y, heading = position.heading, updatedAt = now, online = true }
        elseif account and lastKnown[ownerId] then
            local last = lastKnown[ownerId]
            people[ownerId] = { number = account:getNumber() or "", x = last.x, y = last.y, heading = last.heading, updatedAt = last.updatedAt, online = false }
        end
    end
    writeLastKnown(saves)

    for _, watcher in ipairs(list) do
        if watchers[watcher.source] == watcher.accountId then
            ---@type PersonLocation[], string[]
            local payload, parts = {}, {}
            for _, share in ipairs(sharesOf[watcher.accountId]) do
                local person = people[share.owner]
                if person then
                    payload[#payload + 1] = person
                    parts[#parts + 1] = ("%s:%d:%d:%d:%s"):format(person.number, math.floor(person.x), math.floor(person.y), math.floor((person.heading or 0) / 5), person.online and "1" or "0")
                end
            end
            local signature = table.concat(parts, ";")
            if lastSent[watcher.source] ~= signature then
                lastSent[watcher.source] = signature
                TriggerClientEvent("tgiann-phone:mapsPeople", watcher.source, payload)
            end
        end
    end
end

local function startLoop()
    if loopRunning then return end
    loopRunning = true
    CreateThread(function()
        while next(watchers) do
            tick()
            Wait(config.maps.peopleUpdateInterval)
        end
        loopRunning = false
    end)
end

lib.callback.register("tgiann-phone:mapsPeopleWatch",
    ---@param data any
    function(source, data)
        local session = MapsServer.session(source)
        if not session or type(data) ~= "table" then return { ok = false } end
        lastSent[source] = nil
        if data.on ~= true then
            watchers[source] = nil
            return { ok = true }
        end
        watchers[source] = session.account.id
        if loopRunning then
            CreateThread(function() tick(source) end)
        else
            startLoop()
        end
        return { ok = true }
    end)

---Keeps the last known position of an account that shares its location (player leaving / switching account).
---@param accountId number
---@param position { x: number, y: number, heading: number }
local function saveIfSharing(accountId, position)
    local now = MapsServer.now()
    local sharing = MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_location_shares WHERE owner_account = ? AND (expires_at IS NULL OR expires_at > ?) LIMIT 1",
        { accountId, now }
    )
    if not sharing then return end
    lastKnown[accountId] = { x = position.x, y = position.y, heading = position.heading, updatedAt = now }
    lastKnownLoaded[accountId] = true
    lastSaved[accountId] = now
    writeLastKnown({ { accountId = accountId, x = position.x, y = position.y, heading = position.heading, updatedAt = now } })
end

---@param accountId number?
---@param source number
local function leaveAccount(accountId, source)
    if not accountId then return end
    local position = pedPosition(source)
    if not position then return end
    CreateThread(function() saveIfSharing(accountId, position) end)
end

AddEventHandler("tgiann-phone:hook:sessionChanged", function(playerId)
    local session = Sessions.bySource[playerId]
    local accountId = session and session.status == "ready" and session.account and session.account.id or nil
    local previous = readyAccount[playerId]
    readyAccount[playerId] = accountId
    if previous ~= accountId then leaveAccount(previous, playerId) end
end)

AddEventHandler("tgiann-phone:hook:sessionDestroyed", function(playerId)
    watchers[playerId] = nil
    lastSent[playerId] = nil
    local previous = readyAccount[playerId]
    readyAccount[playerId] = nil
    leaveAccount(previous, playerId)
end)
