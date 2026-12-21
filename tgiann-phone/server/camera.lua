local MAX_GALLERY_ITEMS = 200
local MAX_URL = 500

---@return boolean
local function voiceLibReady()
    return config.camera.voice.active and IsResourceStarted("tgiann-voice-lib")
end

---@param row table
---@return table
local function toGalleryItem(row)
    return { id = row.id, url = row.url, type = row.type, createdAt = row.created_at, albumId = row.album_id, orientation = row.orientation }
end

---@param value any
---@return string
local function sanitizeOrientation(value)
    if value == "portrait" or value == "square" then return value end
    return "landscape"
end

local MEDIA_LIB = "tgiann-media-lib"
---Hosts of the uploads each storage gives, before this server stored anything there
---@type table<string, string[]>
local PROVIDER_HOSTS = {
    discord = { "cdn.discordapp.com", "media.discordapp.net" },
    fivemanage = { "fivemanage.com" },
}
---hosts of the files the phone stored since the start.
---@type table<string, true>
local storedHosts = {}

---Stores a photo or video where tgiann-media-lib's storage config says for tgiann-phone.
---`name`: file name prefix.
---Returns `url`.
---@param name string
---@param base64 string
---@param contentType "image/jpeg"|"video/webm"
---@return string?
local function storeMedia(name, base64, contentType)
    if not IsResourceStarted(MEDIA_LIB) then
        print("^1[tgiann-phone camera]^7 tgiann-media-lib is not started, photos and videos cannot be saved")
        return nil
    end
    local ok, url = exports[MEDIA_LIB]:UploadMedia(name, base64, contentType)
    if not ok then
        print(("^1[tgiann-phone camera]^7 upload failed: %s"):format(tostring(url)))
        return nil
    end
    if not url:match("^https://[^%s]+$") or #url > MAX_URL then return nil end
    local host = url:match("^https://([^/?#]+)")
    if host then storedHosts[host:lower()] = true end
    return url
end

