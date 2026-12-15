---Garage car sharing through tgiann-realparking (not offered without it).
local GarageRealparking = __tlua['tgiann-phone/server/garage/backends/realparking'].GarageRealparking;
local GarageServer = __tlua['tgiann-phone/server/garage/callbacks'].GarageServer;
local GarageData = __tlua['tgiann-phone/server/garage/data'].GarageData;
local GarageNotify = __tlua['tgiann-phone/server/garage/notifications'].GarageNotify;
local PhoneExports = __tlua['tgiann-phone/server/exports/phone'].PhoneExports;

local SHARE_ERRORS = {
    SHARE_DISABLED = "share_disabled",
    INVALID = "failed",
    NOT_OWNER = "not_owner",
    SELF = "self",
    PLAYER_NOT_FOUND = "no_target",
    ALREADY_SHARED = "already_shared",
    LIMIT_REACHED = "share_limit",
    NOT_SHARED = "not_shared",
}

local function shareError(code)
    return code and SHARE_ERRORS[code] or "failed"
end

---@return PhoneSession?, string? plate, GarageEntry? entry, string? error
local function ownedRequest(source, data)
    local session, plate = GarageServer.request(source, data)
    if not session or not plate then return nil, nil, nil, "failed" end
    if not GarageServer.shareInfo().enabled then return nil, nil, nil, "share_disabled" end
    local entry = GarageData.find(session, plate)
    if not entry then return nil, nil, nil, "not_found" end
    if not GarageData.isOwner(entry, session.citizenid) then return nil, nil, nil, "not_owner" end
    return session, plate, entry, nil
end

local function holderOf(number)
    local digits = PhoneExports.digits(number)
    if not digits then return nil end
    local row = MySQL.single.await("SELECT holder_citizenid, holder_name FROM tgiann_phone_numbers WHERE number = ?", { digits })
    if not row or not row.holder_citizenid then return nil end
    return { citizenid = row.holder_citizenid, name = row.holder_name or digits }
end

lib.callback.register("tgiann-phone:garageShares", function(source, data)
    local session, plate, _, err = ownedRequest(source, data)
    if not session or not plate then return { ok = false, error = err, list = {} } end
    return { ok = true, list = GarageRealparking.shares(plate) }
end)

lib.callback.register("tgiann-phone:garageShare", function(source, data)
    local session, plate, entry, err = ownedRequest(source, data)
    if not session or not plate or not entry then return { ok = false, error = err } end
    local target = holderOf(data.number)
    if not target then return { ok = false, error = "no_target" } end
    if target.citizenid == session.citizenid then return { ok = false, error = "self" } end
    local ownerName = tgiLib.getCharacterName(session.xPlayer)
    local name = entry.vehicle.label and ("%s (%s)"):format(entry.vehicle.label, plate) or plate

    local ok, code = GarageRealparking.share(session.citizenid, plate, target.citizenid)
    if not ok then return { ok = false, error = shareError(code) } end
    GarageNotify.citizen(target.citizenid, "share", t("GARAGE_NOTIF_SHARED", ownerName, name), { app = "garage", plate = plate })
    return { ok = true }
end)

lib.callback.register("tgiann-phone:garageUnshare", function(source, data)
    local session, plate, _, err = ownedRequest(source, data)
    if not session or not plate then return { ok = false, error = err } end
    if type(data.cid) ~= "string" or data.cid == "" then
        return { ok = false, error = "failed" }
    end
    local ok, code = GarageRealparking.unshare(session.citizenid, plate, data.cid)
    if not ok then return { ok = false, error = shareError(code) } end
    return { ok = true }
end)
-- built from share.tlua by cfx-lua-ls
