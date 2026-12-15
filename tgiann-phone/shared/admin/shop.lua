-- Phone store (NPC shop): prices, phones sold, prompt distances and the blip in data/shop.json (config.shop), every
-- store a record of data/shopLocations.json (config.shopLocations: its name and clerk ped). Read where used, the
-- clerks and blips are rebuilt on every edit (client/shop.lua).
local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

local AdminLive = __tlua['tgiann-phone/shared/admin/live'].AdminLive;

local MONEY = { type = "number", min = 0, max = 10000000, integer = true }

PhoneAdmin.files.shop = {
    kind = "settings",
    path = "data/shop.json",
    sync = "all",
    defaults = {
        shop = {
            active = true,
            simPrice = 50,
            simReplacePrice = 250,
            phones = { { itemName = "phone", price = 250 } },
            interact = { maxDistance = 6.0, pressDistance = 2.0 },
            blip = { active = true, sprite = 459, color = 2, scale = 0.7 },
        },
    },
    sections = {
        shop = { type = "object", fields = {
            active = { type = "bool" },
            simPrice = MONEY,
            simReplacePrice = MONEY,
            phones = { type = "list", max = 20, unique = "itemName", of = { type = "object", fields = {
                -- only items the phone works with (config.phoneItemNames)
                itemName = { type = "enum", values = config.phoneItemNames, err = "UI_ADMIN_SHOP_ERR_PHONE" },
                price = MONEY,
            } } },
            interact = {
                type = "object",
                fields = {
                    maxDistance = { type = "number", min = 1, max = 30 },
                    pressDistance = { type = "number", min = 0.5, max = 10 },
                },
                lte = { { "pressDistance", "maxDistance", "UI_ADMIN_SHOP_ERR_PRESS" } },
            },
            blip = { type = "object", fields = {
                active = { type = "bool" },
                sprite = { type = "number", min = 0, max = 2000, integer = true },
                color = { type = "number", min = 0, max = 85, integer = true },
                scale = { type = "number", min = 0.1, max = 3 },
            } },
        } },
    },
}

AdminLive.live("shop")

PhoneAdmin.files.shopLocations = {
    path = "data/shopLocations.json",
    sync = "all",
    keyMax = 30,
    labelPath = "name",
    sections = {
        name = { type = "langText", max = 60 },
        ped = AdminPanel.Ped.Section(),
    },
}

---@type table<string, PhoneShopLocation>
config.shopLocations = {}
AdminPanel.OnApply("shopLocations", function(key, record)
    config.shopLocations[key] = record
end)

local SHOP_ON = { path = "shop.active", equals = true }

PhoneAdmin.tab(3, {
    id = "shop",
    file = "shop",
    icon = "store",
    label = "UI_ADMIN_MODULE_SHOP",
    desc = "UI_ADMIN_MODULE_SHOP_DESC",
    cards = {
        { icon = "store", title = "UI_ADMIN_SHOP_STORE", desc = "UI_ADMIN_SHOP_STORE_DESC", fields = {
            { widget = "switch", path = "shop.active", label = "UI_ADMIN_SHOP_ACTIVE", hint = "UI_ADMIN_SHOP_ACTIVE_HINT" },
            { widget = "number", path = "shop.simPrice", min = 0, max = 10000000, step = 10, unit = "$", showIf = SHOP_ON, label = "UI_ADMIN_SHOP_SIM_PRICE", hint = "UI_ADMIN_SHOP_SIM_PRICE_HINT" },
            { widget = "number", path = "shop.simReplacePrice", min = 0, max = 10000000, step = 10, unit = "$", showIf = SHOP_ON, label = "UI_ADMIN_SHOP_REPLACE_PRICE", hint = "UI_ADMIN_SHOP_REPLACE_PRICE_HINT" },
        } },
        { icon = "mobile-screen", title = "UI_ADMIN_SHOP_PHONES", desc = "UI_ADMIN_SHOP_PHONES_DESC", showIf = SHOP_ON, fields = {
            { widget = "list", path = "shop.phones", max = 20, addLabel = "UI_ADMIN_SHOP_PHONE_ADD", newRow = { price = 250 }, empty = "UI_ADMIN_SHOP_PHONES_EMPTY",
              rows = {
                  { widget = "item", path = "itemName", label = "UI_ADMIN_SHOP_PHONE_ITEM" },
                  { widget = "number", path = "price", min = 0, max = 10000000, step = 10, unit = "$", label = "UI_ADMIN_SHOP_PHONE_PRICE" },
              } },
        } },
        { icon = "hand-pointer", title = "UI_ADMIN_SHOP_PROMPT", desc = "UI_ADMIN_SHOP_PROMPT_DESC", showIf = SHOP_ON, fields = {
            { widget = "number", path = "shop.interact.maxDistance", min = 1, max = 30, step = 0.5, decimals = 1, unit = "m", label = "UI_ADMIN_SHOP_SHOW_DIST", hint = "UI_ADMIN_SHOP_SHOW_DIST_HINT" },
            { widget = "number", path = "shop.interact.pressDistance", min = 0.5, max = 10, step = 0.1, decimals = 1, unit = "m", label = "UI_ADMIN_SHOP_PRESS_DIST", hint = "UI_ADMIN_SHOP_PRESS_DIST_HINT" },
        } },
        { icon = "map-location", title = "UI_ADMIN_SHOP_BLIP", desc = "UI_ADMIN_SHOP_BLIP_DESC", showIf = SHOP_ON, fields = {
            { widget = "switch", path = "shop.blip.active", label = "UI_ADMIN_SHOP_BLIP_ACTIVE" },
            { widget = "blip", path = "shop.blip", showIf = { path = "shop.blip.active", equals = true } },
        } },
    },
})

PhoneAdmin.tab(4, {
    id = "shopLocations",
    file = "shopLocations",
    icon = "location-dot",
    label = "UI_ADMIN_MODULE_SHOP_PLACES",
    desc = "UI_ADMIN_MODULE_SHOP_PLACES_DESC",
    emptyText = "UI_ADMIN_SHOP_PLACE_PICK",
    deleteConfirm = "UI_ADMIN_SHOP_PLACE_DELETE_CONFIRM",
    deleteButton = "UI_ADMIN_SHOP_PLACE_DELETE",
    teleport = "ped.coord",
    list = { sub = { "{$key}" }, nearest = "ped.coord" },
    create = {
        title = "UI_ADMIN_SHOP_PLACE_NEW",
        desc = "UI_ADMIN_SHOP_PLACE_NEW_DESC",
        namePlaceholder = "UI_ADMIN_SHOP_PLACE_PH",
        value = { ped = { model = "a_m_y_business_02", idle = { type = "scenario", name = "WORLD_HUMAN_CLIPBOARD" } } },
        playerPos = "ped.coord",
    },
    cards = {
        { icon = "tag", title = "UI_ADMIN_SHOP_PLACE_NAME", desc = "UI_ADMIN_SHOP_PLACE_NAME_DESC", fields = {
            { widget = "langText", path = "name", max = 60, label = "UI_ADMIN_SHOP_PLACE_NAME_FIELD", hint = "UI_ADMIN_SHOP_PLACE_NAME_HINT" },
        } },
        AdminPanel.Ped.Card({ title = "UI_ADMIN_SHOP_CLERK", desc = "UI_ADMIN_SHOP_CLERK_DESC", path = "ped" }),
    },
})
-- built from shop.tlua by cfx-lua-ls
