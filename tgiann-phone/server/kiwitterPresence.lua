---Kiwitter DM presence: a profile is online while a loaded phone is signed into it and it is not banned. Changes go to the loaded phones of its DM partners.

KiwitterPresence = {}

local APP = "kiwitter"

---source -> profile id of the snapshot it loaded.
---@type table<number, number>
local sourceProfile = {}
---online profile ids.
---@type table<number, true>
local online = {}

---@param source number
---@return number?
local function accountOf(source)
    local session = Sessions.getReady(source)
    return session and session.account.id or nil
end

---Profile ids sharing a DM conversation with the profile.
---@param profileId number
---@return number[]
local function partnersOf(profileId)
    local rows = MySQL.query.await([[
        SELECT DISTINCT o.address FROM tgiann_phone_conversation_members m
        JOIN tgiann_phone_conversation_members o ON o.conversation_id = m.conversation_id AND o.address <> m.address
        WHERE m.address = ?
    ]], { APP .. ":" .. profileId }) or {}
    ---@type number[]
    local ids = {}
    for _, row in ipairs(rows) do
        local id = tonumber(tostring(row.address):match("^kiwitter:(%d+)$"))
        if id then ids[#ids + 1] = id end
    end
    return ids
end

---@param profileId number
---@return boolean
local function isOnline(profileId)
    for source, id in pairs(sourceProfile) do
        if id == profileId and KiwitterService.loaded[source] then
            local accountId = accountOf(source)
            if accountId and SocialLogins.activeOf(APP, accountId) == profileId then
                return not SocialBans.isBanned(APP, profileId)
            end
        end
    end
    return false
end

---Recomputes the profile's presence; only a change is pushed.
---@param profileId number
function KiwitterPresence.refresh(profileId)
    local now = isOnline(profileId)
    if (online[profileId] == true) == now then return end
    online[profileId] = now or nil
    ---@type table<number, boolean>
    local wanted = {}
    for _, id in ipairs(partnersOf(profileId)) do wanted[id] = true end
    local delta = { type = "presence", id = profileId, online = now }
    for source, id in pairs(sourceProfile) do
        if wanted[id] and KiwitterService.loaded[source] then TriggerClientEvent("tgiann-phone:kiwitterDelta", source, delta) end
    end
end

---Binds a loaded phone to the profile of its snapshot (nil when the account has none).
---@param source number
---@param profileId number?
function KiwitterPresence.track(source, profileId)
    local previous = sourceProfile[source]
    sourceProfile[source] = profileId
    if previous and previous ~= profileId then KiwitterPresence.refresh(previous) end
    if profileId then KiwitterPresence.refresh(profileId) end
end

---Online DM partners of the viewer.
---@param viewerId number
---@return number[]
function KiwitterPresence.onlineFor(viewerId)
    ---@type number[]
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
