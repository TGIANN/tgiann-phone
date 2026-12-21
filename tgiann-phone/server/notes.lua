local MAX_NOTES = 300
local MAX_TITLE = 80
local MAX_BODY = 10000
local MAX_FOLDER_NAME = 40
local MAX_FOLDERS = 50
local PAGE_SIZE = 40
--- the most ids one delete or move takes
local MAX_IDS = 64

---Adds a note unless the account already holds MAX_NOTES; the cap is in the statement, so two saves at once
---cannot both pass a count read before them.
---Returns `id` (nil when the account is full or the insert failed).
---@param accountId integer
---@param folderId integer?
---@param title string
---@param body string
---@param favorite boolean
---@param locked boolean
---@param now integer
---@return integer?
function InsertNote(accountId, folderId, title, body, favorite, locked, now)
    ---@type integer?
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_notes (account_id, folder_id, title, body, favorite, locked, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? FROM DUAL WHERE (SELECT COUNT(*) FROM tgiann_phone_notes WHERE account_id = ?) < ?",
        { accountId, folderId, title, body, favorite and 1 or 0, locked and 1 or 0, now, now, accountId, MAX_NOTES }
    )
    if not id or id == 0 then return nil end
    return id
end

---@param row NoteRow
---@return PhoneNote
local function toNote(row)
    return {
        id = row.id,
        title = row.title,
        body = row.body,
        folderId = row.folder_id,
        favorite = row.favorite == true or row.favorite == 1,
        locked = row.locked == true or row.locked == 1,
        createdAt = row.created_at,
        updatedAt = row.updated_at,
    }
end

---@param row NoteFolderRow
---@return NoteFolder
local function toFolder(row)
    return { id = row.id, name = row.name, createdAt = row.created_at }
end

--- Page text cut to `max` characters, "" when missing; nil for invalid UTF-8, which the utf8mb4 column refuses.
---@param value any
---@param max number
---@return string?
local function noteText(value, max)
    if type(value) ~= "string" then return "" end
    if not utf8.len(value) then return nil end
    return ClipText(value, max)
end

--- What the page sent for `noteSave`, checked.
---@param raw any
---@return NoteInput?
local function parseNoteInput(raw)
    if type(raw) ~= "table" then return nil end
    local title, body = noteText(raw.title, MAX_TITLE), noteText(raw.body, MAX_BODY)
    if not title or not body then return nil end
    return {
        id = type(raw.id) == "number" and math.floor(raw.id) or nil,
        title = title,
        body = body,
        folderId = type(raw.folderId) == "number" and math.floor(raw.folderId) or nil,
        favorite = raw.favorite == true,
        locked = raw.locked == true,
    }
end

