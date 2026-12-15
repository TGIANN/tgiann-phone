local Maps = __tlua['tgiann-phone/client/maps'].Maps;

---@param id string|number unique pin id (per resource)
---@param resource? string resource that owns the pin (removed when it stops)
---@return boolean ok, string? err
local function addMapPin(id, data, resource)
    return Maps.addPin(id, data, resource or cache.resource)
end

---@param patch table any MapPinInput fields to change
---@param resource? string only a pin added by this resource is changed
---@return boolean ok, string? err
local function updateMapPin(id, patch, resource)
    return Maps.updatePin(id, patch, resource or cache.resource)
end

---@param resource? string only a pin added by this resource is removed
---@return boolean ok, string? err
local function removeMapPin(id, resource)
    return Maps.removePin(id, resource or cache.resource)
end

PhoneExports.addMapPin = addMapPin
PhoneExports.updateMapPin = updateMapPin
PhoneExports.removeMapPin = removeMapPin

Export("AddMapPin", function(id, data)
    return addMapPin(id, data, GetInvokingResource())
end)
Export("UpdateMapPin", function(id, patch)
    return updateMapPin(id, patch, GetInvokingResource())
end)
Export("RemoveMapPin", function(id)
    return removeMapPin(id, GetInvokingResource())
end)
-- built from maps.tlua by cfx-lua-ls
