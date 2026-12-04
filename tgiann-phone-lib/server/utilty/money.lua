MoneyUtility = {}

local BANK = "tgiann-bank"

---Takes the whole amount from the citizen's bank (tgiann-bank main account when it runs, else the framework bank) or nothing.
---@param citizenid string
---@param amount number
---@param reason string bank history text
---@param note? string bank history note
---@param channel? string bank history channel
---@return boolean
function MoneyUtility.chargeBank(citizenid, amount, reason, note, channel)
    if amount <= 0 then return true end
    if GetResourceState(BANK) == "started" then
        local iban = exports[BANK]:GetMainIban(citizenid)
        if iban then
            -- The main account is the framework bank money: tgiann-bank refuses a short balance itself
            local left = exports[BANK]:RemoveMoney(iban, amount, reason, note, channel)
            return left ~= false and left ~= nil
        end
    end
    local xPlayer = tgiCore.getPlayerById(citizenid)
    if not xPlayer then return false end
    if (tonumber(tgiCore.getMoney(xPlayer, "bank")) or 0) < amount then return false end
    return tgiCore.removeMoney(xPlayer, "bank", amount) and true or false
end

---Pays into the citizen's bank (tgiann-bank main account when it runs, else the framework bank of an online player).
---@param citizenid string
---@param amount number
---@param reason string bank history text
---@param note? string bank history note
---@param channel? string bank history channel
---@return boolean
function MoneyUtility.payBank(citizenid, amount, reason, note, channel)
    if amount <= 0 then return true end
    if GetResourceState(BANK) == "started" then
        local iban = exports[BANK]:GetMainIban(citizenid)
        if iban then
            local balance = exports[BANK]:AddMoney(iban, amount, reason, note, channel)
            return balance ~= false and balance ~= nil
        end
    end
    local xPlayer = tgiCore.getPlayerById(citizenid)
    if not xPlayer then return false end
    tgiCore.addMoney(xPlayer, "bank", amount)
    return true
end

---Takes the whole amount from an online citizen's cash or framework money account, or nothing.
---@param citizenid string
---@param account string "cash" or the framework account name
---@param amount number
---@return boolean
function MoneyUtility.chargeAccount(citizenid, account, amount)
    if amount <= 0 then return true end
    if account == "" then return false end
    local xPlayer = tgiCore.getPlayerById(citizenid)
    if not xPlayer then return false end
    if (tonumber(tgiCore.getMoney(xPlayer, account)) or 0) < amount then return false end
    return tgiCore.removeMoney(xPlayer, account, amount) and true or false
end
