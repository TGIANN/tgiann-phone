local MAX_NOTES = 300
local MAX_TITLE = 80
local MAX_BODY = 10000
local MAX_FOLDER_NAME = 40
local PAGE_SIZE = 40

---@param row table
---@return table
local function toNote(row)
    return {
        id = row.id,
        title = row.title,
        body = row.body,
        folderId = row.folder_id,
        -- oxmysql returns TINYINT(1) as a boolean, raw MySQL as a number
        favorite = row.favorite == true or row.favorite == 1,
        locked = row.locked == true or row.locked == 1,
        createdAt = row.created_at,
        updatedAt = row.updated_at,
    }
end

---@param data table
---@return string, string, integer?, boolean, boolean
local function sanitizeNote(data)
    local title = type(data.title) == "string" and data.title:sub(1, MAX_TITLE) or ""
    local body = type(data.body) == "string" and data.body:sub(1, MAX_BODY) or ""
    local folderId = type(data.folderId) == "number" and math.floor(data.folderId) or nil
    return title, body, folderId, data.favorite == true, data.locked == true
end

---Paged: one extra row decides hasMore, folders ship with the first page only.
lib.callback.register("tgiann-phone:notesList", function(source, data)
    local session = Sessions.getReady(source)
    if not session then return { notes = {}, folders = {}, hasMore = false } end

    local offset = type(data) == "table" and type(data.offset) == "number" and math.max(0, math.floor(data.offset)) or 0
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
            folders[i] = { id = folderRows[i].id, name = folderRows[i].name, createdAt = folderRows[i].created_at }
        end
    end
    return { notes = notes, folders = folders, hasMore = hasMore }
end)

---Creates (no id) or fully updates (id) a note, returns the stored note.
lib.callback.register("tgiann-phone:noteSave", function(source, data)
    local session = Sessions.getReady(source)
    if not session or type(data) ~= "table" then return nil end

    local title, body, folderId, favorite, locked = sanitizeNote(data)
    if title == "" and body == "" then return nil end
    local now = os.time() * 1000

    if type(data.id) == "number" then
        local id = math.floor(data.id)
        MySQL.update.await(
            "UPDATE tgiann_phone_notes SET title = ?, body = ?, folder_id = ?, favorite = ?, locked = ?, updated_at = ? WHERE account_id = ? AND id = ?",
            { title, body, folderId, favorite and 1 or 0, locked and 1 or 0, now, session.account.id, id }
        )
        local row = MySQL.single.await("SELECT id, folder_id, title, body, favorite, locked, created_at, updated_at FROM tgiann_phone_notes WHERE account_id = ? AND id = ?", { session.account.id, id })
        return row and toNote(row) or nil
    end

    local count = MySQL.scalar.await("SELECT COUNT(*) FROM tgiann_phone_notes WHERE account_id = ?", { session.account.id })
    if count >= MAX_NOTES then return nil end

    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_notes (account_id, folder_id, title, body, favorite, locked, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        { session.account.id, folderId, title, body, favorite and 1 or 0, locked and 1 or 0, now, now }
    )
    return { id = id, title = title, body = body, folderId = folderId, favorite = favorite, locked = locked, createdAt = now, updatedAt = now }
end)

lib.callback.register("tgiann-phone:noteDelete", function(source, ids)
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
    MySQL.update.await(
        "DELETE FROM tgiann_phone_notes WHERE account_id = ? AND id IN (" .. placeholders .. ")",
        params
    )
    return true
end)

---Moves notes into a folder (folderId nil clears the assignment).
lib.callback.register("tgiann-phone:noteSetFolder", function(source, data)
    local session = Sessions.getReady(source)
    if not session or type(data) ~= "table" or type(data.ids) ~= "table" then return false end

    local ids = {}
    for i = 1, math.min(#data.ids, 64) do
        if type(data.ids[i]) == "number" then
            ids[#ids + 1] = math.floor(data.ids[i])
        end
    end
    if #ids == 0 then return true end

    local placeholders = string.rep("?,", #ids):sub(1, -2)
    if type(data.folderId) == "number" then
        MySQL.update.await(
            "UPDATE tgiann_phone_notes SET folder_id = ? WHERE account_id = ? AND id IN (" .. placeholders .. ")",
            { math.floor(data.folderId), session.account.id, table.unpack(ids) }
        )
    else
        MySQL.update.await(
            "UPDATE tgiann_phone_notes SET folder_id = NULL WHERE account_id = ? AND id IN (" .. placeholders .. ")",
            { session.account.id, table.unpack(ids) }
        )
    end
    return true
end)

lib.callback.register("tgiann-phone:noteFolderCreate", function(source, name)
    local session = Sessions.getReady(source)
    if not session then return nil end
    if type(name) ~= "string" then return nil end
    name = name:sub(1, MAX_FOLDER_NAME)
    if name == "" then return nil end

    local now = os.time() * 1000
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_note_folders (account_id, name, created_at) VALUES (?, ?, ?)",
        { session.account.id, name, now }
    )
    return { id = id, name = name, createdAt = now }
end)

---Deletes a folder; its notes become unfiled.
lib.callback.register("tgiann-phone:noteFolderDelete", function(source, folderId)
    local session = Sessions.getReady(source)
    if not session or type(folderId) ~= "number" then return false end

    MySQL.update.await("UPDATE tgiann_phone_notes SET folder_id = NULL WHERE account_id = ? AND folder_id = ?", { session.account.id, folderId })
    MySQL.update.await("DELETE FROM tgiann_phone_note_folders WHERE account_id = ? AND id = ?", { session.account.id, folderId })
    return true
end)
