local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/garage/meta'] = __tlua_m; ---Phone-side nickname and favourite of a character's vehicles.
local ClipText = __tlua['tgiann-phone/server/phoneLib'].ClipText;

local GarageUtil = __tlua['tgiann-phone/server/garage/util'].GarageUtil;

local GarageMeta = {} __tlua_m.GarageMeta = GarageMeta;

local MAX_NICKNAME = 30

function GarageMeta.of(citizenid)
    local rows = MySQL.query.await("SELECT plate, nickname, favorite FROM tgiann_phone_garage_meta WHERE citizenid = ?", { citizenid }) or {}
    local map = {}
    for i = 1, #rows do
        local plate = GarageUtil.plate(rows[i].plate)
        if plate then
            map[plate] = {
                nickname = type(rows[i].nickname) == "string" and rows[i].nickname ~= "" and rows[i].nickname or nil,
                favorite = rows[i].favorite == 1 or rows[i].favorite == true,
            }
        end
    end
    return map
end

---@return string? nickname "" clears, nil when invalid
function GarageMeta.cleanNickname(value)
    if type(value) ~= "string" then return nil end
    local text = value:gsub("%c", " "):match("^%s*(.-)%s*$")
    return ClipText(text, MAX_NICKNAME)
end

---@param nickname? string "" clears
function GarageMeta.set(citizenid, plate, nickname, favorite)
    local current = GarageMeta.of(citizenid)[plate] or { favorite = false }
    local nextNickname = current.nickname or ""
    if nickname ~= nil then nextNickname = nickname end
    local nextFavorite = current.favorite
    if favorite ~= nil then nextFavorite = favorite end
    if nextNickname == "" and not nextFavorite then
        MySQL.update.await("DELETE FROM tgiann_phone_garage_meta WHERE citizenid = ? AND plate = ?", { citizenid, plate })
        return
    end
    MySQL.insert.await(
        "INSERT INTO tgiann_phone_garage_meta (citizenid, plate, nickname, favorite) VALUES (?, ?, NULLIF(?, ''), ?) ON DUPLICATE KEY UPDATE nickname = VALUES(nickname), favorite = VALUES(favorite)",
        { citizenid, plate, nextNickname, nextFavorite and 1 or 0 }
    )
end
-- built from meta.tlua by cfx-lua-ls
