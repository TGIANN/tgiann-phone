---`id`: unique pin id (per resource).
---`resource`: resource that owns the pin (removed when it stops).
---Returns `ok`, `err`.
---@param id string|number
---@param data MapPinInput
---@param resource? string
---@return boolean, string?
local function addMapPin(id, data, resource)
    return Maps.addPin(id, data, resource or cache.resource)
end

---`patch`: any MapPinInput fields to change.
---`resource`: only a pin added by this resource is changed.
---Returns `ok`, `err`.
---@param id string|number
---@param patch table
---@param resource? string
---@return boolean, string?
local function updateMapPin(id, patch, resource)
    return Maps.updatePin(id, patch, resource or cache.resource)
end

---`resource`: only a pin added by this resource is removed.
---Returns `ok`, `err`.
---@param id string|number
---@param resource? string
---@return boolean, string?
local function removeMapPin(id, resource)
    return Maps.removePin(id, resource or cache.resource)
end

Export("AddMapPin",
    ---@param id any
    ---@param data any
    ---@return boolean, string?
    function(id, data)
        return addMapPin(id, data, GetInvokingResource())
    end)
Export("UpdateMapPin",
    ---@param id any
    ---@param patch any
    ---@return boolean, string?
    function(id, patch)
        return updateMapPin(id, patch, GetInvokingResource())
    end)
Export("RemoveMapPin",
    ---@param id any
    ---@return boolean, string?
    function(id)
        return removeMapPin(id, GetInvokingResource())
    end)
