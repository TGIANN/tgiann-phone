local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/shop'] = __tlua_m; ---Phone store: clerk peds with a press-E prompt, the store panel lives in the phone NUI.
local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local FormatPhoneNumber = __tlua['tgiann-phone/shared/number'].FormatPhoneNumber;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local Shop = {
    isOpen = false,
    ---@type TgiPed?
    clerk = nil,
} __tlua_m.Shop = Shop;

---@param key string store record key
local function clerkName(key)
    return "tgiann_phone_shop_" .. key
end

---@param fromUi boolean the NUI already closed itself (ESC)
local function closeShop(fromUi)
    if not Shop.isOpen then return end
    Shop.isOpen = false
    SetNuiFocus(false, false)
    Editable.shopClosed()
    if not fromUi then UiUtility.sendNuiMessage("shopClose") end
    if Shop.clerk then
        Shop.clerk:stopTalk()
        Shop.clerk = nil
    end
end

---@param key string store record key
local function openShop(key)
    if Shop.isOpen then return end
    if Phone.isOpen or Phone.peeking then Phone:close() end

    local data = lib.callback.await("tgiann-phone:shopData", false)
    if not data or not data.ok then return end
    -- Item labels come from the inventory's item list
    for _, phone in ipairs(data.phones) do
        phone.label = tgiLib.itemName(phone.itemName)
    end

    Shop.isOpen = true
    local clerk = tgiLibExports:pedget(clerkName(key))
    if clerk then
        clerk:startTalk({ turn = true, playerLook = true })
        Shop.clerk = clerk
    end
    UiUtility.sendNuiMessage("shopOpen", data)
    SetNuiFocus(true, true)
    Editable.shopOpened()
end

local function notifyResult(result, successKey, ...)
    if result and result.ok then
        tgiLib.notif(t(successKey, ...), "success")
    else
        tgiLib.notif(t(result and result.error or "SHOP_FAILED"), "error")
    end
end

-- The HUD is hidden while the store is open: every core notification is mirrored into the store panel
RegisterNetEvent("tgiann-lib:notifData")
AddEventHandler("tgiann-lib:notifData", function(text, msgType, time)
    if not Shop.isOpen then return end
    UiUtility.sendNuiMessage("shopNotif", { text = text, type = msgType, time = time or 5000 })
end)

RegisterNuiCallback("shopClose", function(_, cb)
    closeShop(true)
    cb("ok")
end)

RegisterNuiCallback("shopBuy", function(data, cb)
    if not Shop.isOpen then return cb({ ok = false, error = "SHOP_FAILED" }) end
    local result = lib.callback.await("tgiann-phone:shopBuy", false, data)
    if result and result.bought and result.bought > 0 then
        tgiLib.notif(t("SHOP_BOUGHT", result.bought), "success")
    end
    -- A partial delivery (inventory filled up) still reports what went wrong
    if not result or not result.ok or result.error then
        tgiLib.notif(t(result and result.error or "SHOP_FAILED"), "error")
    end
    cb(result or { ok = false, error = "SHOP_FAILED" })
end)

RegisterNuiCallback("shopReplace", function(data, cb)
    if not Shop.isOpen then return cb({ ok = false, error = "SHOP_FAILED" }) end
    local result = lib.callback.await("tgiann-phone:shopReplace", false, data)
    notifyResult(result, "SHOP_REPLACED", FormatPhoneNumber(data.number))
    cb(result or { ok = false, error = "SHOP_FAILED" })
end)

-- What the stores put into the world on this client (clerk, prompt, blip), rebuilt on every panel edit of the store
-- settings or the store list (a few stores, so all of them).
---@type table<string, integer|false> store key -> its blip (false = none)
local built = {}

local function destroyStores()
    for key, blip in pairs(built) do
        tgiLibExports:RemoveDrawTextUi(clerkName(key))
        AdminPanel.Ped.Apply(clerkName(key), nil)
        if blip and DoesBlipExist(blip) then RemoveBlip(blip) end
    end
    built = {}
end

local function buildStores()
    destroyStores()
    if not config.shop.active then return end
    local cfg = config.shop
    for key, location in pairs(config.shopLocations) do
        local coords = location.ped and location.ped.coord
        if coords and coords.x then
            AdminPanel.Ped.Apply(clerkName(key), location.ped)
            -- the prompt sits at the clerk's chest, the coord is the ground under it
            tgiLibExports:AddDrawTextUi({
                name = clerkName(key),
                coords = vector3(coords.x, coords.y, coords.z + 1.0),
                button = "E",
                text = t("SHOP_OPEN"),
                maxDistance = cfg.interact.maxDistance,
                pressDistance = cfg.interact.pressDistance,
                onPressed = function()
                    openShop(key)
                end,
            })
            local blip = false
            if cfg.blip.active then
                blip = AddBlipForCoord(coords.x, coords.y, coords.z)
                SetBlipSprite(blip, cfg.blip.sprite)
                SetBlipDisplay(blip, 4)
                SetBlipScale(blip, cfg.blip.scale + 0.0)
                SetBlipColour(blip, cfg.blip.color)
                SetBlipAsShortRange(blip, true)
                local entry = "TGIPHONESHOP_" .. key
                AddTextEntry(entry, location.name and AdminPanel.Text(location.name) or t("SHOP_BLIP"))
                BeginTextCommandSetBlipName(entry)
                EndTextCommandSetBlipName(blip)
            end
            built[key] = blip
        end
    end
end

---The store settings the world uses: a price or phone list edit does not rebuild the clerks.
local function worldSettings()
    local cfg = config.shop
    return json.encode({ cfg.active, cfg.interact, cfg.blip })
end

local builtWith = ""
AdminPanel.OnReady(function()
    builtWith = worldSettings()
    buildStores()
end)
AdminPanel.OnChange("shop", nil, function()
    local now = worldSettings()
    if now == builtWith then return end
    builtWith = now
    buildStores()
end)
AdminPanel.OnChange("shopLocations", nil, buildStores)

AddEventHandler("onResourceStop", function(resource)
    if resource == cache.resource then destroyStores() end
end)
-- built from shop.tlua by cfx-lua-ls
