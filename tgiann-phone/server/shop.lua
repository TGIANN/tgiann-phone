---Phone store: buys new SIMs (fresh number), replaces lost SIMs (same number,
---older copies stop working) and sells phone items. Works without an open phone.

local STORE_RANGE = 6.0

---Returns `xPlayer`, `citizenid`.
---@param source number
---@return table?, string?
local function getPlayer(source)
    if not config.shop.active then return nil end
    local xPlayer = tgiLib.getPlayer(source)
    if not xPlayer then return nil end
    return xPlayer, tostring(xPlayer:getCid())
end

---@param source number
---@return boolean
local function isAtStore(source)
    local ped = GetPlayerPed(source)
    if not ped or ped == 0 then return false end
    local coords = GetEntityCoords(ped)
    -- the player's root is a metre above the ground the clerk coord holds, plus some lag room
    local range = math.max(STORE_RANGE, config.shop.interact.pressDistance + 2.0)
    for _, location in pairs(config.shopLocations) do
        local c = location.ped and location.ped.coord
        if c and c.x and #(coords - vector3(c.x, c.y, c.z)) <= range then return true end
    end
    return false
end

---@param itemName string
---@return PhoneShopPhone?
local function findPhone(itemName)
    for _, phone in ipairs(config.shop.phones) do
        if phone.itemName == itemName then return phone end
    end
    return nil
end

---@param number string
---@param generation number
---@return boolean
local function numberInUse(number, generation)
    for _, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session.simNumber == number and (session.simGen or 1) == generation and not session.simDisabled then
            return true
        end
    end
    return false
end

---@param citizenid string
---@return PhoneShopSim[]
local function listSims(citizenid)
    local sims = {}
    for _, info in ipairs(NumberUtility.listOwned(citizenid)) do
        sims[#sims + 1] = {
            number = info.number,
            generation = info.generation,
            inUse = numberInUse(info.number, info.generation),
            holderName = info.holderName,
            lastUsedAt = info.lastUsedAt,
        }
    end
    return sims
end

---@param xPlayer table
---@param citizenid string
---@return PhoneShopData
local function buildShopData(xPlayer, citizenid)
    return {
        ok = true,
        money = { cash = tgiLib.getMoney(xPlayer, "cash"), bank = tgiLib.getMoney(xPlayer, "bank") },
        simEnabled = config.simCard.active,
        simPrice = config.shop.simPrice,
        simReplacePrice = config.shop.simReplacePrice,
        phones = config.shop.phones,
        sims = listSims(citizenid),
    }
end

lib.callback.register("tgiann-phone:shopData",
    ---@return PhoneShopData|PhoneOkResult
    function(source)
        local xPlayer, citizenid = getPlayer(source)
        if not xPlayer or not isAtStore(source) then return { ok = false } end
        return buildShopData(xPlayer, citizenid --[[@as string]])
    end)

local MONEY_TYPES = { cash = true, bank = true }

---@param value any
---@return ("cash"|"bank")?
local function moneyTypeOf(value)
    return MONEY_TYPES[value] and value or nil
end

---Takes the money after the item landed: a full inventory never costs anything.
---Returns `errorLangKey`.
---@param xPlayer table
---@param moneyType "cash"|"bank"
---@param price number
---@param itemName string
---@param metadata table?
---@return string?
local function sellItem(xPlayer, moneyType, price, itemName, metadata)
    if tgiLib.getMoney(xPlayer, moneyType) < price then return "SHOP_NO_MONEY" end
    if not tgiLib.addItem(xPlayer, itemName, 1, nil, metadata) then return "SHOP_INVENTORY_FULL" end
    if not tgiLib.removeMoney(xPlayer, moneyType, price) then
        tgiLib.removeItem(xPlayer, itemName, 1)
        return "SHOP_NO_MONEY"
    end
    return nil
end

local MAX_LINE_COUNT = 50

