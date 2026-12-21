---Voice Recorder app: a Mumble tap through tgiann-voice-lib captures the phone
---owner and everyone around them; the file lands on the recording client for
---the upload and the hosted url is kept per account.

local PAGE_SIZE = 40
local MAX_NAME = 80
local MAX_URL = 500
local MAX_FOLDER_NAME = 40

---Running captures keyed by player source.
---@type table<number, { startedAt: number }>
local recording = {}

VoiceMemos = {}

---Files a stored recording in the account's Voice Recorder app (nil when the list is full).
---`duration`: ms.
---@param accountId number
---@param name string
---@param url string
---@param duration number?
---@return PhoneVoiceMemo?
function VoiceMemos.insert(accountId, name, url, duration)
    local count = MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_voice_memos WHERE account_id = ?", { accountId })
    if count >= config.voiceRecorder.maxRecordings then return nil end
    duration = type(duration) == "number" and math.max(0, math.floor(duration)) or 0
    local now = os.time() * 1000
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_voice_memos (account_id, folder_id, name, url, duration, created_at) VALUES (?, NULL, ?, ?, ?, ?)",
        { accountId, name:sub(1, MAX_NAME), url:sub(1, MAX_URL), duration, now }
    )
    if not id then return nil end
    return { id = id, name = name, url = url, duration = duration, createdAt = now }
end

---@return boolean
local function libReady()
    return config.voiceRecorder.active and IsResourceStarted("tgiann-voice-lib")
end

---Voice memos, call recordings and camera video voice all go through the lib.
SetTimeout(2500, function()
    local wanted = config.voiceRecorder.active or config.calls.recording.active or config.camera.voice.active
    if not wanted then return end
    if not IsResourceStarted("tgiann-voice-lib") then
        print("^1[tgiann-phone] tgiann-voice-lib is not started, voice memos, call recordings and video voice will NOT work!^0")
        return
    end
    tgiLib.VersionCheck("tgiann-voice-lib", "1.4.0")
end)

---@param row table
---@return PhoneVoiceMemo
local function toMemo(row)
    return {
        id = row.id,
        name = row.name,
        url = row.url,
        duration = row.duration,
        folderId = row.folder_id,
        createdAt = row.created_at,
    }
end

