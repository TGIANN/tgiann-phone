local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/shared/items'] = __tlua_m; ---Item definitions of the active inventory, read once through tgiann-lib (client and server).
local defs

local function getItemDefs()
    if not defs then defs = tgiLib.Items() or {} end
    return defs
end

local function GetItemDef(name)
    local list = getItemDefs()
    return list[name] or list[name:lower()]
end __tlua_m.GetItemDef = GetItemDef;

---Image file name from the item definition, else <name> with the picture extension of tgiann-lib config.itemImages;
---the UI prefixes the picture folder.
local function GetItemImage(name)
    local def = GetItemDef(name)
    local image = def and def.image
    if type(image) == "string" and image ~= "" then return image end
    local _, extension = tgiLib.GetItemImageLocation()
    return name .. extension
end __tlua_m.GetItemImage = GetItemImage;
-- built from items.tlua by cfx-lua-ls
