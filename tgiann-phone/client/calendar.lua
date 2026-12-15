local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

RegisterNuiCallback("calendarBoot", function(_, cb)
    cb(lib.callback.await("tgiann-phone:calendarBoot", false))
end)

RegisterNuiCallback("calendarMonth", function(data, cb)
    cb(lib.callback.await("tgiann-phone:calendarMonth", false, data))
end)

RegisterNuiCallback("calendarSave", function(data, cb)
    cb(lib.callback.await("tgiann-phone:calendarSave", false, data))
end)

RegisterNuiCallback("calendarDelete", function(data, cb)
    cb(lib.callback.await("tgiann-phone:calendarDelete", false, data))
end)

RegisterNuiCallback("calendarPublish", function(data, cb)
    cb(lib.callback.await("tgiann-phone:calendarPublish", false, data))
end)

RegisterNuiCallback("calendarApprove", function(data, cb)
    cb(lib.callback.await("tgiann-phone:calendarApprove", false, data))
end)

RegisterNuiCallback("calendarBrowse", function(data, cb)
    cb(lib.callback.await("tgiann-phone:calendarBrowse", false, data))
end)

RegisterNuiCallback("calendarStats", function(data, cb)
    cb(lib.callback.await("tgiann-phone:calendarStats", false, data))
end)

RegisterNuiCallback("calendarWaypoint", function(data, cb)
    local coords = type(data) == "table" and data.coords
    if type(coords) ~= "table" or type(coords.x) ~= "number" or type(coords.y) ~= "number" then
        return cb({ ok = false })
    end
    SetNewWaypoint(coords.x + 0.0, coords.y + 0.0)
    tgiLib.notif(t("CALENDAR_WAYPOINT_SET"), "success")
    cb({ ok = true })
end)

local function groundZ(x, y, fallbackZ)
    local found, z = GetGroundZFor_3dCoord(x, y, 1000.0, false)
    if found then return z end
    return fallbackZ
end

RegisterNuiCallback("calendarCoords", function(data, cb)
    local mode = type(data) == "table" and data.mode
    if mode == "current" then
        local coords = GetEntityCoords(cache.ped)
        return cb({ coords = { x = coords.x, y = coords.y, z = coords.z } })
    end
    if mode == "waypoint" then
        local blip = GetFirstBlipInfoId(8)
        if DoesBlipExist(blip) then
            local coords = GetBlipInfoIdCoord(blip)
            return cb({ coords = { x = coords.x, y = coords.y, z = groundZ(coords.x, coords.y, coords.z) } })
        end
    end
    cb({ coords = json.null })
end)

RegisterNetEvent("tgiann-phone:calendarDelta")
AddEventHandler("tgiann-phone:calendarDelta", function(delta)
    UiUtility.sendNuiMessage("calendarDelta", delta)
end)
-- built from calendar.tlua by cfx-lua-ls
