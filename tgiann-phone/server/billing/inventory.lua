---Billing item picker: the player's inventory with labels, images and tgiann-food-jobs packet contents.
---Labels and images come from tgiann-lib (tgiLib.itemName, shared/items.lua), so every inventory works the same.

local BillingInventory = {}

---@param cache table<string, table<string, integer>>
---@param jobKey string
---@param name string
---@return integer?
local function menuPrice(cache, jobKey, name)
    if not cache[jobKey] then
        ---@type table<string, integer>
        local map = {}
        if IsResourceStarted("tgiann-food-jobs") then
            local list = exports["tgiann-food-jobs"]:GetMenuPrices(jobKey, false)
            if type(list) == "table" then
                for i = 1, #list do map[list[i].name] = math.floor(tonumber(list[i].price) or 0) end
            end
        end
        cache[jobKey] = map
    end
    return cache[jobKey][name]
end

---@param name string
---@param info table<string, any>
---@param prices table<string, table<string, integer>>
---@return { items: BillingInventoryPackageItem[] }
local function packageOf(name, info, prices)
    local jobKey = name:match("^packet(.+)$")
    local items = {}
    ---@type any[]
    local entries = info.items
    for _, entry in ipairs(entries) do
        if type(entry) == "table" and type(entry.name) == "string" then
            items[#items + 1] = {
                name = entry.name,
                label = type(entry.label) == "string" and entry.label or tgiLib.itemName(entry.name),
                count = math.floor(tonumber(entry.amount or entry.count) or 1),
                price = jobKey and menuPrice(prices, jobKey, entry.name) or nil,
                image = GetItemImage(entry.name),
            }
        end
    end
    return { items = items }
end

---Inventory rows for the item picker: stacks merged by name, packets one row per slot.
---@param xPlayer table
---@return BillingInventoryItem[]
function BillingInventory.list(xPlayer)
    local prices = {}
    ---@type BillingInventoryItem[], table<string, BillingInventoryItem>
    local list, byName = {}, {}
    ---@type table<any, any>
    local inventory = tgiLib.getPlayerItems(xPlayer) or {}
    for _, item in pairs(inventory) do
        local name = type(item) == "table" and item.name
        local count = name and math.floor(tonumber(item.amount or item.count) or 0) or 0
        if name and count > 0 and item.type ~= "weapon" then
            ---@type any
            local info = item.info or item.metadata or {}
            if type(info) == "table" and info.type == "menu" and type(info.items) == "table" then
                list[#list + 1] = {
                    name = name,
                    label = tgiLib.itemName(name),
                    count = count,
                    image = GetItemImage(name),
                    package = packageOf(name, info, prices),
                }
            elseif byName[name] then
                byName[name].count = byName[name].count + count
            else
                local entry = { name = name, label = tgiLib.itemName(name), count = count, image = GetItemImage(name) }
                byName[name] = entry
                list[#list + 1] = entry
            end
        end
    end
    return list
end

lib.callback.register("tgiann-phone:billingInventory", function(source)
    if not PhoneApps.isEnabled("billing") then return {} end
    local session = BillingService.readySession(source)
    if not session then return {} end
    return BillingInventory.list(session.xPlayer)
end)
