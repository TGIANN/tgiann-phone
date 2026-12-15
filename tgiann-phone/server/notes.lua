local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;

local MAX_NOTES = 300
local MAX_TITLE = 80
local MAX_BODY = 10000
local MAX_FOLDER_NAME = 40
local PAGE_SIZE = 40
--- the most ids one delete or move takes
local MAX_IDS = 64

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

local function toFolder(row)
    return { id = row.id, name = row.name, createdAt = row.created_at }
end

--- What the page sent for `noteSave`, checked.
local function parseNoteInput(raw)
    if type(raw) ~= "table" then return nil end
    return {
        id = type(raw.id) == "number" and math.floor(raw.id) or nil,
        title = type(raw.title) == "string" and raw.title:sub(1, MAX_TITLE) or "",
        body = type(raw.body) == "string" and raw.body:sub(1, MAX_BODY) or "",
        folderId = type(raw.folderId) == "number" and math.floor(raw.folderId) or nil,
        favorite = raw.favorite == true,
        locked = raw.locked == true,
    }
end

--- The numbers of a client list, at most MAX_IDS of them, whole.
local function parseIds(raw)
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
lib.callback.register("tgiann-phone:notesList", function(source, raw)
    local session = Sessions.getReady(source)
    if not session then return { notes = {}, folders = {}, hasMore = false } end

    local offset = type(raw) == "table" and type(raw.offset) == "number" and math.max(0, math.floor(raw.offset)) or 0
    local rows = MySQL.query.await(
        "SELECT id, folder_id, title, body, favorite, locked, created_at, updated_at FROM tgiann_phone_notes WHERE account_id = ? ORDER BY updated_at DESC LIMIT ? OFFSET ?",
        { session.account.id, PAGE_SIZE + 1, offset }
    )
    local hasMore = #rows > PAGE_SIZE
    local notes = {}
    for i = 1, math.min(#rows, PAGE_SIZE) do
        notes[i] = toNote(rows[i])
    end

    local folders
    if offset == 0 then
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
lib.callback.register("tgiann-phone:noteSave", function(source, raw)
    local session = Sessions.getReady(source)
    local input = parseNoteInput(raw)
    if not session or not input then return nil end

    if input.title == "" and input.body == "" then return nil end
    local now = os.time() * 1000

    if input.id then
        MySQL.update.await(
            "UPDATE tgiann_phone_notes SET title = ?, body = ?, folder_id = ?, favorite = ?, locked = ?, updated_at = ? WHERE account_id = ? AND id = ?",
            { input.title, input.body, input.folderId, input.favorite and 1 or 0, input.locked and 1 or 0, now, session.account.id, input.id }
        )
        local row = MySQL.single.await("SELECT id, folder_id, title, body, favorite, locked, created_at, updated_at FROM tgiann_phone_notes WHERE account_id = ? AND id = ?", { session.account.id, input.id })
        return row and toNote(row) or nil
    end

    local count = MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_notes WHERE account_id = ?", { session.account.id })
    if count >= MAX_NOTES then return nil end

    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_notes (account_id, folder_id, title, body, favorite, locked, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        { session.account.id, input.folderId, input.title, input.body, input.favorite and 1 or 0, input.locked and 1 or 0, now, now }
    )
    return { id = id, title = input.title, body = input.body, folderId = input.folderId, favorite = input.favorite, locked = input.locked, createdAt = now, updatedAt = now }
end)

lib.callback.register("tgiann-phone:noteDelete", function(source, raw)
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
lib.callback.register("tgiann-phone:noteSetFolder", function(source, raw)
    local session = Sessions.getReady(source)
    if not session or type(raw) ~= "table" or type(raw.ids) ~= "table" then return false end

    local ids = parseIds(raw.ids)
    if #ids == 0 then return true end

    local placeholders = string.rep("?,", #ids):sub(1, -2)
    if type(raw.folderId) == "number" then
        MySQL.update.await(
            "UPDATE tgiann_phone_notes SET folder_id = ? WHERE account_id = ? AND id IN (" .. placeholders .. ")",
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

lib.callback.register("tgiann-phone:noteFolderCreate", function(source, raw)
    local session = Sessions.getReady(source)
    if not session or type(raw) ~= "string" then return nil end
    local name = raw:sub(1, MAX_FOLDER_NAME)
    if name == "" then return nil end

    local now = os.time() * 1000
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_note_folders (account_id, name, created_at) VALUES (?, ?, ?)",
        { session.account.id, name, now }
    )
    return { id = id, name = name, createdAt = now }
end)

---Deletes a folder; its notes become unfiled.
lib.callback.register("tgiann-phone:noteFolderDelete", function(source, raw)
    local session = Sessions.getReady(source)
    if not session or type(raw) ~= "number" then return false end
    local folderId = math.floor(raw)

    MySQL.update.await("UPDATE tgiann_phone_notes SET folder_id = NULL WHERE account_id = ? AND folder_id = ?", { session.account.id, folderId })
    MySQL.update.await("DELETE FROM tgiann_phone_note_folders WHERE account_id = ? AND id = ?", { session.account.id, folderId })
    return true
end)
-- built from notes.tlua by cfx-lua-ls
