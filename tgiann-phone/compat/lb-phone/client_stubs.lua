-- lb-phone features tgiann-phone does not have. Every export still exists so calling scripts never
-- break: each one returns a safe value and prints one warning per export when config.debug is on.
-- Replace a stub with a real body here when the matching feature is added to tgiann-phone.
local LbPhoneCompat = __tlua['tgiann-phone/compat/lb-phone/shared'].LbPhoneCompat;

local PhoneBattery = __tlua['tgiann-phone/client/battery'].PhoneBattery;
local LbPhoneClient = __tlua['tgiann-phone/compat/lb-phone/client'].LbPhoneClient;
local CompanyExports = __tlua['tgiann-phone/client/company'].CompanyExports;

local stub = LbPhoneClient.stub

LbPhoneClient.export("GetCellTowers", LbPhoneCompat.cellTowers)
stub("IsLive", function() return false end)

-- Battery (client/battery.lua, config.battery): with the battery off the phone is always full and never dies
LbPhoneClient.export("IsPhoneDead", PhoneBattery.isDead)
LbPhoneClient.export("GetBattery", function() return config.battery.active and math.floor(PhoneBattery.level + 0.5) or 100 end)
LbPhoneClient.export("IsCharging", function() return PhoneBattery.charging end)
LbPhoneClient.export("SetBattery", function(battery)
    if tonumber(battery) then PhoneBattery.set(tonumber(battery) --[[@as number]], true) end
end)
LbPhoneClient.export("ToggleCharging", function(charging) PhoneBattery.setCharging(charging == true) end)

AddEventHandler("tgiann-phone:phoneDied", function()
    if LbPhoneCompat.active then TriggerEvent("lb-phone:phoneDied") end
end)

-- Companies: fixed lines of configCalls.lua (client/company.lua)
LbPhoneClient.export("SendCompanyMessage", CompanyExports.sendCompanyMessage)
LbPhoneClient.export("SendCompanyCoords", CompanyExports.sendCompanyCoords)
LbPhoneClient.export("GetCompanyCallsStatus", CompanyExports.getCompanyCallsStatus)
LbPhoneClient.export("ToggleCompanyCalls", CompanyExports.setCompanyCalls)

-- Crypto: tgiann-phone-apps Moonshot (coin = its ticker)
LbPhoneClient.export("GetCoinValue", function(coin)
    return lib.callback.await("tgiann-phone:lbCrypto", false, "GetCoinValue", coin)
end)
LbPhoneClient.export("GetCryptoWallet", function()
    return lib.callback.await("tgiann-phone:lbCrypto", false, "GetCryptoWallet") or {}
end)
LbPhoneClient.export("GetOwnedCoin", function(coin)
    return lib.callback.await("tgiann-phone:lbCrypto", false, "GetOwnedCoin", coin) or nil
end)

---Trays scripts create and later update/remove by id.
---Only the creating resource may touch its entries, all of them go away when it stops.
local owned = { musicTray = {}, liveTray = {} }
local ownedSeq = 0

---@return string|number id
local function own(kind, id, data)
    ownedSeq += 1
    id = id or ("%s-%d"):format(kind, ownedSeq)
    owned[kind][id] = { id = id, resource = GetInvokingResource() or cache.resource, data = data }
    return id
end

local function ownedBy(kind, id)
    local entry = owned[kind][id]
    if entry and entry.resource == (GetInvokingResource() or cache.resource) then return entry end
    return nil
end

---@param id any nil = every entry of the calling resource
---@return boolean removed
local function disown(kind, id)
    local resource = GetInvokingResource() or cache.resource
    if id ~= nil then
        if not ownedBy(kind, id) then return false end
        owned[kind][id] = nil
        return true
    end
    for key, entry in pairs(owned[kind]) do
        if entry.resource == resource then owned[kind][key] = nil end
    end
    return true
end

---@param patch any table or a single key
---@param value any used with a single key
---@return boolean success, string? errorReason
local function updateOwned(kind, id, patch, value)
    local entry = ownedBy(kind, id)
    if not entry then return false, "not_found" end
    if type(patch) == "table" then
        local fields = patch
        for key, v in pairs(fields) do
            entry.data[key] = v
        end
    elseif type(patch) == "string" then
        entry.data[patch] = value
    end
    return true
end

-- Music / activity trays: accepted and remembered, nothing is shown on the phone
stub("ShowMusicTray", function(options)
    if type(options) ~= "table" then return false, "invalid_options" end
    return own("musicTray", options.id, options)
end)
stub("UpdateMusicTray", function(id, patch, value) return updateOwned("musicTray", id, patch, value) end)
stub("RemoveMusicTray", function(id)
    if disown("musicTray", id) then return true end
    return false, "not_found"
end)
stub("ShowLiveTray", function(options)
    if type(options) ~= "table" then return nil end
    return own("liveTray", nil, options)
end)
stub("UpdateLiveTray", function(id, patch, value) return updateOwned("liveTray", id, patch, value) end)
stub("RemoveLiveTray", function(id)
    if disown("liveTray", id) then return true end
    return false, "not_found"
end)

AddEventHandler("onResourceStop", function(resource)
    for _, entries in pairs(owned) do
        for key, entry in pairs(entries) do
            if entry.resource == resource then entries[key] = nil end
        end
    end
end)
-- built from client_stubs.tlua by cfx-lua-ls
