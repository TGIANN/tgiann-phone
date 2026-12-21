---Where a player's phone identity (account id + number + device counter) lives.
---Item metadata mode (usePhoneItem + usePhoneAsMetadata): on the used phone item's
---metadata (phones are physical, tradable).
---Citizen mode (everything else): per character in tgiann_phone_citizen_devices —
---with usePhoneItem the item is then only an open requirement, not the data carrier.

---@class (exact) DeviceStore : OxClass
---@field get fun(self: DeviceStore, session: PhoneSession):PhoneDeviceData?
---@field set fun(self: DeviceStore, session: PhoneSession, deviceData: PhoneDeviceData):boolean
---@field updateSim fun(self: DeviceStore, session: PhoneSession, simNumber: string|nil, simGen: number|nil):boolean
---@field unlink fun(self: DeviceStore, session: PhoneSession):boolean
local DeviceStore = Class("DeviceStore") --@as DeviceStore

function DeviceStore:constructor() end

-- Each store below implements these four; the base only fails loudly when one is missing.

---@return PhoneDeviceData?
function DeviceStore:get()
    error("DeviceStore:get must be implemented")
end

---Returns `written`.
---@return boolean
function DeviceStore:set()
    error("DeviceStore:set must be implemented")
end

---Writes the SIM card inserted in this phone (nil = SIM removed).
---Returns `written`.
---@return boolean
function DeviceStore:updateSim()
    error("DeviceStore:updateSim must be implemented")
end

---Removes the account link from this phone; the SIM and the phone uid stay.
---Returns `written`.
---@return boolean
function DeviceStore:unlink()
    error("DeviceStore:unlink must be implemented")
end

---@class (exact) ItemDeviceStore : DeviceStore
local ItemDeviceStore = Class("ItemDeviceStore", DeviceStore) --@as ItemDeviceStore

local DEVICE_KEYS = { "id", "number", "device", "sim", "simGen", "uid" }
local SIM_KEYS = { "sim", "simGen" }
local ACCOUNT_KEYS = { "id", "number", "device" }

---Merges the given keys onto the item's current metadata (other keys like durability stay).
---@param session PhoneSession
---@param values table
---@param keys string[]
---@return boolean
local function writeItemKeys(session, values, keys)
    if not session:checkItem() then
        DebugLog("ItemDeviceStore write skipped, the phone item is gone, source:", session.source)
        return false
    end
    ---@type table<string, any>
    local metadata = {}
    ---@type table<string, any>
    local info = session.itemInfo or {}
    for key, value in pairs(info) do
        metadata[key] = value
    end
    for _, key in ipairs(keys) do
        metadata[key] = values[key]
    end
    session.itemInfo = metadata
    tgiLib.SetMetadata(session.xPlayer, session.itemName, session.itemSlot, metadata)
    return true
end

---@param session PhoneSession
---@return PhoneDeviceData?
function ItemDeviceStore:get(session)
    local info = session.itemInfo
    if not info or (not info.id and not info.sim and not info.uid) then return nil end
    return {
        id = info.id,
        number = info.number,
        device = info.id and (info.device or 1) or nil,
        sim = info.sim,
        simGen = info.simGen,
        uid = info.uid,
    }
end

---@param session PhoneSession
---@param deviceData PhoneDeviceData
---@return boolean
function ItemDeviceStore:set(session, deviceData)
    return writeItemKeys(session, deviceData, DEVICE_KEYS)
end

---@param session PhoneSession
---@param simNumber string|nil
---@param simGen number|nil
---@return boolean
function ItemDeviceStore:updateSim(session, simNumber, simGen)
    return writeItemKeys(session, { sim = simNumber, simGen = simNumber and simGen or nil }, SIM_KEYS)
end

---@param session PhoneSession
---@return boolean
function ItemDeviceStore:unlink(session)
    return writeItemKeys(session, {}, ACCOUNT_KEYS)
end

---@class (exact) CitizenDeviceStore : DeviceStore
local CitizenDeviceStore = Class("CitizenDeviceStore", DeviceStore) --@as CitizenDeviceStore

---account_id 0 = the phone was erased, only the SIM columns still matter.
---@param session PhoneSession
---@return PhoneDeviceData?
function CitizenDeviceStore:get(session)
    local row = MySQL.single.await(
        "SELECT account_id, device, sim_number, sim_generation FROM tgiann_phone_citizen_devices WHERE citizenid = ?",
        { session.citizenid }
    )
    if not row then return nil end
    local account = row.account_id and row.account_id ~= 0 and Accounts.getById(row.account_id) or nil
    if not account and not row.sim_number then return nil end
    return {
        id = account and account.id or nil,
        number = account and account.phoneNumber or nil,
        device = account and row.device or nil,
        sim = row.sim_number,
        simGen = row.sim_generation,
    }
end

---@param session PhoneSession
---@param deviceData PhoneDeviceData
---@return boolean
function CitizenDeviceStore:set(session, deviceData)
    MySQL.query.await(
        "INSERT INTO tgiann_phone_citizen_devices (citizenid, account_id, device) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE account_id = VALUES(account_id), device = VALUES(device)",
        { session.citizenid, deviceData.id, deviceData.device }
    )
    return true
end

---@param session PhoneSession
---@param simNumber string|nil
---@param simGen number|nil
---@return boolean
function CitizenDeviceStore:updateSim(session, simNumber, simGen)
    if simNumber then
        MySQL.update.await(
            "UPDATE tgiann_phone_citizen_devices SET sim_number = ?, sim_generation = ? WHERE citizenid = ?",
            { simNumber, simGen or 1, session.citizenid }
        )
    else
        MySQL.update.await(
            "UPDATE tgiann_phone_citizen_devices SET sim_number = NULL, sim_generation = NULL WHERE citizenid = ?",
            { session.citizenid }
        )
    end
    return true
end

---@param session PhoneSession
---@return boolean
function CitizenDeviceStore:unlink(session)
    MySQL.update.await(
        "UPDATE tgiann_phone_citizen_devices SET account_id = 0, device = 0 WHERE citizenid = ?",
        { session.citizenid }
    )
    return true
end

---The store the config picks, set by the thread below once the config is read.
---@type DeviceStore
ActiveDeviceStore = nil

CreateThread(function()
    if config.usePhoneAsMetadata and not config.usePhoneItem then
        print("^3[tgiann-phone] config.usePhoneAsMetadata = true has no effect while config.usePhoneItem = false - phone data stays on the character. Set config.usePhoneItem = true to store phone data on the item.^7")
    end
    local itemMetadataMode = config.usePhoneItem and config.usePhoneAsMetadata
    if itemMetadataMode and config.framework == "esx" and config.defaultInventory then
        print("^1[tgiann-phone] config.usePhoneAsMetadata = true needs an inventory with slots and item metadata, the default ESX inventory has neither. Phones will not open. Set config.usePhoneAsMetadata = false or use a metadata inventory.^7")
    end
    ActiveDeviceStore = itemMetadataMode and ItemDeviceStore:new() or CitizenDeviceStore:new()
end)
