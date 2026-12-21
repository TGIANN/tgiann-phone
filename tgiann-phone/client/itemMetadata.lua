if config.usePhoneItem then
    -- Phone items in and out of the inventory (tgiann-lib item hooks): the server checks again whether this player
    -- still carries a phone, so a dropped phone stops ringing without asking the inventory on every ring
    ---@type table<string, boolean>
    local phoneItems = {}
    for _, name in ipairs(config.phoneItemNames) do phoneItems[name] = true end
    local pending = false
    ---@param itemName? string
    local function phoneItemChanged(itemName)
        if not phoneItems[itemName] or pending then return end
        pending = true
        SetTimeout(250, function()
            pending = false
            TriggerServerEvent("tgiann-phone:phoneItemChanged")
        end)
    end
    AddEventHandler("tgiLib:Client:OnItemAdded", phoneItemChanged)
    AddEventHandler("tgiLib:Client:OnItemRemoved", phoneItemChanged)

    local label = t("INVENTORY_PHONE_NUMBER")
    -- SIM mode keeps the number on the sim key, plain mode on number
    local phoneKey = config.simCard.active and "sim" or "number"

    if config["tgiann-inventory"] then
        if config.simCard.active then
            exports["tgiann-inventory"]:DisplayItemMetadata(config.simCard.itemName, "number", label)
        end
        for _, name in ipairs(config.phoneItemNames) do
            exports["tgiann-inventory"]:DisplayItemMetadata(name, phoneKey, label)
        end
    elseif config.ox_inventory then
        SetTimeout(1000, function()
            exports.ox_inventory:displayMetadata({ number = label, [phoneKey] = label })
        end)
    end
end
