local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

RegisterNuiCallback("profilePhotos", function(data, cb)
    cb(lib.callback.await("tgiann-phone:profilePhotos", false, data))
end)

RegisterNetEvent("tgiann-phone:contactAvatarChanged")
AddEventHandler("tgiann-phone:contactAvatarChanged", function(data)
    UiUtility.sendNuiMessage("contactAvatarChanged", data)
end)
-- built from contactPhotos.tlua by cfx-lua-ls
