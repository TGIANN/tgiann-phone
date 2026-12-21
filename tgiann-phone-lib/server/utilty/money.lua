---@class (exact) MoneyUtility
---@field chargeBank fun(citizenid: string, amount: number, reason: string, note?: string, channel?: string):boolean
---@field payBank fun(citizenid: string, amount: number, reason: string, note?: string, channel?: string):boolean
---@field chargeAccount fun(citizenid: string, account: string, amount: number):boolean
MoneyUtility = {} --@as MoneyUtility

local BANK = "tgiann-bank"

---Takes the whole amount from the citizen's bank (tgiann-bank main account when it runs, else the framework bank) or nothing.
---`reason`: bank history text.
---`note`: bank history note.
---`channel`: bank history channel.
---@param citizenid string
---@param amount number
---@param reason string
---@param note? string
---@param channel? string
---@return boolean
function MoneyUtility.chargeBank(citizenid, amount, reason, note, channel)
    if amount <= 0 then return true end
    if IsResourceStarted(BANK) then
        local iban = exports[BANK]:GetMainIban(citizenid)
        if iban then
            -- The main account is the framework bank money: tgiann-bank refuses a short balance itself
            local left = exports[BANK]:RemoveMoney(iban, amount, reason, note, channel)
            return left ~= false and left ~= nil
        end
    end
    local xPlayer = tgiLib.getPlayerById(citizenid)
    if not xPlayer then return false end
    if (tonumber(tgiLib.getMoney(xPlayer, "bank")) or 0) < amount then return false end
    return tgiLib.removeMoney(xPlayer, "bank", amount) and true or false
end

---Pays into the citizen's bank (tgiann-bank main account when it runs, else the framework bank of an online player).
---`reason`: bank history text.
---`note`: bank history note.
---`channel`: bank history channel.
---@param citizenid string
---@param amount number
---@param reason string
---@param note? string
---@param channel? string
---@return boolean
function MoneyUtility.payBank(citizenid, amount, reason, note, channel)
    if amount <= 0 then return true end
    if IsResourceStarted(BANK) then
        local iban = exports[BANK]:GetMainIban(citizenid)
        if iban then
            local balance = exports[BANK]:AddMoney(iban, amount, reason, note, channel)
            return balance ~= false and balance ~= nil
        end
    end
    local xPlayer = tgiLib.getPlayerById(citizenid)
    if not xPlayer then return false end
    tgiLib.addMoney(xPlayer, "bank", amount)
    return true
end

---Takes the whole amount from an online citizen's cash or framework money account, or nothing.
---`account`: "cash" or the framework account name.
---@param citizenid string
---@param account string
---@param amount number
---@return boolean
function MoneyUtility.chargeAccount(citizenid, account, amount)
    if amount <= 0 then return true end
    if account == "" then return false end
    local xPlayer = tgiLib.getPlayerById(citizenid)
    if not xPlayer then return false end
    if (tonumber(tgiLib.getMoney(xPlayer, account)) or 0) < amount then return false end
    return tgiLib.removeMoney(xPlayer, account, amount) and true or false
end
