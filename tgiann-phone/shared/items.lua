---Item definitions of the active inventory, read once through tgiann-lib (client and server).
---@type table<string, table>?
local defs

---@return table<string, table>
local function getItemDefs()
    if not defs then defs = tgiLib.Items() or {} end
    return defs
end

---@param name string
---@return table?
function GetItemDef(name)
    local list = getItemDefs()
    return list[name] or list[name:lower()]
end

---Image file name from the item definition, else <name> with the picture extension of tgiann-lib config.itemImages;
---the UI prefixes the picture folder.
---@param name string
---@return string
function GetItemImage(name)
    local def = GetItemDef(name)
    local image = def and def.image
    if type(image) == "string" and image ~= "" then return image end
    local _, extension = tgiLib.GetItemImageLocation()
    return name .. extension
end
