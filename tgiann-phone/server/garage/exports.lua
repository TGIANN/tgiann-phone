---Vehicles the player owns or has shared with them, as Garage shows them.
---@param source number
---@return PhoneVehicle[]
local function getPhoneVehicles(source)
    local session = PhoneExports.sessionOf(source)
    if not session then return {} end
    return GarageData.toPayload(GarageData.list(session))
end
PhoneExports.getPhoneVehicles = getPhoneVehicles
Export("GetPhoneVehicles", getPhoneVehicles)

---Where one of the player's vehicles is: live position when it is out, else its garage or impound.
---@param source number
---@param plate string
---@return { ok: boolean, error?: string, x?: number, y?: number, live?: boolean, label?: string }
local function locatePhoneVehicle(source, plate)
    local normalised = GarageUtil.plate(plate)
    if not normalised or not PhoneExports.sessionOf(source) then return { ok = false, error = "not_found" } end
    return GarageServer.locate(source, normalised)
end
PhoneExports.locatePhoneVehicle = locatePhoneVehicle
Export("LocatePhoneVehicle", locatePhoneVehicle)