---Validates the cart coming from the NUI: known products, sane counts, a total.
---Returns `lines`, `total`.
---@param items any
---@return { kind: "sim"|"phone", count: number, price: number, phone?: PhoneShopPhone }[]?, number
local function readCart(items)
    if type(items) ~= "table" then return nil, 0 end
    local lines, total = {}, 0
    ---@type any[]
    local list = items
    for i = 1, math.min(#list, 20) do
        local line = list[i]
        local count = type(line) == "table" and math.floor(tonumber(line.count) or 0) or 0
        if count < 1 or count > MAX_LINE_COUNT then return nil, 0 end
        if line.kind == "sim" then
            if not config.simCard.active then return nil, 0 end
            lines[#lines + 1] = { kind = "sim", count = count, price = config.shop.simPrice }
            total += config.shop.simPrice * count
        elseif line.kind == "phone" then
            local phone = type(line.itemName) == "string" and findPhone(line.itemName) or nil
            if not phone then return nil, 0 end
            lines[#lines + 1] = { kind = "phone", count = count, price = phone.price, phone = phone }
            total += phone.price * count
        else
            return nil, 0
        end
    end
    if #lines == 0 then return nil, 0 end
    return lines, total
end

---Cart checkout: every unit is sold one by one so a full inventory stops the
---purchase where it stands and only the delivered units get charged.
lib.callback.register("tgiann-phone:shopBuy",
    ---@param data any
    ---@return PhoneShopResult
    function(source, data)
        local xPlayer, citizenid = getPlayer(source)
        if not xPlayer or not isAtStore(source) or type(data) ~= "table" then return { ok = false, error = "SHOP_FAILED" } end
        local moneyType = moneyTypeOf(data.moneyType)
        if not moneyType then return { ok = false, error = "SHOP_FAILED" } end
        local lines, total = readCart(data.items)
        if not lines then return { ok = false, error = "SHOP_FAILED" } end
        if tgiLib.getMoney(xPlayer, moneyType) < total then return { ok = false, error = "SHOP_NO_MONEY" } end

        local bought, numbers = 0, {}
        local characterName = tgiLib.getCharacterName(xPlayer)
        for _, line in ipairs(lines) do
            for _ = 1, line.count do
                local err
                if line.kind == "sim" then
                    local number = NumberUtility.generate(citizenid, characterName)
                    if not number then
                        err = "SHOP_FAILED"
                    else
                        err = sellItem(xPlayer, moneyType, line.price, config.simCard.itemName, { number = number, gen = 1 })
                        if not err then
                            numbers[#numbers + 1] = number
                            Editable.onSimPurchased(xPlayer, number, line.price, moneyType)
                        end
                    end
                else
                    err = sellItem(xPlayer, moneyType, line.price, line.phone.itemName)
                    if not err then Editable.onPhonePurchased(xPlayer, line.phone.itemName, line.price, moneyType) end
                end
                if err then
                    return { ok = bought > 0, error = err, bought = bought, numbers = numbers, data = buildShopData(xPlayer, citizenid --[[@as string]]) }
                end
                bought += 1
            end
        end
        return { ok = true, bought = bought, numbers = numbers, data = buildShopData(xPlayer, citizenid --[[@as string]]) }
    end)

lib.callback.register("tgiann-phone:shopReplace",
    ---@param data any
    ---@return PhoneShopResult
    function(source, data)
        local xPlayer, citizenid = getPlayer(source)
        if not xPlayer or not isAtStore(source) or not config.simCard.active then return { ok = false, error = "SHOP_FAILED" } end
        if type(data) ~= "table" or type(data.number) ~= "string" then return { ok = false, error = "SHOP_FAILED" } end
        local moneyType = moneyTypeOf(data.moneyType)
        if not moneyType then return { ok = false, error = "SHOP_FAILED" } end

        local info = NumberUtility.getInfo(data.number)
        if info.ownerCitizenid ~= citizenid then return { ok = false, error = "SHOP_NOT_OWNER" } end

        local newGeneration = info.generation + 1
        local err = sellItem(xPlayer, moneyType, config.shop.simReplacePrice, config.simCard.itemName, { number = data.number, gen = newGeneration })
        if err then return { ok = false, error = err } end

        NumberUtility.bumpGeneration(data.number)
        Sessions.disableSimCopies(data.number, newGeneration)
        Editable.onSimReplaced(xPlayer, data.number, newGeneration, config.shop.simReplacePrice, moneyType)
        return { ok = true, data = buildShopData(xPlayer, citizenid --[[@as string]]) }
    end)
