-- lb-phone features tgiann-phone does not have. Every export still exists so calling scripts never
-- break: each one returns a safe value and prints one warning per export when config.debug is on.
-- Replace a stub with a real body here when the matching feature is added to tgiann-phone.

local stub = LbPhoneClient.stub

LbPhoneClient.export("GetCellTowers", LbPhoneCompat.cellTowers)
stub("IsLive",
    ---@return boolean
    function() return false end)

-- Battery (client/battery.lua, config.battery): with the battery off the phone is always full and never dies
LbPhoneClient.export("IsPhoneDead", PhoneBattery.isDead)
LbPhoneClient.export("GetBattery",
    ---@return integer
    function() return config.battery.active and math.floor(PhoneBattery.level + 0.5) or 100 end)
LbPhoneClient.export("IsCharging",
    ---@return boolean
    function() return PhoneBattery.charging end)
LbPhoneClient.export("SetBattery",
    ---@param battery any
    function(battery)
        if tonumber(battery) then PhoneBattery.set(tonumber(battery) --[[@as number]], true) end
    end)
LbPhoneClient.export("ToggleCharging",
    ---@param charging any
    function(charging) PhoneBattery.setCharging(charging == true) end)

AddEventHandler("tgiann-phone:phoneDied", function()
    if LbPhoneCompat.active then TriggerEvent("lb-phone:phoneDied") end
end)

-- Companies: fixed lines of configCalls.lua (client/company.lua)
LbPhoneClient.export("SendCompanyMessage", CompanyExports.sendCompanyMessage)
LbPhoneClient.export("SendCompanyCoords", CompanyExports.sendCompanyCoords)
LbPhoneClient.export("GetCompanyCallsStatus", CompanyExports.getCompanyCallsStatus)
LbPhoneClient.export("ToggleCompanyCalls", CompanyExports.setCompanyCalls)

-- Crypto: tgiann-phone-apps Moonshot (coin = its ticker)
LbPhoneClient.export("GetCoinValue",
    ---@param coin any
    ---@return any
    function(coin)
        return lib.callback.await("tgiann-phone:lbCrypto", false, "GetCoinValue", coin)
    end)
LbPhoneClient.export("GetCryptoWallet",
    ---@return any
    function()
        return lib.callback.await("tgiann-phone:lbCrypto", false, "GetCryptoWallet") or {}
    end)
LbPhoneClient.export("GetOwnedCoin",
    ---@param coin any
    ---@return any
    function(coin)
        return lib.callback.await("tgiann-phone:lbCrypto", false, "GetOwnedCoin", coin) or nil
    end)

---Trays scripts create and later update/remove by id.
---Only the creating resource may touch its entries, all of them go away when it stops.
---@type table<string, table<string|number, LbCompatOwned>>
local owned = { musicTray = {}, liveTray = {} }
local ownedSeq = 0

---Returns `id`.
---@param kind string
---@param id? string|number
---@param data table
---@return string|number
local function own(kind, id, data)
    ownedSeq += 1
    id = id or ("%s-%d"):format(kind, ownedSeq)
    owned[kind][id] = { id = id, resource = GetInvokingResource() or cache.resource, data = data }
    return id
end

---@param kind string
---@param id any
---@return LbCompatOwned?
local function ownedBy(kind, id)
    local entry = owned[kind][id]
    if entry and entry.resource == (GetInvokingResource() or cache.resource) then return entry end
    return nil
end

---`id`: nil = every entry of the calling resource.
---Returns `removed`.
---@param kind string
---@param id any
---@return boolean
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

---`patch`: table or a single key.
---`value`: used with a single key.
---Returns `success`, `errorReason`.
---@param kind string
---@param id any
---@param patch any
---@param value any
---@return boolean, string?
local function updateOwned(kind, id, patch, value)
    local entry = ownedBy(kind, id)
    if not entry then return false, "not_found" end
    if type(patch) == "table" then
        ---@type table<string, any>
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
stub("ShowMusicTray",
    ---@param options any
    ---@return boolean|string|number, string?
    function(options)
        if type(options) ~= "table" then return false, "invalid_options" end
        return own("musicTray", options.id, options)
    end)
stub("UpdateMusicTray",
    ---@param id any
    ---@param patch any
    ---@param value any
    ---@return boolean, string?
    function(id, patch, value) return updateOwned("musicTray", id, patch, value) end)
stub("RemoveMusicTray",
    ---@param id any
    ---@return boolean, string?
    function(id)
        if disown("musicTray", id) then return true end
        return false, "not_found"
    end)
stub("ShowLiveTray",
    ---@param options any
    ---@return string|number|nil
    function(options)
        if type(options) ~= "table" then return nil end
        return own("liveTray", nil, options)
    end)
stub("UpdateLiveTray",
    ---@param id any
    ---@param patch any
    ---@param value any
    ---@return boolean, string?
    function(id, patch, value) return updateOwned("liveTray", id, patch, value) end)
stub("RemoveLiveTray",
    ---@param id any
    ---@return boolean, string?
    function(id)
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
