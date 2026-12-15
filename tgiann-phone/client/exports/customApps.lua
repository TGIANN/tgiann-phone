local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/exports/customApps'] = __tlua_m; local CustomApps = __tlua['tgiann-phone/client/customApps'].CustomApps;

local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;
local AppMarket = __tlua['tgiann-phone/client/appMarket'].AppMarket;

---@param resource? string resource that owns the app (removed when it stops)
---@return boolean ok, string? err
local function addPhoneApp(app, resource)
    return CustomApps.add(app, resource or cache.resource, "custom")
end

---@param resource? string only an app added by this resource is removed
---@return boolean ok, string? err
local function removePhoneApp(id, resource)
    return CustomApps.remove(id, resource or cache.resource)
end

---@param id string app id, "any" sends to every custom app
---@param data any delivered to the app unchanged (window "message" event)
---@return boolean ok, string? err
local function sendPhoneAppMessage(id, data)
    return CustomApps.sendMessage(id, data)
end

---@return boolean ok, string? errKey
local function setPhoneAppInstalled(id, installed)
    if type(id) ~= "string" or id == "" then return false, "missing identifier" end
    if not CustomApps.get(id) and not CustomApps.isBuiltin(id) then return false, "app not found" end
    return AppMarket.setInstalled(id, installed == true)
end

---@return boolean installed
local function isPhoneAppInstalled(id)
    if type(id) ~= "string" or id == "" then return false end
    return AppMarket.isInstalled(id)
end

local function getPhoneApps()
    local list = {}
    for _, id in ipairs(PhoneApps.BUILTIN) do
        list[#list + 1] = {
            id = id,
            source = "builtin",
            enabled = PhoneApps.isEnabled(id),
            removable = not PhoneApps.CORE[id],
            installed = AppMarket.isInstalled(id),
        }
    end
    for _, entry in ipairs(CustomApps.entries()) do
        list[#list + 1] = {
            id = entry.id,
            source = entry.source,
            label = entry.label,
            resourceName = entry.resourceName,
            enabled = entry.enabled,
            removable = entry.removable,
            installed = AppMarket.isInstalled(entry.id),
        }
    end
    return list
end

local CustomAppExports = {} __tlua_m.CustomAppExports = CustomAppExports;

CustomAppExports.addPhoneApp = addPhoneApp
CustomAppExports.removePhoneApp = removePhoneApp
CustomAppExports.sendPhoneAppMessage = sendPhoneAppMessage
CustomAppExports.setPhoneAppInstalled = setPhoneAppInstalled
CustomAppExports.isPhoneAppInstalled = isPhoneAppInstalled
CustomAppExports.getPhoneApps = getPhoneApps

Export("AddPhoneApp", function(app)
    return addPhoneApp(app, GetInvokingResource())
end)
Export("RemovePhoneApp", function(id)
    return removePhoneApp(id, GetInvokingResource())
end)
Export("SendPhoneAppMessage", sendPhoneAppMessage)
Export("SetPhoneAppInstalled", setPhoneAppInstalled)
Export("IsPhoneAppInstalled", isPhoneAppInstalled)
Export("GetPhoneApps", getPhoneApps)
-- built from customApps.tlua by cfx-lua-ls
