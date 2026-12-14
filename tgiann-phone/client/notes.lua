RegisterNuiCallback("notesList", function(data, cb)
    local page = lib.callback.await("tgiann-phone:notesList", false, data)
    cb(page)
end)

RegisterNuiCallback("noteSave", function(data, cb)
    local note = lib.callback.await("tgiann-phone:noteSave", false, data)
    cb(note)
end)

RegisterNuiCallback("noteDelete", function(data, cb)
    local ok = lib.callback.await("tgiann-phone:noteDelete", false, data.ids)
    cb(ok)
end)

RegisterNuiCallback("noteSetFolder", function(data, cb)
    local ok = lib.callback.await("tgiann-phone:noteSetFolder", false, data)
    cb(ok)
end)

RegisterNuiCallback("noteFolderCreate", function(data, cb)
    local folder = lib.callback.await("tgiann-phone:noteFolderCreate", false, data.name)
    cb(folder)
end)

RegisterNuiCallback("noteFolderDelete", function(data, cb)
    local ok = lib.callback.await("tgiann-phone:noteFolderDelete", false, data.id)
    cb(ok)
end)
-- built from notes.tlua by cfx-lua-ls
