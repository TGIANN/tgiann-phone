local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/appMarket'] = __tlua_m; local CustomApps = __tlua['tgiann-phone/client/customApps'].CustomApps;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;
local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;

local AppMarket = {} __tlua_m.AppMarket = AppMarket;

---Explicit install choices of the phone in use; ids missing here follow the default rule.
local installs = {}

function AppMarket.setInstalls(state)
    installs = type(state) == "table" and state or {}
end

function AppMarket.isInstalled(id)
    if PhoneApps.CORE[id] then return true end
    local app = CustomApps.get(id)
    if not app and not CustomApps.isBuiltin(id) then return false end
    if not app and not PhoneApps.isEnabled(id) then return false end
    if app and app.entry.removable == false then return true end
    local explicit = installs[id]
    if explicit ~= nil then return explicit == true end
    if app then return app.entry.removable == false end
    return PhoneApps.isDefaultInstalled(id)
end

local function applyInstallResult(result)
    if type(result) == "table" and type(result.installedState) == "table" then
        AppMarket.setInstalls(result.installedState)
    end
end

---@return boolean ok, string? errKey
function AppMarket.setInstalled(id, installed)
    local result
    if installed then
        result = lib.callback.await("tgiann-phone:appMarketInstall", false, { id = id })
    else
        result = lib.callback.await("tgiann-phone:appMarketUninstall", false, { id = id })
    end
    if type(result) ~= "table" then return false, "UI_DEVICE_ACTION_FAILED" end
    if not result.ok then return false, result.error end
    applyInstallResult(result)
    UiUtility.sendNuiMessageAsync("appInstallsChanged", { installedState = installs })
    local app = CustomApps.get(id)
    if app then
        local handler = app.handlers[installed and "onInstall" or "onDelete"]
        if handler then CreateThread(function() handler() end) end
    end
    return true
end

AddEventHandler("tgiann-phone:hook:phoneState", function(payload)
    if type(payload) ~= "table" then return end
    if payload.status ~= "ready" then
        AppMarket.setInstalls(nil)
        return
    end
    if type(payload.appInstalls) == "table" then AppMarket.setInstalls(payload.appInstalls) end
end)

RegisterNetEvent("tgiann-phone:appInstallsChanged")
AddEventHandler("tgiann-phone:appInstallsChanged", function(installedState)
    AppMarket.setInstalls(installedState)
    UiUtility.sendNuiMessageAsync("appInstallsChanged", { installedState = installs })
end)

RegisterNuiCallback("appMarketBoot", function(_, cb)
    local result = lib.callback.await("tgiann-phone:appMarketBoot", false)
    if type(result) == "table" and type(result.installed) == "table" then AppMarket.setInstalls(result.installed) end
    cb(result)
end)

RegisterNuiCallback("appMarketInstall", function(data, cb)
    local result = lib.callback.await("tgiann-phone:appMarketInstall", false, data)
    applyInstallResult(result)
    cb(result)
end)

RegisterNuiCallback("appMarketUninstall", function(data, cb)
    local result = lib.callback.await("tgiann-phone:appMarketUninstall", false, data)
    applyInstallResult(result)
    cb(result)
end)

RegisterNuiCallback("appMarketReviews", function(data, cb)
    cb(lib.callback.await("tgiann-phone:appMarketReviews", false, data))
end)

RegisterNuiCallback("appMarketRate", function(data, cb)
    cb(lib.callback.await("tgiann-phone:appMarketRate", false, data))
end)
-- built from appMarket.tlua by cfx-lua-ls
