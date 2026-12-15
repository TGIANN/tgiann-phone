-- lb-phone compatibility (server): exports of features tgiann-phone does not have (yet).
-- They return lb-phone's "nothing" values so calling scripts keep running. With config.debug on,
-- the first call of each one prints a warning to the server console.
local LbPhoneCompat = __tlua['tgiann-phone/compat/lb-phone/shared'].LbPhoneCompat;

local BatteryStore = __tlua['tgiann-phone/server/battery'].BatteryStore;

local LbServer = __tlua['tgiann-phone/compat/lb-phone/server'].LbServer;
local PhoneExports = __tlua['tgiann-phone/server/exports/phone'].PhoneExports;

-- Misc
LbServer.export("GetCellTowers", LbPhoneCompat.cellTowers)

-- InstaPic, Trendy and DarkChat run on tgiann-phone-apps (InstaFrame, Tiktak, Shade); without it they return
-- lb-phone's empty values

---@param ... any values returned without tgiann-phone-apps
local function appsExport(name, ...)
    local defaults = table.pack(...)
    LbServer.export(name, function(...)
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

local function darkChatSender(name)
    LbServer.export(name, function(username, channel, value, cb)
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
LbServer.export("SaveBattery", function(source)
    if tonumber(source) then BatteryStore.save(tonumber(source) --[[@as number]]) end
end)
LbServer.export("SaveAllBatteries", BatteryStore.saveAll)
LbServer.export("IsPhoneDead", function(phoneNumber)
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
lib.callback.register("tgiann-phone:lbCrypto", function(source, name, coin)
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
-- built from server_stubs.tlua by cfx-lua-ls
