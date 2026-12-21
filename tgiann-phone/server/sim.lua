---SIM card system: numbers live on SIM items, phones only work with one inserted.

---@param source number
---@return PhoneSession?
local function getReadySession(source)
    if not config.simCard.active then return nil end
    return Sessions.getReady(source)
end

---SIM card items in the player's inventory. A card whose generation fell
---behind the registry (replaced at the store) is flagged so the list can say so.
---@param xPlayer table
---@return { slot: number, number?: string, generation?: number, disabled?: boolean }[]
local function getSimItems(xPlayer)
    local sims = {}
    ---@type table<any, any>
    local items = tgiLib.getPlayerItems(xPlayer) or {}
    for _, item in pairs(items) do
        if item and item.name == config.simCard.itemName and (item.amount or item.count or 0) > 0 and item.slot then
            ---@type table<string, any>
            local info = item.info or item.metadata or {}
            local number = info.number
            local generation = info.gen
            local disabled = false
            if number then
                disabled = not NumberUtility.isGenerationValid(NumberUtility.getInfo(number), generation)
            end
            sims[#sims + 1] = {
                slot = item.slot,
                number = number,
                generation = generation,
                disabled = disabled,
            }
        end
    end
    table.sort(sims,
        ---@param a { slot: number }
        ---@param b { slot: number }
        ---@return boolean
        function(a, b) return a.slot < b.slot end)
    return sims
end

lib.callback.register("tgiann-phone:simList", function(source)
    local session = getReadySession(source)
    if not session then return { ok = false } end
    return { ok = true, sims = getSimItems(session.xPlayer) }
end)

---Returns `result`.
---@param session PhoneSession
---@param slot number
---@return table
local function insertSim(session, slot)
    if session.simNumber or not session:checkItem() then return { ok = false, error = "UI_SIM_INSERT_FAILED" } end

    local simItem
    for _, item in ipairs(getSimItems(session.xPlayer)) do
        if item.slot == slot then
            simItem = item
            break
        end
    end
    if not simItem then return { ok = false, error = "UI_SIM_INSERT_FAILED" } end

    -- A blank SIM gets a fresh number the moment it is inserted, owned by whoever inserted it
    local number = simItem.number
    local generation = simItem.generation or 1
    local fresh = not number
    if fresh then
        number = NumberUtility.generate(session.citizenid, tgiLib.getCharacterName(session.xPlayer))
        if not number then return { ok = false, error = "UI_SIM_INSERT_FAILED" } end
        generation = 1
    end

    if not tgiLib.removeItem(session.xPlayer, config.simCard.itemName, 1, simItem.slot) then
        if fresh then NumberUtility.release(number) end
        return { ok = false, error = "UI_SIM_INSERT_FAILED" }
    end

    -- An outdated copy still goes in: the phone shows it as disabled until it is swapped
    if not session:setSim(number, generation) then
        if fresh then
            tgiLib.addItem(session.xPlayer, config.simCard.itemName, 1)
            NumberUtility.release(number)
        else
            tgiLib.addItem(session.xPlayer, config.simCard.itemName, 1, nil, { number = number, gen = generation })
        end
        return { ok = false, error = "UI_SIM_INSERT_FAILED" }
    end
    if not fresh then
        NumberUtility.setOwnerIfEmpty(number, session.citizenid, tgiLib.getCharacterName(session.xPlayer))
    end
    Editable.onSimInserted(session, number)
    return { ok = true, number = number, sim = session:getSimPayload() }
end

lib.callback.register("tgiann-phone:simInsert",
    ---@param data any
    function(source, data)
        local session = getReadySession(source)
        if not session or type(data) ~= "table" or type(data.slot) ~= "number" then return { ok = false, error = "UI_SIM_INSERT_FAILED" } end
        if not session:beginAction() then return { ok = false, error = "UI_SIM_INSERT_FAILED" } end
        local result = insertSim(session, data.slot)
        session:endAction()
        return result
    end)

---The removed SIM keeps its number and generation in the item metadata. The phone is emptied
---first so a failed write can never duplicate the card.
---Returns `result`.
---@param session PhoneSession
---@return table
local function removeSim(session)
    if not session:beginAction() then return { ok = false, error = "UI_SIM_REMOVE_FAILED" } end
    local number, generation = session.simNumber, session.simGen or 1
    local result = { ok = false, error = "UI_SIM_REMOVE_FAILED" }
    if number and session:setSim(nil) then
        if tgiLib.addItem(session.xPlayer, config.simCard.itemName, 1, nil, { number = number, gen = generation }) then
            Editable.onSimRemoved(session, number)
            result = { ok = true }
        else
            session:setSim(number, generation)
            result = { ok = false, error = "UI_SIM_INVENTORY_FULL" }
        end
    end
    session:endAction()
    return result
end

lib.callback.register("tgiann-phone:simRemove", function(source)
    local session = getReadySession(source)
    if not session or not session.simNumber then return { ok = false, error = "UI_SIM_REMOVE_FAILED" } end
    return removeSim(session)
end)

---Eject SIM: also works on a phone locked by another device (no password, the card is physical).
lib.callback.register("tgiann-phone:deviceEjectSim", function(source)
    if not config.simCard.active then return { ok = false, error = "UI_SIM_REMOVE_FAILED" } end
    local session = Sessions.get(source)
    if not session or (session.status ~= "ready" and session.status ~= "locked") or not session.simNumber then
        return { ok = false, error = "UI_SIM_REMOVE_FAILED" }
    end
    return removeSim(session)
end)

lib.addCommand("phonegivesim", {
    help = "Gives a blank SIM card item",
    restricted = "group.admin",
    params = {
        { name = "id", type = "playerId", help = "Target player (empty = yourself)", optional = true },
    },
}, function(source, args)
    if not config.simCard.active then return end
    local xPlayer = tgiLib.getPlayer(args.id or source)
    if not xPlayer then return end
    xPlayer:addItem(config.simCard.itemName, 1)
end)
