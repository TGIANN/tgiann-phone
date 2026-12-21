---`resource`: resource that owns the app (removed when it stops).
---Returns `ok`, `err`.
---@param app PhoneCustomAppInput
---@param resource? string
---@return boolean, string?
local function addPhoneApp(app, resource)
    return CustomApps.add(app, resource or cache.resource, "custom")
end

---`resource`: only an app added by this resource is removed.
---Returns `ok`, `err`.
---@param id string
---@param resource? string
---@return boolean, string?
local function removePhoneApp(id, resource)
    return CustomApps.remove(id, resource or cache.resource)
end

---`id`: app id, "any" sends to every custom app.
---`data`: delivered to the app unchanged (window "message" event).
---Returns `ok`, `err`.
---@param id string
---@param data any
---@return boolean, string?
local function sendPhoneAppMessage(id, data)
    return CustomApps.sendMessage(id, data)
end

---Returns `ok`, `errKey`.
---@param id string
---@param installed boolean
---@return boolean, string?
local function setPhoneAppInstalled(id, installed)
    if type(id) ~= "string" or id == "" then return false, "missing identifier" end
    if not CustomApps.get(id) and not CustomApps.isBuiltin(id) then return false, "app not found" end
    return AppMarket.setInstalled(id, installed == true)
end

---Returns `installed`.
---@param id string
---@return boolean
local function isPhoneAppInstalled(id)
    if type(id) ~= "string" or id == "" then return false end
    return AppMarket.isInstalled(id)
end

---@return PhoneAppListItem[]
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

CustomAppExports = {}

CustomAppExports.addPhoneApp = addPhoneApp
CustomAppExports.removePhoneApp = removePhoneApp
CustomAppExports.sendPhoneAppMessage = sendPhoneAppMessage
CustomAppExports.setPhoneAppInstalled = setPhoneAppInstalled
CustomAppExports.isPhoneAppInstalled = isPhoneAppInstalled
CustomAppExports.getPhoneApps = getPhoneApps

Export("AddPhoneApp",
    ---@param app any
    ---@return boolean, string?
    function(app)
        return addPhoneApp(app, GetInvokingResource())
    end)
Export("RemovePhoneApp",
    ---@param id any
    ---@return boolean, string?
    function(id)
        return removePhoneApp(id, GetInvokingResource())
    end)
Export("SendPhoneAppMessage", sendPhoneAppMessage)
Export("SetPhoneAppInstalled", setPhoneAppInstalled)
Export("IsPhoneAppInstalled", isPhoneAppInstalled)
Export("GetPhoneApps", getPhoneApps)
