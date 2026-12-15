local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/exports/apps'] = __tlua_m; ---Install state of every app on the player's phone (built-ins, registered custom apps and explicit choices).
local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;
local AppMarket = __tlua['tgiann-phone/server/appMarket'].AppMarket;
local PhoneExports = __tlua['tgiann-phone/server/exports/phone'].PhoneExports;

local function getPhoneAppInstalls(source)
    local session = PhoneExports.sessionOf(source)
    if not session then return {} end
    return AppMarket.getEffectiveInstalls(session.account.id)
end
local AppExports = {} __tlua_m.AppExports = AppExports;

AppExports.getPhoneAppInstalls = getPhoneAppInstalls
Export("GetPhoneAppInstalls", getPhoneAppInstalls)

-- App Market entry of an app the calling script adds: its price and whether every phone has it (defaultApp). The
-- client AddPhoneApp still shows the app; it goes away when the calling resource stops.
Export("AddPhoneApp", function(app)
    return AppMarket.addServerApp(app, GetInvokingResource() or cache.resource)
end)
Export("RemovePhoneApp", function(id)
    return AppMarket.removeServerApp(id, GetInvokingResource() or cache.resource)
end)

local function isPhoneAppInstalled(source, appId)
    local id = AppMarket.validId(appId)
    local session = id and PhoneExports.sessionOf(source)
    if not session then return false end
    return AppMarket.isInstalled(session.account.id, id --[[@as string]])
end
AppExports.isPhoneAppInstalled = isPhoneAppInstalled
Export("IsPhoneAppInstalled", isPhoneAppInstalled)

---Installs or removes an app on the player's phone for free (core and non-removable apps can not be removed).
---@return boolean ok, string? error
local function setPhoneAppInstalled(source, appId, installed)
    local id = AppMarket.validId(appId)
    if not id then return false, "UI_APPMARKET_ERR_UNAVAILABLE" end
    local session = PhoneExports.sessionOf(source)
    if not session then return false, "UI_APPMARKET_ERR_UNAVAILABLE" end
    local ok, err = AppMarket.setInstalled(session.account.id, id, installed == true)
    return ok, err
end
AppExports.setPhoneAppInstalled = setPhoneAppInstalled
Export("SetPhoneAppInstalled", setPhoneAppInstalled)

---Whether the server has the app turned on (admin panel, Apps tab). Custom app ids are always on.
local function isPhoneAppEnabled(appId)
    return type(appId) == "string" and PhoneApps.isEnabled(appId)
end
AppExports.isPhoneAppEnabled = isPhoneAppEnabled
Export("IsPhoneAppEnabled", isPhoneAppEnabled)
-- built from apps.tlua by cfx-lua-ls
