---@tlua nostrict
---Item definitions of the active inventory, read once through tgiann-lib (client and server).
local defs

function GetItemDefs()
    if not defs then defs = tgiLib.Items() or {} end
    return defs
end

function GetItemDef(name)
    local list = GetItemDefs()
    return list[name] or list[name:lower()]
end

---Image file name from the item definition, else <name> with the picture extension of tgiann-lib config.itemImages;
---the UI prefixes the picture folder.
function GetItemImage(name)
    local def = GetItemDef(name)
    local image = def and def.image
    if type(image) == "string" and image ~= "" then return image end
    local _, extension = tgiLib.GetItemImageLocation()
    return name .. extension
end
-- built from items.tlua by cfx-lua-ls
