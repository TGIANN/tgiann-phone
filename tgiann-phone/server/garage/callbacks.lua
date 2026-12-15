local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/garage/callbacks'] = __tlua_m; ---Garage list, locate and meta callbacks.
;

local GarageData = __tlua['tgiann-phone/server/garage/data'].GarageData;
local GarageMeta = __tlua['tgiann-phone/server/garage/meta'].GarageMeta;
local GarageUtil = __tlua['tgiann-phone/server/garage/util'].GarageUtil;

local GarageServer = {} __tlua_m.GarageServer = GarageServer;

---Sharing is tgiann-realparking's own feature: it is there only while the realparking backend runs.
function GarageServer.shareInfo()
    return { enabled = GarageData.backendName() == "realparking" }
end

---@return PhoneSession?, string? plate
function GarageServer.request(source, data)
    local session = GarageUtil.session(source)
    if not session or type(data) ~= "table" then return nil end
    local plate = GarageUtil.plate(data.plate)
    if not plate then return nil end
    return session, plate
end

lib.callback.register("tgiann-phone:garageList", function(source)
    local session = GarageUtil.session(source)
    if not session then return { vehicles = {} } end
    local valet = config.garage.valet
    local remote = config.garage.remote
    return {
        vehicles = GarageData.toPayload(GarageData.list(session)),
        valet = {
            enabled = valet.enabled == true and GarageData.backend().canTakeOut(),
            base = valet.basePrice,
            perKm = valet.perKm,
            cooldownLeft = __tlua['tgiann-phone/server/garage/valet'].GarageValet.cooldownLeft(session.citizenid),
        },
        remote = { enabled = remote.enabled == true, range = remote.range, actions = remote.actions },
        share = GarageServer.shareInfo(),
        imageUrl = tgiLib.GetVehicleImageUrl(), -- tgiann-lib config.vehicleImages, a missing picture shows a silhouette
    }
end)

function GarageServer.locate(source, plate)
    local session = GarageUtil.session(source)
    if not session then return { ok = false, error = "failed" } end
    local entry = GarageData.find(session, plate)
    if not entry then return { ok = false, error = "not_found" } end
    local point = GarageData.locate(entry, GarageUtil.playerCoords(source))
    if not point then return { ok = false, error = "no_location" } end
    return { ok = true, x = point.x, y = point.y, live = point.live, label = point.label }
end

lib.callback.register("tgiann-phone:garageLocate", function(source, data)
    local session, plate = GarageServer.request(source, data)
    if not session or not plate then return { ok = false, error = "failed" } end
    return GarageServer.locate(source, plate)
end)

lib.callback.register("tgiann-phone:garageSetMeta", function(source, data)
    local session, plate = GarageServer.request(source, data)
    if not session or not plate then return { ok = false } end
    local nickname
    if data.nickname ~= nil then
        nickname = GarageMeta.cleanNickname(data.nickname)
        if not nickname then return { ok = false } end
    end
    local favorite
    if data.favorite ~= nil then favorite = data.favorite == true end
    if nickname == nil and favorite == nil then return { ok = false } end
    if not GarageData.find(session, plate) then return { ok = false } end
    GarageMeta.set(session.citizenid, plate, nickname, favorite)
    return { ok = true }
end)
-- built from callbacks.tlua by cfx-lua-ls