---Pictures the phone stored itself are trusted, whatever the blacklist says.
---@param url string
---@return boolean
function IsPhoneUpload(url)
    local host = url:match("^https?://([^/?#]+)")
    if not host then return false end
    host = host:lower()
    if storedHosts[host] then return true end
    local provider = IsResourceStarted(MEDIA_LIB) and exports[MEDIA_LIB]:GetStorageProvider() or nil
    for _, own in ipairs(PROVIDER_HOSTS[provider] or {}) do
        if host == own or host:sub(-(#own + 1)) == "." .. own then return true end
    end
    return false
end

---Base64 media shipped from the recording client (latent event), stored with tgiann-media-lib, result pushed back
---by upload id.
RegisterNetEvent("tgiann-phone:serverUpload",
    ---@param id any
    ---@param kind any
    ---@param _ any
    ---@param base64 any
    function(id, kind, _, base64)
        local src = source
        local session = Sessions.getReady(src)
        if not session then return end
        if type(id) ~= "number" or type(base64) ~= "string" or #base64 > 14000000 then return end

        local video = kind == "video"
        local url = storeMedia(("%s_%d"):format(video and "video" or "photo", src), base64, video and "video/webm" or "image/jpeg")
        TriggerClientEvent("tgiann-phone:serverUploadResult", src, id, url)
    end)

---Stores a JPEG made by another resource (base64, no data: prefix) and adds it to the player's gallery. Blocks until
---the upload ends.
---Returns `url`.
---@param source number
---@param base64 string
---@param filename? string
---@return string?
local function saveGalleryImage(source, base64, filename)
    local session = Sessions.getReady(source)
    if not session or type(base64) ~= "string" or #base64 > 6000000 then return nil end
    local name = type(filename) == "string" and filename:gsub("%.%w+$", ""):gsub("[^%w%-_]", ""):sub(1, 40) or ""
    local url = storeMedia(name ~= "" and name or "photo", base64, "image/jpeg")
    if not url then return nil end
    MySQL.insert.await("INSERT INTO tgiann_phone_gallery (account_id, url, type, orientation, created_at) VALUES (?, ?, 'image', 'square', ?)", { session.account.id, url, os.time() * 1000 })
    return url
end
Export("SaveGalleryImage", saveGalleryImage)

lib.callback.register("tgiann-phone:savePhoto",
    ---@param data any
    ---@return PhoneGalleryItem?
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" then return nil end
        ---@type any
        local url = data.url
        if type(url) ~= "string" or not url:match("^https://") or #url > MAX_URL then return nil end

        local orientation = sanitizeOrientation(data.orientation)
        local now = os.time() * 1000
        local id = MySQL.insert.await(
            "INSERT INTO tgiann_phone_gallery (account_id, url, type, orientation, created_at) VALUES (?, ?, 'image', ?, ?)",
            { session.account.id, url, orientation, now }
        )
        return { id = id, url = url, type = "image", orientation = orientation, createdAt = now }
    end)

lib.callback.register("tgiann-phone:saveVideo",
    ---@param data any
    ---@return PhoneGalleryItem?
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" then return nil end
        ---@type any
        local url = data.url
        if type(url) ~= "string" or not url:match("^https://") or #url > MAX_URL then return nil end

        local orientation = sanitizeOrientation(data.orientation)
        local now = os.time() * 1000
        local id = MySQL.insert.await(
            "INSERT INTO tgiann_phone_gallery (account_id, url, type, orientation, created_at) VALUES (?, ?, 'video', ?, ?)",
            { session.account.id, url, orientation, now }
        )
        return { id = id, url = url, type = "video", orientation = orientation, createdAt = now }
    end)

lib.callback.register("tgiann-phone:galleryList", function(source)
    local session = Sessions.getReady(source)
    if not session then return { items = {}, albums = {} } end

    local rows = MySQL.query.await(
        "SELECT id, album_id, url, type, orientation, created_at FROM tgiann_phone_gallery WHERE account_id = ? ORDER BY id DESC LIMIT ?",
        { session.account.id, MAX_GALLERY_ITEMS }
    )
    local items = {}
    for i = 1, #rows do
        items[i] = toGalleryItem(rows[i])
    end

    local albumRows = MySQL.query.await(
        "SELECT id, name, created_at FROM tgiann_phone_gallery_albums WHERE account_id = ? ORDER BY id DESC",
        { session.account.id }
    )
    local albums = {}
    for i = 1, #albumRows do
        albums[i] = { id = albumRows[i].id, name = albumRows[i].name, createdAt = albumRows[i].created_at }
    end
    return { items = items, albums = albums }
end)

lib.callback.register("tgiann-phone:albumCreate",
    ---@param name any
    function(source, name)
        local session = Sessions.getReady(source)
        if not session then return nil end
        if type(name) ~= "string" then return nil end
        name = name:sub(1, 40)
        if name == "" then return nil end

        local now = os.time() * 1000
        local id = MySQL.insert.await(
            "INSERT INTO tgiann_phone_gallery_albums (account_id, name, created_at) VALUES (?, ?, ?)",
            { session.account.id, name, now }
        )
        return { id = id, name = name, createdAt = now }
    end)

lib.callback.register("tgiann-phone:albumDelete",
    ---@param albumId any
    function(source, albumId)
        local session = Sessions.getReady(source)
        if not session or type(albumId) ~= "number" then return false end

        MySQL.update.await("UPDATE tgiann_phone_gallery SET album_id = NULL WHERE account_id = ? AND album_id = ?", { session.account.id, albumId })
        MySQL.update.await("DELETE FROM tgiann_phone_gallery_albums WHERE account_id = ? AND id = ?", { session.account.id, albumId })
        return true
    end)

---Moves media into an album (albumId nil/false clears the assignment).
lib.callback.register("tgiann-phone:albumAssign",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" or type(data.ids) ~= "table" then return false end

        ---@type integer[]
        local ids = {}
        for i = 1, math.min(#data.ids, 64) do
            if type(data.ids[i]) == "number" then
                ids[#ids + 1] = math.floor(data.ids[i])
            end
        end
        if #ids == 0 then return true end

        local placeholders = string.rep("?,", #ids):sub(1, -2)
        if type(data.albumId) == "number" then
            MySQL.update.await(
                "UPDATE tgiann_phone_gallery SET album_id = ? WHERE account_id = ? AND id IN (" .. placeholders .. ")",
                { math.floor(data.albumId), session.account.id, table.unpack(ids) }
            )
        else
            MySQL.update.await(
                "UPDATE tgiann_phone_gallery SET album_id = NULL WHERE account_id = ? AND id IN (" .. placeholders .. ")",
                { session.account.id, table.unpack(ids) }
            )
        end
        return true
    end)

lib.callback.register("tgiann-phone:galleryDelete",
    ---@param ids any
    function(source, ids)
        local session = Sessions.getReady(source)
        if not session or type(ids) ~= "table" then return false end

        local params = { session.account.id }
        for i = 1, math.min(#ids, 64) do
            if type(ids[i]) == "number" then
                params[#params + 1] = math.floor(ids[i])
            end
        end
        if #params == 1 then return true end

        local placeholders = string.rep("?,", #params - 1):sub(1, -2)
        local rows = MySQL.query.await(
            "SELECT url FROM tgiann_phone_gallery WHERE account_id = ? AND id IN (" .. placeholders .. ")",
            params
        ) or {}
        MySQL.update.await(
            "DELETE FROM tgiann_phone_gallery WHERE account_id = ? AND id IN (" .. placeholders .. ")",
            params
        )
        local links = {}
        for i = 1, #rows do links[i] = rows[i].url end
        TriggerEvent("tgiann-phone:hook:galleryDeleted", source, session:getNumber(), links)
        return true
    end)

---Starts capturing nearby voices for a camera video recording.
lib.callback.register("tgiann-phone:videoStart", function(source)
    local session = Sessions.getReady(source)
    if not session then return nil end

    if voiceLibReady() then
        exports["tgiann-voice-lib"]:StartVoiceCapture(source, config.camera.voice.radius, config.camera.voice.bitrate)
    end
    return {
        ok = true,
        maxSeconds = config.camera.maxVideoSeconds,
    }
end)

---Stops the voice capture. The lib streams the captured voice straight to the
---recording client for the NUI merge; true = a payload is on its way.
lib.callback.register("tgiann-phone:videoStop",
    ---@param discard any
    function(source, discard)
        local session = Sessions.get(source)
        if not session then return false end
        if not voiceLibReady() then return false end

        if discard then
            exports["tgiann-voice-lib"]:StopVoiceCapture(source)
            return false
        end
        return exports["tgiann-voice-lib"]:SendVoiceCaptureToClient(source, source, "tgiann-phone:videoVoice", config.camera.voice.transferBps) == true
    end)

---@type table<number, boolean>
local snippetBusy = {}

---Records a few seconds of the player's voice (push to talk) for another resource and sends the clip (BCV2, base64)
---to the player's client as `eventName`. tgiann-phone-apps' Petto learns pet names with it.
---Returns `started`.
Export("RecordVoiceSnippet",
    ---@param source number
    ---@param ms number
    ---@param eventName string
    ---@return boolean
    function(source, ms, eventName)
        if not IsResourceStarted("tgiann-voice-lib") or snippetBusy[source] or type(eventName) ~= "string" then return false end
        if not Sessions.getReady(source) or Calls.bySource(source) then return false end
        ms = math.max(500, math.min(5000, tonumber(ms) or 2000))
        snippetBusy[source] = true
        exports["tgiann-voice-lib"]:StartVoiceCapture(source, 1.0, 32000)
        SetTimeout(ms, function()
            snippetBusy[source] = nil
            exports["tgiann-voice-lib"]:SendVoiceCaptureToClient(source, source, eventName, 200000)
        end)
        return true
    end)
