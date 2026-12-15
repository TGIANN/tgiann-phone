local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/kiwitterPresence'] = __tlua_m; ---Kiwitter DM presence: a profile is online while a loaded phone is signed into it and it is not banned. Changes go to the loaded phones of its DM partners.
local SocialBans, SocialLogins = __tlua['tgiann-phone/server/phoneLib'].SocialBans, __tlua['tgiann-phone/server/phoneLib'].SocialLogins;

local Sessions = __tlua['tgiann-phone/server/classes/session'].Sessions;
;

local KiwitterPresence = {} __tlua_m.KiwitterPresence = KiwitterPresence;

local APP = "kiwitter"

---@type table<number, number> source -> profile id of the snapshot it loaded
local sourceProfile = {}
---@type table<number, true> online profile ids
local online = {}

local function accountOf(source)
    local session = Sessions.getReady(source)
    return session and session.account.id or nil
end

---Profile ids sharing a DM conversation with the profile.
local function partnersOf(profileId)
    local rows = MySQL.query.await([[
        SELECT DISTINCT o.address FROM tgiann_phone_conversation_members m
        JOIN tgiann_phone_conversation_members o ON o.conversation_id = m.conversation_id AND o.address <> m.address
        WHERE m.address = ?
    ]], { APP .. ":" .. profileId }) or {}
    local ids = {}
    for _, row in ipairs(rows) do
        local id = tonumber(tostring(row.address):match("^kiwitter:(%d+)$"))
        if id then ids[#ids + 1] = id end
    end
    return ids
end

local function isOnline(profileId)
    for source, id in pairs(sourceProfile) do
        if id == profileId and __tlua['tgiann-phone/server/kiwitter'].KiwitterService.loaded[source] then
            local accountId = accountOf(source)
            if accountId and SocialLogins.activeOf(APP, accountId) == profileId then
                return not SocialBans.isBanned(APP, profileId)
            end
        end
    end
    return false
end

---Recomputes the profile's presence; only a change is pushed.
function KiwitterPresence.refresh(profileId)
    local now = isOnline(profileId)
    if (online[profileId] == true) == now then return end
    online[profileId] = now or nil
    local wanted = {}
    for _, id in ipairs(partnersOf(profileId)) do wanted[id] = true end
    local delta = { type = "presence", id = profileId, online = now }
    for source, id in pairs(sourceProfile) do
        if wanted[id] and __tlua['tgiann-phone/server/kiwitter'].KiwitterService.loaded[source] then TriggerClientEvent("tgiann-phone:kiwitterDelta", source, delta) end
    end
end

---Binds a loaded phone to the profile of its snapshot (nil when the account has none).
function KiwitterPresence.track(source, profileId)
    local previous = sourceProfile[source]
    sourceProfile[source] = profileId
    if previous and previous ~= profileId then KiwitterPresence.refresh(previous) end
    if profileId then KiwitterPresence.refresh(profileId) end
end

---Online DM partners of the viewer.
function KiwitterPresence.onlineFor(viewerId)
    local list = {}
    for _, id in ipairs(partnersOf(viewerId)) do
        if online[id] then list[#list + 1] = id end
    end
    return list
end

AddEventHandler("playerDropped", function()
    local profileId = sourceProfile[source]
    sourceProfile[source] = nil
    if profileId then KiwitterPresence.refresh(profileId) end
end)
-- built from kiwitterPresence.tlua by cfx-lua-ls
