local Maps = __tlua['tgiann-phone/client/maps'].Maps;

---`id`: unique pin id (per resource).
---`resource`: resource that owns the pin (removed when it stops).
---Returns `ok`, `err`.
local function addMapPin(id, data, resource)
    return Maps.addPin(id, data, resource or cache.resource)
end

---`patch`: any MapPinInput fields to change.
---`resource`: only a pin added by this resource is changed.
---Returns `ok`, `err`.
local function updateMapPin(id, patch, resource)
    return Maps.updatePin(id, patch, resource or cache.resource)
end

---`resource`: only a pin added by this resource is removed.
---Returns `ok`, `err`.
local function removeMapPin(id, resource)
    return Maps.removePin(id, resource or cache.resource)
end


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
