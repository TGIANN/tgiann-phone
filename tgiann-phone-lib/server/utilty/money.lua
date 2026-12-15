local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone-lib/server/utilty/money'] = __tlua_m; ---@class MoneyUtility
local MoneyUtility = {} __tlua_m.MoneyUtility = MoneyUtility;

local BANK = "tgiann-bank"

---Takes the whole amount from the citizen's bank (tgiann-bank main account when it runs, else the framework bank) or nothing.
---@param reason string bank history text
---@param note? string bank history note
---@param channel? string bank history channel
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
---@param reason string bank history text
---@param note? string bank history note
---@param channel? string bank history channel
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
---@param account string "cash" or the framework account name
function MoneyUtility.chargeAccount(citizenid, account, amount)
    if amount <= 0 then return true end
    if account == "" then return false end
    local xPlayer = tgiLib.getPlayerById(citizenid)
    if not xPlayer then return false end
    if (tonumber(tgiLib.getMoney(xPlayer, account)) or 0) < amount then return false end
    return tgiLib.removeMoney(xPlayer, account, amount) and true or false
end
-- built from money.tlua by cfx-lua-ls
