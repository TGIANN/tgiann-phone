---Vehicles the player owns or has shared with them, as Garage shows them.
local GarageServer = __tlua['tgiann-phone/server/garage/callbacks'].GarageServer;
local GarageData = __tlua['tgiann-phone/server/garage/data'].GarageData;
local GarageUtil = __tlua['tgiann-phone/server/garage/util'].GarageUtil;
local PhoneExports = __tlua['tgiann-phone/server/exports/phone'].PhoneExports;

local function getPhoneVehicles(source)
    local session = PhoneExports.sessionOf(source)
    if not session then return {} end
    return GarageData.toPayload(GarageData.list(session))
end
Export("GetPhoneVehicles", getPhoneVehicles)

---Where one of the player's vehicles is: live position when it is out, else its garage or impound.
local function locatePhoneVehicle(source, plate)
    local normalised = GarageUtil.plate(plate)
    if not normalised or not PhoneExports.sessionOf(source) then return { ok = false, error = "not_found" } end
    return GarageServer.locate(source, normalised)
end
Export("LocatePhoneVehicle", locatePhoneVehicle)
-- built from exports.tlua by cfx-lua-ls
