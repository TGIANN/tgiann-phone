local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/garage/notifications'] = __tlua_m; ---Garage phone notifications.
local GarageMeta = __tlua['tgiann-phone/server/garage/meta'].GarageMeta;
local GarageUtil = __tlua['tgiann-phone/server/garage/util'].GarageUtil;
local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;
local AddPhoneNotification = __tlua['tgiann-phone/server/notification'].AddPhoneNotification;

local GarageNotify = {} __tlua_m.GarageNotify = GarageNotify;

local APP = "garage"

function GarageNotify.data(category, message, clickData)
    return { app = APP, category = category, title = t("GARAGE_NOTIF_TITLE"), message = message, clickData = clickData }
end

function GarageNotify.player(source, category, message, clickData)
    AddPhoneNotification(source, GarageNotify.data(category, message, clickData))
end

function GarageNotify.citizen(citizenid, category, message, clickData)
    GarageUtil.notifyCitizen(citizenid, GarageNotify.data(category, message, clickData))
end

local function nameFor(citizenid, plate)
    local meta = GarageMeta.of(citizenid)[plate]
    return meta and meta.nickname or plate
end

AddEventHandler("tgiann-realparking:vehicleImpounded", function(rawPlate, ownerCid, reason)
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
-- built from notifications.tlua by cfx-lua-ls
