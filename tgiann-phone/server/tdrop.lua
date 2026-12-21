---TDrop: share a phone number, a note, a map location or a gallery photo / video with nearby
---players (Nearby share). Requests are transient (never stored): every receiver gets an actions
---banner, accepting saves the payload server-side (contact into their phone store, note into their
---notebook, media into their gallery) or hands the location to the UI (opens Maps). Each request has its own timer.

---@class (exact) TDropRequest
---@field kind "number"|"note"|"location"|"media"|"app"
---@field from number sender source
---@field fromAccountId number sender phone account id (note lookups survive relogs)
---@field target number receiver source
---@field number? string shared raw number (kind "number")
---@field name string display name (contact name / note title)
---@field noteId? number shared note id on the sender's account (kind "note")
---@field noteBody? string note text a script shares directly (kind "note" without noteId)
---@field location? { x: number, y: number, label?: string } shared map point (kind "location")
---@field media? { url: string, type: "image"|"video", orientation: string } shared gallery item (kind "media")
---@field app? { id: string, message: any } custom app content (kind "app"): accepting opens the app with message

---@alias TDropResultStatus "accepted"|"declined"|"timeout"|"cancelled"|"failed"

---@type table<number, TDropRequest>
local pending = {}
-- Offset keeps the banner id (-requestId) clear of UI fallback ids and POS request ids
local nextRequestId = 2000000
-- Keep in sync with server/notes.lua
local MAX_CANCEL_BATCH = 32
-- Keep in sync with server/camera.lua
local MAX_MEDIA_URL = 500
local MAX_APP_MESSAGE = 2000

---@param session PhoneSession?
---@return boolean
local function isDiscoverable(session)
    if not session or session.status ~= "ready" or not session.account then return false end
    return session.account.settings.tDropEnabled == true
end

---@param session PhoneSession
---@return string
local function displayName(session)
    local profileName = session.account.settings.profileName
    if type(profileName) == "string" and profileName ~= "" then return profileName end
    return tgiLib.getCharacterName(session.xPlayer)
end

---@param a number
---@param b number
---@return boolean
local function withinRange(a, b)
    local pedA, pedB = GetPlayerPed(a), GetPlayerPed(b)
    if pedA == 0 or pedB == 0 then return false end
    return #(GetEntityCoords(pedA) - GetEntityCoords(pedB)) <= config.tDrop.range + 2.0
end

---Tells the sender the outcome. The receiver's banner is pulled unless the receiver answered it themselves.
---@param requestId number
---@param request TDropRequest
---@param status TDropResultStatus
---@param receiverAnswered? boolean
local function report(requestId, request, status, receiverAnswered)
    TriggerClientEvent("tgiann-phone:tdropResult", request.from, { requestId = requestId, status = status })
    if not receiverAnswered then
        TriggerClientEvent("tgiann-phone:removeNotification", request.target, -requestId)
    end
end

---Closes a still pending request (timeout, cancel, player drop).
---@param requestId number
---@param status TDropResultStatus
local function finishRequest(requestId, status)
    local request = pending[requestId]
    if not request then return end
    pending[requestId] = nil
    report(requestId, request, status)
end

