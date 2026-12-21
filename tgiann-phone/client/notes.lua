RegisterNuiCallback("notesList", function(data, cb)
    ---@type NotesPayload
    local page = lib.callback.await("tgiann-phone:notesList", false, data)
    cb(page)
end)

RegisterNuiCallback("noteSave", function(data, cb)
    ---@type PhoneNote?
    local note = lib.callback.await("tgiann-phone:noteSave", false, data)
    cb(note)
end)

RegisterNuiCallback("noteDelete", function(data, cb)
    ---@type boolean
    local ok = lib.callback.await("tgiann-phone:noteDelete", false, data.ids)
    cb(ok)
end)

RegisterNuiCallback("noteSetFolder", function(data, cb)
    ---@type boolean
    local ok = lib.callback.await("tgiann-phone:noteSetFolder", false, data)
    cb(ok)
end)

RegisterNuiCallback("noteFolderCreate", function(data, cb)
    ---@type NoteFolder?
    local folder = lib.callback.await("tgiann-phone:noteFolderCreate", false, data.name)
    cb(folder)
end)

RegisterNuiCallback("noteFolderDelete", function(data, cb)
    ---@type boolean
    local ok = lib.callback.await("tgiann-phone:noteFolderDelete", false, data.id)
    cb(ok)
end)