---@param ids any
---@return number[]
local function sanitizeIds(ids)
    ---@type integer[]
    local list = {}
    if type(ids) ~= "table" then return list end
    for i = 1, math.min(#ids, 64) do
        if type(ids[i]) == "number" then list[#list + 1] = math.floor(ids[i]) end
    end
    return list
end

---Paged list, folders ship with the first page only.
lib.callback.register("tgiann-phone:voiceList",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session then return { memos = {}, folders = {}, hasMore = false } end

        local offset = type(data) == "table" and type(data.offset) == "number" and math.max(0, math.floor(data.offset)) or 0
        local rows = MySQL.query.await(
            "SELECT id, folder_id, name, url, duration, created_at FROM tgiann_phone_voice_memos WHERE account_id = ? ORDER BY id DESC LIMIT ? OFFSET ?",
            { session.account.id, PAGE_SIZE + 1, offset }
        )
        local hasMore = #rows > PAGE_SIZE
        ---@type table<integer, PhoneVoiceMemo>
        local memos = {}
        for i = 1, math.min(#rows, PAGE_SIZE) do
            memos[i] = toMemo(rows[i])
        end

        local folders
        if offset == 0 then
            local folderRows = MySQL.query.await(
                "SELECT id, name, created_at FROM tgiann_phone_voice_folders WHERE account_id = ? ORDER BY id DESC",
                { session.account.id }
            )
            folders = {}
            for i = 1, #folderRows do
                folders[i] = { id = folderRows[i].id, name = folderRows[i].name, createdAt = folderRows[i].created_at }
            end
        end
        return { memos = memos, folders = folders, hasMore = hasMore }
    end)

---Returns `errorKey`.
---@param source number
---@return string?
local function captureBusy(source)
    if recording[source] then return "UI_VR_ERR_BUSY" end
    local call = Calls.bySource(source)
    if call and call.recording and call.recording.source == source then return "UI_VR_ERR_BUSY" end
    return nil
end

---data.memo false: a chat voice message, which is never kept as a memo, so the memo limit does not apply.
lib.callback.register("tgiann-phone:voiceRecordStart",
    ---@param data any
    ---@return PhoneVoiceRecordStart
    function(source, data)
        local session = Sessions.getReady(source)
        if not session then return { ok = false, error = "UI_VR_ERR_OFF" } end
        if not libReady() then return { ok = false, error = "UI_VR_ERR_OFF" } end
        local busy = captureBusy(source)
        if busy then return { ok = false, error = busy } end

        local memo = not (type(data) == "table" and data.memo == false)
        if memo then
            local count = MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_voice_memos WHERE account_id = ?", { session.account.id })
            if count >= config.voiceRecorder.maxRecordings then return { ok = false, error = "UI_VR_ERR_FULL" } end
        end

        exports["tgiann-voice-lib"]:StartVoiceCapture(source, config.voiceRecorder.radius, config.voiceRecorder.bitrate)
        recording[source] = { startedAt = GetGameTimer(), memo = memo }
        return { ok = true, maxSeconds = config.voiceRecorder.maxSeconds }
    end)

---Stops the capture. Kept recordings are stored by the lib; with data.save
---(default) a memo row named "Voice NN" is created and returned, without it
---only the stored file comes back (voice messages in chats).
lib.callback.register("tgiann-phone:voiceRecordStop",
    ---@param data any
    function(source, data)
        local rec = recording[source]
        recording[source] = nil
        if not rec or not libReady() then return { ok = false, error = "UI_VR_ERR_OFF" } end
        data = type(data) == "table" and data or {}

        if data.discard then
            exports["tgiann-voice-lib"]:StopVoiceCapture(source)
            return { ok = true }
        end

        local session = Sessions.getReady(source)
        if not session then
            exports["tgiann-voice-lib"]:StopVoiceCapture(source)
            return { ok = false, error = "UI_VR_SAVE_FAILED" }
        end
        local accountId = session.account.id

        local p = promise.new()
        exports["tgiann-voice-lib"]:StoreVoiceCapture(source, ("memo_%s_%s"):format(accountId, os.time()),
            ---@param url any
            ---@param duration any
            function(url, duration)
                p:resolve({ url = url, duration = duration })
            end)
        ---@type { url: any, duration: any }
        local stored = Citizen.Await(p)
        if type(stored.url) ~= "string" then return { ok = false, error = "UI_VR_SAVE_FAILED" } end
        -- a capture started as a chat message skipped the memo limit, so it can not become a memo
        if data.save == false or not rec.memo then
            return { ok = true, url = stored.url, duration = type(stored.duration) == "number" and math.max(0, math.floor(stored.duration)) or 0 }
        end

        local count = MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_voice_memos WHERE account_id = ?", { accountId })
        local memo = VoiceMemos.insert(accountId, t("VR_DEFAULT_NAME", ("%02d"):format(count + 1)), stored.url, stored.duration)
        if not memo then return { ok = false, error = "UI_VR_SAVE_FAILED" } end
        return { ok = true, memo = memo }
    end)

---A recording shared in a chat is kept by its hosted url (copy, the sender keeps the original).
lib.callback.register("tgiann-phone:voiceSave",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" then return nil end
        ---@type any
        local url = data.url
        if type(url) ~= "string" or #url > MAX_URL then return nil end
        if not url:match("^https?://") and not url:match("^/tgiann%-voice%-lib/") then return nil end

        local count = MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_voice_memos WHERE account_id = ?", { session.account.id })
        if count >= config.voiceRecorder.maxRecordings then return nil end

        local name = type(data.name) == "string" and data.name:sub(1, MAX_NAME) or ""
        if name == "" then name = ("Voice %02d"):format(count + 1) end
        local duration = type(data.duration) == "number" and math.max(0, math.floor(data.duration)) or 0
        local folderId = type(data.folderId) == "number" and math.floor(data.folderId) or nil
        local now = os.time() * 1000
        local id = MySQL.insert.await(
            "INSERT INTO tgiann_phone_voice_memos (account_id, folder_id, name, url, duration, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            { session.account.id, folderId, name, url, duration, now }
        )
        if not id then return nil end
        return { id = id, name = name, url = url, duration = duration, folderId = folderId, createdAt = now }
    end)

lib.callback.register("tgiann-phone:voiceRename",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" or type(data.id) ~= "number" then return false end
        local name = type(data.name) == "string" and data.name:sub(1, MAX_NAME) or ""
        if name == "" then return false end
        MySQL.update.await(
            "UPDATE tgiann_phone_voice_memos SET name = ? WHERE account_id = ? AND id = ?",
            { name, session.account.id, math.floor(data.id) }
        )
        return true
    end)

lib.callback.register("tgiann-phone:voiceDelete",
    ---@param ids any
    function(source, ids)
        local session = Sessions.getReady(source)
        if not session then return false end
        local list = sanitizeIds(ids)
        if #list == 0 then return true end

        local placeholders = string.rep("?,", #list):sub(1, -2)
        -- Locally stored files go with the row; shared copies of the same url stay untouched
        local rows = MySQL.query.await(
            "SELECT url FROM tgiann_phone_voice_memos WHERE account_id = ? AND id IN (" .. placeholders .. ") AND url NOT IN (SELECT url FROM tgiann_phone_voice_memos WHERE account_id <> ?)",
            { session.account.id, table.unpack(list), session.account.id }
        )
        MySQL.update.await(
            "DELETE FROM tgiann_phone_voice_memos WHERE account_id = ? AND id IN (" .. placeholders .. ")",
            { session.account.id, table.unpack(list) }
        )
        if IsResourceStarted("tgiann-voice-lib") then
            for i = 1, #rows do
                exports["tgiann-voice-lib"]:DeleteStoredVoice(rows[i].url)
            end
        end
        return true
    end)

---Moves recordings into a folder (folderId nil clears the assignment).
lib.callback.register("tgiann-phone:voiceSetFolder",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" then return false end
        local list = sanitizeIds(data.ids)
        if #list == 0 then return true end

        local placeholders = string.rep("?,", #list):sub(1, -2)
        if type(data.folderId) == "number" then
            MySQL.update.await(
                "UPDATE tgiann_phone_voice_memos SET folder_id = ? WHERE account_id = ? AND id IN (" .. placeholders .. ")",
                { math.floor(data.folderId), session.account.id, table.unpack(list) }
            )
        else
            MySQL.update.await(
                "UPDATE tgiann_phone_voice_memos SET folder_id = NULL WHERE account_id = ? AND id IN (" .. placeholders .. ")",
                { session.account.id, table.unpack(list) }
            )
        end
        return true
    end)

lib.callback.register("tgiann-phone:voiceFolderCreate",
    ---@param name any
    function(source, name)
        local session = Sessions.getReady(source)
        if not session or type(name) ~= "string" then return nil end
        name = name:sub(1, MAX_FOLDER_NAME)
        if name == "" then return nil end

        local now = os.time() * 1000
        local id = MySQL.insert.await(
            "INSERT INTO tgiann_phone_voice_folders (account_id, name, created_at) VALUES (?, ?, ?)",
            { session.account.id, name, now }
        )
        return { id = id, name = name, createdAt = now }
    end)

---Deletes a folder; its recordings become unfiled.
lib.callback.register("tgiann-phone:voiceFolderDelete",
    ---@param folderId any
    function(source, folderId)
        local session = Sessions.getReady(source)
        if not session or type(folderId) ~= "number" then return false end

        MySQL.update.await("UPDATE tgiann_phone_voice_memos SET folder_id = NULL WHERE account_id = ? AND folder_id = ?", { session.account.id, folderId })
        MySQL.update.await("DELETE FROM tgiann_phone_voice_folders WHERE account_id = ? AND id = ?", { session.account.id, folderId })
        return true
    end)

---Playback of a recording kept on this server: the lib streams it to the phone
---over the game connection (the NUI can not fetch the game port over http).
lib.callback.register("tgiann-phone:voiceFetch",
    ---@param url any
    ---@return boolean
    function(source, url)
        local session = Sessions.getReady(source)
        if not session or type(url) ~= "string" then return false end
        if not IsResourceStarted("tgiann-voice-lib") then return false end
        return exports["tgiann-voice-lib"]:SendStoredVoiceToClient(source, url, "tgiann-phone:voiceFileData") == true
    end)

---A recording player left: the capture is dropped.
AddEventHandler("playerDropped", function()
    if not recording[source] then return end
    recording[source] = nil
    if libReady() then exports["tgiann-voice-lib"]:StopVoiceCapture(source) end
end)
