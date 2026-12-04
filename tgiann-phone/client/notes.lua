RegisterNuiCallback("notesList", function(data, cb)
    cb(lib.callback.await("tgiann-phone:notesList", false, data))
end)

RegisterNuiCallback("noteSave", function(data, cb)
    cb(lib.callback.await("tgiann-phone:noteSave", false, data))
end)

RegisterNuiCallback("noteDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:noteDelete", false, data.ids))
end)

RegisterNuiCallback("noteSetFolder", function(data, cb)
    cb(lib.callback.await("tgiann-phone:noteSetFolder", false, data))
end)

RegisterNuiCallback("noteFolderCreate", function(data, cb)
    cb(lib.callback.await("tgiann-phone:noteFolderCreate", false, data.name))
end)

RegisterNuiCallback("noteFolderDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:noteFolderDelete", false, data.id))
end)