---Nearby TDrop-discoverable players out of the client's candidate list.
lib.callback.register("tgiann-phone:tdropNearby",
    ---@param candidates any
    function(source, candidates)
        if not config.tDrop.active or type(candidates) ~= "table" then return { ok = false } end
        local sender = Sessions.getReady(source)
        if not sender then return { ok = false } end

        local targets = {}
        for i = 1, math.min(#candidates, 32) do
            local src = tonumber(candidates[i])
            if src and src ~= source then
                local session = Sessions.get(src)
                if session and isDiscoverable(session) and withinRange(source, src) then
                    local number = session:getNumber()
                    local photo = number and ContactPhotos.forViewer(source, number) or ContactPhotos.sharedUrlOf(session.account.settings) or nil
                    targets[#targets + 1] = { src = src, name = displayName(session), avatarUrl = photo }
                end
            end
        end
        return { ok = true, targets = targets }
    end)

---Sends a share request to one player, who gets an actions banner. A script share (scripted) skips the range
---and the receiver's TDrop switch, and may send a note's text directly (title + body).
---Returns `result` ({ ok, requestId?, timeout?, error? }).
---@param source number
---@param data table
---@param scripted? boolean
---@return table
function TDropSend(source, data, scripted)
    if not config.tDrop.active or type(data) ~= "table" then return { ok = false } end
    local sender = Sessions.getReady(source)
    if not sender then return { ok = false } end

    local target = tonumber(data.target)
    if not target or target == source then return { ok = false } end

    ---@type TDropRequest
    local request
    local message, detail
    if data.kind == "note" and scripted and type(data.body) == "string" then
        -- the note column is utf8mb4: invalid UTF-8 from a script is refused before the receiver is asked
        if not utf8.len(data.body) then return { ok = false } end
        local title = type(data.title) == "string" and CleanText(data.title, 80) or ""
        if title == "" then title = t("TDROP_NOTE") end
        request = { kind = "note", from = source, fromAccountId = sender.account.id, target = target, noteBody = ClipText(data.body, 10000), name = title }
        message = t("TDROP_NOTE_MSG", title)
        detail = { title = title, subtitle = t("TDROP_NOTE") }
    elseif data.kind == "note" then
        local noteId = tonumber(data.noteId)
        if not noteId then return { ok = false } end
        local note = MySQL.single.await(
            "SELECT id, title FROM tgiann_phone_notes WHERE account_id = ? AND id = ?",
            { sender.account.id, noteId }
        )
        if not note then return { ok = false } end
        local title = (note.title and note.title ~= "") and note.title or t("TDROP_NOTE")
        request = { kind = "note", from = source, fromAccountId = sender.account.id, target = target, noteId = noteId, name = title }
        message = t("TDROP_NOTE_MSG", title)
        detail = { title = title, subtitle = t("TDROP_NOTE") }
    elseif data.kind == "media" then
        local url = type(data.url) == "string" and data.url or ""
        if not url:match("^https://[^%s]+$") or #url > MAX_MEDIA_URL then return { ok = false } end
        local mediaType = data.mediaType == "video" and "video" or "image"
        local orientation = (data.orientation == "portrait" or data.orientation == "square") and data.orientation or "landscape"
        local name = t(mediaType == "video" and "TDROP_VIDEO" or "TDROP_PHOTO")
        request = { kind = "media", from = source, fromAccountId = sender.account.id, target = target, name = name, media = { url = url, type = mediaType, orientation = orientation } }
        message = t("TDROP_MEDIA_MSG", name:lower())
        detail = { title = name, subtitle = t("TDROP_MEDIA") }
    elseif data.kind == "app" then
        local app = type(data.app) == "string" and data.app or ""
        local title = type(data.title) == "string" and CleanText(data.title, 80) or ""
        local appName = type(data.appName) == "string" and CleanText(data.appName, 40) or app
        if title == "" or #app > 64 or not app:match("^[%w_%-]+$") then return { ok = false } end
        if data.message ~= nil and #json.encode(data.message) > MAX_APP_MESSAGE then return { ok = false } end
        request = { kind = "app", from = source, fromAccountId = sender.account.id, target = target, name = title, app = { id = app, message = data.message } }
        message = t("TDROP_APP_MSG", title)
        detail = { title = title, subtitle = appName }
    elseif data.kind == "location" then
        if config.locationSharing == false then return { ok = false, error = "UI_LOCATION_SHARING_OFF" } end
        local location = SanitizeMapLocation(data)
        if not location then return { ok = false } end
        local name = location.label or t("TDROP_LOCATION")
        request = { kind = "location", from = source, fromAccountId = sender.account.id, target = target, name = name, location = location }
        message = t("TDROP_LOCATION_MSG", name)
        detail = { title = name, subtitle = t("TDROP_LOCATION") }
    else
        local number = type(data.number) == "string" and data.number:gsub("%D", "") or ""
        local name = type(data.name) == "string" and CleanText(data.name, 80) or ""
        if not NumberUtility.isNumber(number) or name == "" then return { ok = false } end
        request = { kind = "number", from = source, fromAccountId = sender.account.id, target = target, number = number, name = name }
        message = t("TDROP_NOTIF_MSG", name)
        detail = { title = name, subtitle = number }
    end

    local targetSession = Sessions.get(target)
    if scripted then
        if not targetSession or targetSession.status ~= "ready" or not targetSession.account then
            return { ok = false, error = "UI_TDROP_UNAVAILABLE" }
        end
    elseif not isDiscoverable(targetSession) or not withinRange(source, target) then
        return { ok = false, error = "UI_TDROP_UNAVAILABLE" }
    end

    -- One open request per sender and receiver: a resend replaces the older one
    for id, other in pairs(pending) do
        if other.from == source and other.target == target then
            finishRequest(id, "cancelled")
        end
    end

    local senderNumber = sender:getNumber()
    local senderPhoto = senderNumber and ContactPhotos.forViewer(target, senderNumber) or ContactPhotos.sharedUrlOf(sender.account.settings)

    nextRequestId += 1
    local requestId = nextRequestId
    pending[requestId] = request

    -- Transient notification (negative id keeps it out of the database)
    TriggerClientEvent("tgiann-phone:addNotification", target, {
        id = -requestId,
        app = "tdrop",
        title = displayName(sender),
        message = message,
        actions = true,
        avatarUrl = senderPhoto or "",
        detail = detail,
        clickData = { type = "tdrop", requestId = requestId, location = request.location, app = request.app },
    })

    SetTimeout(config.tDrop.requestTimeout * 1000, function()
        if pending[requestId] == request then
            finishRequest(requestId, "timeout")
        end
    end)
    return { ok = true, requestId = requestId, timeout = config.tDrop.requestTimeout }
end

lib.callback.register("tgiann-phone:tdropSend",
    ---@param data any
    function(source, data)
        return TDropSend(source, data)
    end)

---Sender cancels one or more of their own pending requests.
lib.callback.register("tgiann-phone:tdropCancel",
    ---@param data any
    function(source, data)
        if type(data) ~= "table" or type(data.requestIds) ~= "table" then return { ok = false } end
        for i = 1, math.min(#data.requestIds, MAX_CANCEL_BATCH) do
            local requestId = tonumber(data.requestIds[i])
            local request = requestId and pending[requestId]
            if request and request.from == source then
                finishRequest(requestId, "cancelled")
            end
        end
        return { ok = true }
    end)

---Persistent result notification on the receiver's phone (saved / why it failed).
---@param target number
---@param message string
local function notifyReceiver(target, message)
    AddPhoneNotification(target, {
        app = "tdrop",
        title = t("UI_TDROP_TITLE"),
        message = message,
    })
end

---Receiver answered the request banner. The request is claimed before any database work so
---its timer can not report a timeout for an answer that is already being saved. A failed save
---tells the receiver why and reads as declined on the sender side.
lib.callback.register("tgiann-phone:tdropRespond",
    ---@param data any
    function(source, data)
        if type(data) ~= "table" then return { ok = false } end
        local requestId = tonumber(data.requestId)
        local request = requestId and pending[requestId]
        if not request or request.target ~= source then return { ok = false } end
        pending[requestId] = nil

        local session = Sessions.getReady(source)
        if not session or data.accept ~= true then
            report(requestId, request, "declined", true)
            return { ok = true }
        end

        if request.kind == "location" then
            report(requestId, request, "accepted", true)
            return { ok = true, location = request.location }
        end

        if request.kind == "app" then
            report(requestId, request, "accepted", true)
            return { ok = true }
        end

        if request.kind == "note" then
            local note = request.noteBody and { title = request.name, body = request.noteBody } or MySQL.single.await(
                "SELECT title, body FROM tgiann_phone_notes WHERE account_id = ? AND id = ?",
                { request.fromAccountId, request.noteId }
            )
            local now = os.time() * 1000
            local id = note and InsertNote(session.account.id, nil, note.title, note.body, false, false, now)
            if not id then
                report(requestId, request, "declined", true)
                notifyReceiver(source, t("TDROP_NOTE_FAIL"))
                return { ok = true }
            end

            report(requestId, request, "accepted", true)
            notifyReceiver(source, t("TDROP_NOTE_SAVED", request.name))
            TriggerClientEvent("tgiann-phone:noteUpserted", source, {
                id = id,
                title = note.title,
                body = note.body,
                favorite = false,
                locked = false,
                createdAt = now,
                updatedAt = now,
            })
            local senderSession = Sessions.get(request.from)
            if senderSession then
                Editable.onTDropNoteShared(senderSession, session, request.name)
            end
            return { ok = true }
        end

        if request.kind == "media" then
            local now = os.time() * 1000
            local media = request.media
            local id = MySQL.insert.await(
                "INSERT INTO tgiann_phone_gallery (account_id, url, type, orientation, created_at) VALUES (?, ?, ?, ?, ?)",
                { session.account.id, media.url, media.type, media.orientation, now }
            )
            if not id then
                report(requestId, request, "declined", true)
                notifyReceiver(source, t("TDROP_MEDIA_FAIL"))
                return { ok = true }
            end
            report(requestId, request, "accepted", true)
            notifyReceiver(source, t("TDROP_MEDIA_SAVED", request.name))
            TriggerClientEvent("tgiann-phone:galleryAdded", source, { id = id, url = media.url, type = media.type, orientation = media.orientation, createdAt = now })
            return { ok = true }
        end

        -- SIM mode: contacts are unreachable without a SIM, fail loudly instead of a hidden save
        if config.simCard.active and not session.simNumber then
            report(requestId, request, "declined", true)
            notifyReceiver(source, t("TDROP_SAVE_FAIL_NO_SIM"))
            return { ok = true }
        end

        local store = session:getDefaultContactStore()
        local ownerType, ownerKey = session:getContactOwner(store --[[@as PhoneContactStore]])
        if not store or not ownerType then
            report(requestId, request, "declined", true)
            notifyReceiver(source, t("TDROP_SAVE_FAIL"))
            return { ok = true }
        end

        -- The number is already saved: that contact takes the shared name instead of a second row
        local id = MySQL.scalar.await(
            "SELECT id FROM tgiann_phone_contacts WHERE owner_type = ? AND owner_key = ? AND number = ? ORDER BY id LIMIT 1",
            { ownerType, ownerKey, request.number }
        )
        local updated = id ~= nil
        if updated then
            MySQL.update.await("UPDATE tgiann_phone_contacts SET name = ? WHERE id = ?", { request.name, id })
        else
            id = MySQL.insert.await(
                "INSERT INTO tgiann_phone_contacts (owner_type, owner_key, name, number) VALUES (?, ?, ?, ?)",
                { ownerType, ownerKey, request.name, request.number }
            )
        end
        if not id then
            report(requestId, request, "declined", true)
            notifyReceiver(source, t("TDROP_SAVE_FAIL"))
            return { ok = true }
        end

        report(requestId, request, "accepted", true)
        notifyReceiver(source, t(updated and "TDROP_UPDATED" or "TDROP_SAVED", request.name))

        local contact = Contacts.byId(id, store) or { id = id, store = store, name = request.name, number = request.number, favorite = false }
        TriggerClientEvent("tgiann-phone:contactUpserted", source, contact)
        local senderSession = Sessions.get(request.from)
        if senderSession then
            Editable.onTDropShared(senderSession, session, request.number, request.name)
        end
        return { ok = true }
    end)

---A leaving sender takes their open requests with them; a leaving receiver reads as unavailable.
AddEventHandler("playerDropped", function()
    local src = source
    for requestId, request in pairs(pending) do
        if request.from == src then
            pending[requestId] = nil
            TriggerClientEvent("tgiann-phone:removeNotification", request.target, -requestId)
        elseif request.target == src then
            pending[requestId] = nil
            TriggerClientEvent("tgiann-phone:tdropResult", request.from, { requestId = requestId, status = "failed" })
        end
    end
end)

---Whether other players can find this player's phone with TDrop right now (Petto pets meet only then).
Export("IsTDropDiscoverable",
    ---@param source number
    ---@return boolean
    function(source)
        return config.tDrop.active == true and isDiscoverable(Sessions.get(source))
    end)
