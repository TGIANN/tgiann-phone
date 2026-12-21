---Garage phone notifications.

GarageNotify = {}

local APP = "garage"

---@param category "valet"|"impound"|"share"
---@param message string
---@param clickData? table
---@return PhoneNotificationData
function GarageNotify.data(category, message, clickData)
    return { app = APP, category = category, title = t("GARAGE_NOTIF_TITLE"), message = message, clickData = clickData }
end

---@param source number
---@param category "valet"|"impound"|"share"
---@param message string
---@param clickData? table
function GarageNotify.player(source, category, message, clickData)
    AddPhoneNotification(source, GarageNotify.data(category, message, clickData))
end

---@param citizenid string
---@param category "valet"|"impound"|"share"
---@param message string
---@param clickData? table
function GarageNotify.citizen(citizenid, category, message, clickData)
    GarageUtil.notifyCitizen(citizenid, GarageNotify.data(category, message, clickData))
end

---@param citizenid string
---@param plate string
---@return string
local function nameFor(citizenid, plate)
    local meta = GarageMeta.of(citizenid)[plate]
    return meta and meta.nickname or plate
end

AddEventHandler("tgiann-realparking:vehicleImpounded",
    ---@param rawPlate string
    ---@param ownerCid string
    ---@param reason? string
    function(rawPlate, ownerCid, reason)
        local invoker = tonumber(source)
        if invoker and invoker > 0 then return end
        if not PhoneApps.isEnabled(APP) then return end
        local plate = GarageUtil.plate(rawPlate)
        if not plate or type(ownerCid) ~= "string" or ownerCid == "" then return end
        local name = nameFor(ownerCid, plate)
        local message = type(reason) == "string" and reason ~= ""
            and t("GARAGE_NOTIF_IMPOUNDED_REASON", name, reason)
            or t("GARAGE_NOTIF_IMPOUNDED", name)
        GarageNotify.citizen(ownerCid, "impound", message, { app = APP, plate = plate })
    end)
