---Useable items whose names come from the admin panel. A useable item can not be unregistered, so every name is
---registered once and calls the handler that owns it now (nothing when no feature uses that name any more).

---@type table<string, { item: string|false, handler: fun(source: number, itemData: any) }>
local owners = {}
---@type table<string, boolean>
local registered = {}

---Item names a feature may not take: the phone and SIM items, and names another feature uses now. A name once
---registered keeps calling this file until a restart, so a taken name would silence its first owner.
---`wanted`: feature id -> item name of the record being saved (false = off).
---Returns `ok`.
---@param wanted table<string, string|false>
---@return boolean
function UseableItemsFree(wanted)
    local reserved = { [config.simCard.itemName] = true }
    for _, name in ipairs(config.phoneItemNames) do reserved[name] = true end
    ---@type table<string, boolean>
    local seen = {}
    for id, item in pairs(wanted) do
        if item then
            if reserved[item] or seen[item] then return false end
            seen[item] = true
            for otherId, owner in pairs(owners) do
                if otherId ~= id and wanted[otherId] == nil and owner.item == item then return false end
            end
        end
    end
    return true
end

---`id`: the feature ("billingPaper", "billingPos").
---`item`: the item name, false = the feature is off.
---@param id string
---@param item string|false
---@param handler fun(source: number, itemData: any)
function SetUseableItem(id, item, handler)
    owners[id] = { item = item, handler = handler }
    if not item or registered[item] then return end
    registered[item] = true
    tgiLib.CreateUseableItem(item,
        ---@param source integer
        ---@param itemData table
        function(source, itemData)
            for _, owner in pairs(owners) do
                if owner.item == item then return owner.handler(source, itemData) end
            end
        end)
end
