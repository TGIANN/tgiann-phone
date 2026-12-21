-- lb-phone compatibility (server): exports of features tgiann-phone does not have (yet).
-- They return lb-phone's "nothing" values so calling scripts keep running. With config.debug on,
-- the first call of each one prints a warning to the server console.

-- Misc
LbServer.export("GetCellTowers", LbPhoneCompat.cellTowers)

-- InstaPic, Trendy and DarkChat run on tgiann-phone-apps (InstaFrame, Tiktak, Shade); without it they return
-- lb-phone's empty values

---`...`: values returned without tgiann-phone-apps.
---@param name string
---@param ... any
local function appsExport(name, ...)
    local defaults = table.pack(...)
    LbServer.export(name,
        ---@param ... any
        ---@return ...
        function(...)
            local result = table.pack(LbServer.apps(name, ...))
            if result[1] then return table.unpack(result, 2, result.n) end
            LbServer.warnOnce(name, "needs tgiann-phone-apps, it returns an empty value")
            return table.unpack(defaults, 1, defaults.n)
        end)
end

appsExport("PostInstaPic", false)
appsExport("DeleteInstaPicAccount", false)
appsExport("DeleteTrendyAccount", false)
appsExport("CreateDarkChatChannel", false, "UNAVAILABLE")
appsExport("DeleteDarkChatChannel", false)
appsExport("AddUserToDarkChatChannel", false)
appsExport("RemoveUserFromDarkChatChannel", false)

---@param name string
local function darkChatSender(name)
    LbServer.export(name,
        ---@param username any
        ---@param channel any
        ---@param value any
        ---@param cb any
        ---@return boolean
        function(username, channel, value, cb)
            local handled, ok = LbServer.apps(name, username, channel, value)
            if not handled then LbServer.warnOnce(name, "needs tgiann-phone-apps, it returns false") end
            ok = handled and ok == true
            LbServer.callback(cb, ok)
            return ok
        end)
end
darkChatSender("SendDarkChatMessage")
darkChatSender("SendDarkChatLocation")

-- Battery (server/battery.lua)
LbServer.export("SaveBattery",
    ---@param source any
    function(source)
        if tonumber(source) then BatteryStore.save(tonumber(source) --[[@as number]]) end
    end)
LbServer.export("SaveAllBatteries", BatteryStore.saveAll)
LbServer.export("IsPhoneDead",
    ---@param phoneNumber any
    ---@return boolean
    function(phoneNumber)
        local source = PhoneExports.getSourceByNumber(phoneNumber)
        return source ~= nil and BatteryStore.isDead(source)
    end)

-- Crypto: tgiann-phone-apps Moonshot
appsExport("AddCrypto", false)
appsExport("RemoveCrypto", false)
appsExport("AddCustomCoin")
appsExport("GetCoin")
appsExport("GetOwnedCoin", false)

-- Client side crypto exports: the player is the target
local CLIENT_CRYPTO = { GetCoinValue = true, GetCryptoWallet = true, GetOwnedCoin = true }
lib.callback.register("tgiann-phone:lbCrypto",
    ---@param name any
    ---@param coin any
    function(source, name, coin)
        if not CLIENT_CRYPTO[name] then return nil end
        local handled, result
        if name == "GetCoinValue" then
            handled, result = LbServer.apps(name, coin)
        elseif name == "GetCryptoWallet" then
            handled, result = LbServer.apps(name, source)
        else
            handled, result = LbServer.apps(name, source, coin)
        end
        if handled then return result end
        return nil
    end)

-- Companies (server/company.lua)
AddEventHandler("tgiann-phone:newCompanyMessage", function(message)
    if LbPhoneCompat.active then TriggerEvent("lb-phone:newCompanyMessage", message) end
end)