--- The numbers of a client list, at most MAX_IDS of them, whole.
---@param raw any
---@return integer[]
local function parseIds(raw)
    ---@type integer[]
    local ids = {}
    if type(raw) ~= "table" then return ids end
    for i = 1, math.min(#raw, MAX_IDS) do
        if type(raw[i]) == "number" then
            ids[#ids + 1] = math.floor(raw[i])
        end
    end
    return ids
end

---Paged: one extra row decides hasMore, folders ship with the first page only.
lib.callback.register("tgiann-phone:notesList",
    ---@param source integer
    ---@param raw any
    ---@return NotesPayload
    function(source, raw)
        local session = Sessions.getReady(source)
        if not session then return { notes = {}, folders = {}, hasMore = false } end

        local offset = type(raw) == "table" and type(raw.offset) == "number" and math.max(0, math.floor(raw.offset)) or 0
        ---@type NoteRow[]
        local rows = MySQL.query.await(
            "SELECT id, folder_id, title, body, favorite, locked, created_at, updated_at FROM tgiann_phone_notes WHERE account_id = ? ORDER BY updated_at DESC LIMIT ? OFFSET ?",
            { session.account.id, PAGE_SIZE + 1, offset }
        )
        local hasMore = #rows > PAGE_SIZE
        ---@type PhoneNote[]
        local notes = {}
        for i = 1, math.min(#rows, PAGE_SIZE) do
            notes[i] = toNote(rows[i])
        end

        ---@type NoteFolder[]?
        local folders
        if offset == 0 then
            ---@type NoteFolderRow[]
            local folderRows = MySQL.query.await(
                "SELECT id, name, created_at FROM tgiann_phone_note_folders WHERE account_id = ? ORDER BY id DESC",
                { session.account.id }
            )
            folders = {}
            for i = 1, #folderRows do
                folders[i] = toFolder(folderRows[i])
            end
        end
        return { notes = notes, folders = folders, hasMore = hasMore }
    end)

---Creates (no id) or fully updates (id) a note, returns the stored note.
lib.callback.register("tgiann-phone:noteSave",
    ---@param source integer
    ---@param raw any
    ---@return PhoneNote?
    function(source, raw)
        local session = Sessions.getReady(source)
        local input = parseNoteInput(raw)
        if not session or not input then return nil end

        if input.title == "" and input.body == "" then return nil end
        local now = os.time() * 1000
        -- a folder of another account is dropped, the note stays unfiled
        if input.folderId and not MySQL.scalar.await("SELECT 1 FROM tgiann_phone_note_folders WHERE id = ? AND account_id = ?", { input.folderId, session.account.id }) then
            input.folderId = nil
        end

        if input.id then
            MySQL.update.await(
                "UPDATE tgiann_phone_notes SET title = ?, body = ?, folder_id = ?, favorite = ?, locked = ?, updated_at = ? WHERE account_id = ? AND id = ?",
                { input.title, input.body, input.folderId, input.favorite and 1 or 0, input.locked and 1 or 0, now, session.account.id, input.id }
            )
            ---@type NoteRow?
            local row = MySQL.single.await("SELECT id, folder_id, title, body, favorite, locked, created_at, updated_at FROM tgiann_phone_notes WHERE account_id = ? AND id = ?", { session.account.id, input.id })
            return row and toNote(row) or nil
        end

        local id = InsertNote(session.account.id, input.folderId, input.title, input.body, input.favorite, input.locked, now)
        if not id then return nil end
        return { id = id, title = input.title, body = input.body, folderId = input.folderId, favorite = input.favorite, locked = input.locked, createdAt = now, updatedAt = now }
    end)

lib.callback.register("tgiann-phone:noteDelete",
    ---@param source integer
    ---@param raw any
    ---@return boolean
    function(source, raw)
        local session = Sessions.getReady(source)
        if not session or type(raw) ~= "table" then return false end

        local ids = parseIds(raw)
        if #ids == 0 then return true end

        local placeholders = string.rep("?,", #ids):sub(1, -2)
        MySQL.update.await(
            "DELETE FROM tgiann_phone_notes WHERE account_id = ? AND id IN (" .. placeholders .. ")",
            { session.account.id, table.unpack(ids) }
        )
        return true
    end)

---Moves notes into a folder (folderId nil clears the assignment).
lib.callback.register("tgiann-phone:noteSetFolder",
    ---@param source integer
    ---@param raw any
    ---@return boolean
    function(source, raw)
        local session = Sessions.getReady(source)
        if not session or type(raw) ~= "table" or type(raw.ids) ~= "table" then return false end

        local ids = parseIds(raw.ids)
        if #ids == 0 then return true end

        local placeholders = string.rep("?,", #ids):sub(1, -2)
        if type(raw.folderId) == "number" then
            -- the join keeps a folder of another account out
            MySQL.update.await(
                "UPDATE tgiann_phone_notes n JOIN tgiann_phone_note_folders f ON f.id = ? AND f.account_id = n.account_id SET n.folder_id = f.id WHERE n.account_id = ? AND n.id IN (" .. placeholders .. ")",
                { math.floor(raw.folderId), session.account.id, table.unpack(ids) }
            )
        else
            MySQL.update.await(
                "UPDATE tgiann_phone_notes SET folder_id = NULL WHERE account_id = ? AND id IN (" .. placeholders .. ")",
                { session.account.id, table.unpack(ids) }
            )
        end
        return true
    end)

lib.callback.register("tgiann-phone:noteFolderCreate",
    ---@param source integer
    ---@param raw any
    ---@return NoteFolder?
    function(source, raw)
        local session = Sessions.getReady(source)
        if not session or type(raw) ~= "string" then return nil end
        local name = CleanText((raw:gsub("%c", "")), MAX_FOLDER_NAME)
        if name == "" then return nil end

        local now = os.time() * 1000
        ---@type integer?
        local id = MySQL.insert.await(
            "INSERT INTO tgiann_phone_note_folders (account_id, name, created_at) SELECT ?, ?, ? FROM DUAL WHERE (SELECT COUNT(*) FROM tgiann_phone_note_folders WHERE account_id = ?) < ?",
            { session.account.id, name, now, session.account.id, MAX_FOLDERS }
        )
        if not id or id == 0 then return nil end
        return { id = id, name = name, createdAt = now }
    end)

---Deletes a folder; its notes become unfiled.
lib.callback.register("tgiann-phone:noteFolderDelete",
    ---@param source integer
    ---@param raw any
    ---@return boolean
    function(source, raw)
        local session = Sessions.getReady(source)
        if not session or type(raw) ~= "number" then return false end
        local folderId = math.floor(raw)

        MySQL.update.await("UPDATE tgiann_phone_notes SET folder_id = NULL WHERE account_id = ? AND folder_id = ?", { session.account.id, folderId })
        MySQL.update.await("DELETE FROM tgiann_phone_note_folders WHERE account_id = ? AND id = ?", { session.account.id, folderId })
        return true
    end)
