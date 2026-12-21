---A player's live phone session: which account/device their open phone runs on.

---@class (exact) PhoneSession : OxClass
---@field source number
---@field xPlayer table
---@field citizenid string
---@field itemName? string inventory name of the used phone item (item mode)
---@field itemSlot? number slot of the used phone item (item mode)
---@field itemInfo? table metadata of the used phone item (item mode)
---@field carryCache? { carried: boolean, expires: number } last carriesPhone answer (cleared by inventory changes)
---@field account? PhoneAccount
---@field simNumber? string number of the SIM inserted in this phone (SIM mode)
---@field simGen? number generation written on the inserted SIM card
---@field simDisabled boolean the inserted SIM is an outdated copy (replaced at the store) — no number until swapped
---@field phoneUid? string stable physical-phone id (item metadata mode)
---@field status PhoneSessionStatus
---@field activeChat? { app: string, conversationId: number } conversation the open phone is looking at (no notification for it)
---@field busyUntil number game timer until which an account/SIM action is still running
---@field constructor fun(self: PhoneSession, source: number, xPlayer: table)
---@field beginAction fun(self: PhoneSession):boolean
---@field endAction fun(self: PhoneSession)
---@field getDisplayName fun(self: PhoneSession):string
---@field syncSimValidity fun(self: PhoneSession)
---@field setItem fun(self: PhoneSession, itemName: string?, slot: number?, info: table?)
---@field isSameItem fun(self: PhoneSession, itemName: string, slot: number?, info: table?):boolean
---@field checkItem fun(self: PhoneSession):boolean
---@field carriesPhone fun(self: PhoneSession):boolean
---@field ensureItem fun(self: PhoneSession):boolean, string?
---@field resolve fun(self: PhoneSession):PhoneSessionStatus
---@field attachAccount fun(self: PhoneSession, account: PhoneAccount):boolean
---@field eraseAccount fun(self: PhoneSession):boolean
---@field getNumber fun(self: PhoneSession):string?
---@field getContactOwner fun(self: PhoneSession, store: PhoneContactStore):string?, string?
---@field getDefaultContactStore fun(self: PhoneSession):PhoneContactStore?
---@field getContactOwners fun(self: PhoneSession):{ store: PhoneContactStore, ownerType: string, ownerKey: string }[]
---@field setSim fun(self: PhoneSession, simNumber: string|nil, simGen: number|nil):boolean
---@field getDeviceId fun(self: PhoneSession):string?
---@field hasSim fun(self: PhoneSession):boolean
---@field getSimPayload fun(self: PhoneSession):{ number: string, disabled: boolean }?
---@field buildUiPayload fun(self: PhoneSession):table
PhoneSession = Class("PhoneSession") --@as PhoneSession

local BUSY_TIMEOUT_MS = 15000

---@type table<string, boolean>
local phoneItemSet = {}
for _, name in ipairs(config.phoneItemNames or {}) do
    phoneItemSet[name] = true
end

---True when phone data physically lives on the phone item's metadata.
---@return boolean
local function itemMetadataMode()
    return config.usePhoneItem and config.usePhoneAsMetadata
end

---Phone items in the inventory, lowest slot first.
---@param xPlayer table
---@return PhoneItemRef[]
local function listPhoneItems(xPlayer)
    local list = {}
    ---@type table<any, any>
    local inventory = tgiLib.getPlayerItems(xPlayer) or {}
    for _, item in pairs(inventory) do
        if type(item) == "table" and phoneItemSet[item.name] and (item.amount or item.count or 0) > 0 then
            list[#list + 1] = { name = item.name, slot = item.slot, info = item.info or item.metadata or {} }
        end
    end
    table.sort(list,
        ---@param a { slot?: number }
        ---@param b { slot?: number }
        ---@return boolean
        function(a, b) return (a.slot or 0) < (b.slot or 0) end)
    return list
end

---Returns `item` (first phone item found by name).
---@param xPlayer table
---@return table?
local function findPhoneByName(xPlayer)
    for _, itemName in ipairs(config.phoneItemNames) do
        ---@type table?
        local item = tgiLib.getItemByName(xPlayer, itemName)
        if item and (item.amount or item.count or 0) > 0 then
            item.name = item.name or itemName
            return item
        end
    end
    return nil
end

---Same physical phone: the uid when the phone has one, the account id otherwise.
---@param a table?
---@param b table?
---@return boolean
local function sameIdentity(a, b)
    a = a or {}
    b = b or {}
    if b.uid then return a.uid == b.uid end
    return a.uid == nil and a.id == b.id
end

---@return string
local function newPhoneUid()
    return ("PH%d%04d"):format(os.time(), math.random(0, 9999))
end

---@param source number
---@param xPlayer table
function PhoneSession:constructor(source, xPlayer)
    self.source = source
    self.xPlayer = xPlayer
    self.citizenid = tostring(tgiLib.getCid(xPlayer))
    self.status = "setup"
    self.simDisabled = false
    self.busyUntil = 0
end

---Starts an account/SIM action; false while another one is still running.
---@return boolean
function PhoneSession:beginAction()
    local now = GetGameTimer()
    if self.busyUntil > now then return false end
    self.busyUntil = now + BUSY_TIMEOUT_MS
    return true
end

function PhoneSession:endAction()
    self.busyUntil = 0
end

---Name written next to the holder: the phone profile name, the character name without one.
---@return string
function PhoneSession:getDisplayName()
    local profileName = self.account and self.account.settings and self.account.settings.profileName
    if type(profileName) == "string" and profileName ~= "" then return profileName end
    return tgiLib.getCharacterName(self.xPlayer)
end

---Checks the inserted SIM against the number registry: an outdated copy is
---disabled (phone keeps it, no number), a valid one marks this character as
---the number's holder and refreshes the account mirror.
function PhoneSession:syncSimValidity()
    self.simDisabled = false
    if not config.simCard.active or not self.simNumber then
        if self.account and config.simCard.active then self.account:setSimNumber(nil) end
        -- without SIM cards the number is the account's: its user takes the transfers made to it (getInfo gives
        -- numbers from before the registry their row, an UPDATE alone would hit nothing)
        local own = not config.simCard.active and self.account and self.account.phoneNumber
        if own then
            local info, name = NumberUtility.getInfo(own), self:getDisplayName()
            if info.holderCitizenid ~= self.citizenid or info.holderName ~= name then NumberUtility.setHolder(own, self.citizenid, name) end
        end
        return
    end
    local info = NumberUtility.getInfo(self.simNumber)
    self.simDisabled = not NumberUtility.isGenerationValid(info, self.simGen)
    if self.simDisabled then
        if self.account then self.account:setSimNumber(nil) end
        return
    end
    -- Numbers minted before the registry: the first character running them owns them
    if not info.ownerCitizenid then
        NumberUtility.setOwnerIfEmpty(self.simNumber, self.citizenid, tgiLib.getCharacterName(self.xPlayer))
    end
    local name = self:getDisplayName()
    if info.holderCitizenid ~= self.citizenid or info.holderName ~= name then
        NumberUtility.setHolder(self.simNumber, self.citizenid, name)
    end
    if self.account then self.account:setSimNumber(self.simNumber) end
end

---Points the session at the phone item that was used to open it.
---@param itemName string?
---@param slot number?
---@param info table?
function PhoneSession:setItem(itemName, slot, info)
    self.itemName = itemName
    self.itemSlot = slot
    self.itemInfo = info
    self.carryCache = nil
end

---@param itemName string
---@param slot number?
---@param info table?
---@return boolean
function PhoneSession:isSameItem(itemName, slot, info)
    if not itemMetadataMode() then return true end
    return self.itemName == itemName and self.itemSlot == slot and sameIdentity(info, self.itemInfo)
end

---Item metadata mode: the phone item this session runs on is still in the inventory
---(same slot and identity, or found again by its uid after it moved). Refreshes itemInfo.
---@return boolean
function PhoneSession:checkItem()
    if not itemMetadataMode() then return true end
    if not self.itemName or not self.itemSlot then return false end
    local items = listPhoneItems(self.xPlayer)
    for _, item in ipairs(items) do
        if item.slot == self.itemSlot and item.name == self.itemName and sameIdentity(item.info, self.itemInfo) then
            self.itemInfo = item.info
            return true
        end
    end
    local uid = self.itemInfo and self.itemInfo.uid
    if not uid then return false end
    for _, item in ipairs(items) do
        if item.slot and item.info.uid == uid then
            self:setItem(item.name, item.slot, item.info)
            return true
        end
    end
    return false
end

---Still carries the phone this session runs on (rings and notifications skip a dropped or stored phone: the
---screen stays mounted while pocketed and would play their sounds). No side effects, unlike ensureItem.
---@return boolean
function PhoneSession:carriesPhone()
    if not config.usePhoneItem then return true end
    -- Read often (every ring, notification and broadcast): the inventory is asked again only after a phone item
    -- left or entered the inventory (client item hooks, tgiann-phone:phoneItemChanged) or the minute ran out
    -- (inventories without item hooks)
    local cache, now = self.carryCache, GetGameTimer()
    if cache and cache.expires > now then return cache.carried end
    local carried
    if not itemMetadataMode() then
        carried = findPhoneByName(self.xPlayer) ~= nil
    else
        carried = self.itemSlot ~= nil and self:checkItem()
    end
    -- spread: a broadcast fills every cache at once, they should not all run out on the same tick
    self.carryCache = { carried = carried, expires = now + 60000 + math.random(0, 30000) }
    return carried
end

---Makes sure the session runs on a phone item the player still carries, picking the
---first one found when the last used phone is gone.
---Returns `ok`, `errorKey` (notify key when the phone can not open).
---@return boolean, string?
function PhoneSession:ensureItem()
    if not config.usePhoneItem then return true end
    if not itemMetadataMode() then
        local item = findPhoneByName(self.xPlayer)
        if not item then
            self:setItem(nil, nil, nil)
            return false, "PHONE_NO_ITEM"
        end
        self:setItem(item.name, item.slot, item.info or item.metadata)
        return true
    end
    if self.itemSlot and self:checkItem() then
        self.carryCache = nil
        return true
    end
    local first = listPhoneItems(self.xPlayer)[1]
    if not first or not first.slot then
        self:setItem(nil, nil, nil)
        if first or findPhoneByName(self.xPlayer) then return false, "PHONE_ITEM_UNSUPPORTED" end
        return false, "PHONE_NO_ITEM"
    end
    self:setItem(first.name, first.slot, first.info)
    return true
end

---Resolves the session status from the device store.
---@return PhoneSessionStatus
function PhoneSession:resolve()
    local deviceData = ActiveDeviceStore:get(self)
    self.simNumber = deviceData and deviceData.sim or nil
    self.simGen = deviceData and deviceData.simGen or nil
    self.phoneUid = deviceData and deviceData.uid or nil
    self.simDisabled = false

    local account = deviceData and deviceData.id and Accounts.getById(deviceData.id) or nil
    if not deviceData or not account then
        self.account = nil
        self.activeChat = nil
        self.status = "setup"
        TriggerEvent("tgiann-phone:hook:sessionChanged", self.source)
        return self.status
    end

    self.account = account
    self.status = account:isDeviceValid(deviceData.device) and "ready" or "locked"
    if self.status == "ready" then
        account:ensureNumber()
        -- The active phone's SIM is the truth — keep the account mirror in sync
        self:syncSimValidity()
        -- Older phones minted before the uid existed get one on first use
        if itemMetadataMode() and not deviceData.uid then
            deviceData.uid = newPhoneUid()
            self.phoneUid = deviceData.uid
            ActiveDeviceStore:set(self, deviceData)
        end
    end
    TriggerEvent("tgiann-phone:hook:sessionChanged", self.source)
    return self.status
end

---Binds an account to this session's phone (writes the device store).
---A SIM physically inside this phone stays in it across logins, so does the phone uid.
---Returns `attached` (false when the phone item is gone).
---@param account PhoneAccount
---@return boolean
function PhoneSession:attachAccount(account)
    if not self:checkItem() then return false end
    account:ensureNumber()
    local existing = ActiveDeviceStore:get(self)
    local deviceData = account:toDeviceData()
    deviceData.sim = existing and existing.sim or nil
    deviceData.simGen = existing and existing.simGen or nil
    deviceData.uid = existing and existing.uid or nil
    if itemMetadataMode() and not deviceData.uid then
        deviceData.uid = newPhoneUid()
    end
    if not ActiveDeviceStore:set(self, deviceData) then return false end
    self.account = account
    self.simNumber = deviceData.sim
    self.simGen = deviceData.simGen
    self.phoneUid = deviceData.uid
    self.activeChat = nil
    self.status = "ready"
    self:syncSimValidity()
    TriggerEvent("tgiann-phone:hook:sessionChanged", self.source)
    return true
end

---Removes the account from this phone (the account itself stays); the phone goes back to setup.
---Returns `erased`.
---@return boolean
function PhoneSession:eraseAccount()
    if not ActiveDeviceStore:unlink(self) then return false end
    self.account = nil
    self.activeChat = nil
    self.simDisabled = false
    self.status = "setup"
    TriggerEvent("tgiann-phone:hook:sessionChanged", self.source)
    return true
end

---The number this phone currently answers to.
---Returns `number` (nil in SIM mode while no SIM (or a disabled SIM) is inserted).
---@return string?
function PhoneSession:getNumber()
    if config.simCard.active then
        if self.simDisabled then return nil end
        return self.simNumber
    end
    return self.account and self.account.phoneNumber or nil
end

---Resolves where a contact store physically lives for this session.
---Returns `ownerType`, `ownerKey` (nil when the store is not available).
---@param store PhoneContactStore
---@return string?, string?
function PhoneSession:getContactOwner(store)
    if store == "sim" then
        if not config.simCard.active or not self.simNumber or self.simDisabled then return nil end
        return "sim", self.simNumber
    end
    if store == "phone" then
        if itemMetadataMode() then
            if not self.phoneUid then return nil end
            return "phone", self.phoneUid
        end
        return "phone", self.citizenid
    end
    if store == "account" and self.account then
        return "account", tostring(self.account.id)
    end
    return nil
end

---Store new contacts go to: the account's pick, else the first reachable one (sim, phone, account).
---@return PhoneContactStore?
function PhoneSession:getDefaultContactStore()
    local preferred = self.account and self.account.settings and self.account.settings.contactStore or "sim"
    if self:getContactOwner(preferred) then return preferred end
    for _, store in ipairs({ "sim", "phone", "account" }) do
        if self:getContactOwner(store) then return store end
    end
    return nil
end

---Every contact store reachable from this session.
---@return { store: PhoneContactStore, ownerType: string, ownerKey: string }[]
function PhoneSession:getContactOwners()
    local owners = {}
    for _, store in ipairs({ "sim", "phone", "account" }) do
        local ownerType, ownerKey = self:getContactOwner(store)
        if ownerType and ownerKey then
            owners[#owners + 1] = { store = store, ownerType = ownerType, ownerKey = ownerKey }
        end
    end
    return owners
end

---Inserts/removes a SIM card in this phone (device store + account mirror).
---A locked phone never touches the account mirror: that belongs to the account's active phone.
---Returns `written` (false when the phone item is gone).
---@param simNumber string|nil
---@param simGen number|nil
---@return boolean
function PhoneSession:setSim(simNumber, simGen)
    local generation = simNumber and (simGen or 1) or nil
    if not ActiveDeviceStore:updateSim(self, simNumber, generation) then return false end
    self.simNumber = simNumber
    self.simGen = generation
    if self.status == "ready" then
        self:syncSimValidity()
    else
        self.simDisabled = false
    end
    TriggerEvent("tgiann-phone:hook:sessionChanged", self.source)
    return true
end

---Stable id of the physical phone for Find: the phone uid (item metadata mode), the character otherwise.
---@return string?
function PhoneSession:getDeviceId()
    if itemMetadataMode() then return self.phoneUid end
    return self.citizenid and ("cid:%s"):format(self.citizenid) or nil
end

---@return boolean
function PhoneSession:hasSim()
    return config.simCard.active and self.simNumber ~= nil
end

---Returns `sim` (card block for the NUI).
---@return { number: string, disabled: boolean }?
function PhoneSession:getSimPayload()
    if not config.simCard.active or not self.simNumber then return nil end
    return { number = self.simNumber, disabled = self.simDisabled }
end

---Returns `payload` (for the NUI "phoneState" event).
---@return table
function PhoneSession:buildUiPayload()
    if self.status == "setup" or not self.account then
        return { status = "setup", itemName = self.itemName }
    end
    if self.status == "locked" then
        return { status = "locked", lockedBy = self.account.email, hasSim = self:hasSim(), lostMode = MapsDevices.getLostMode(self:getDeviceId()), itemName = self.itemName }
    end
    local payload = self.account:toUiPayload()
    payload.status = "ready"
    payload.itemName = self.itemName
    payload.setupDone = self.account:isSetupDone()
    payload.phoneNumber = self:getNumber()
    payload.sim = self:getSimPayload()
    payload.tgiFaceMatch = self.account:hasTgiFace(self.citizenid)
    payload.notifications = Notifications.getForAccount(self.account.id)
    -- Names resolve everywhere from the first frame (calls, chats, notifications)
    payload.contacts = Contacts.listFor(self)
    payload.appInstalls = AppMarket.getInstalls(self.account.id)
    payload.lostMode = MapsDevices.getLostMode(self:getDeviceId())
    return payload
end

---Session registry keyed by player source.
Sessions = {
    bySource = {} --[[@as table<number, PhoneSession>]],
}

---A session only lives as long as the character it was made for (relog / character switch drops it).
---@param source number
---@param closeClient boolean
---@return PhoneSession?
local function currentSession(source, closeClient)
    local session = Sessions.bySource[source]
    if not session then return nil end
    local xPlayer = tgiLib.getPlayer(source)
    if not xPlayer or tostring(xPlayer:getCid()) ~= session.citizenid then
        Sessions.destroy(source)
        if closeClient then TriggerClientEvent("tgiann-phone:forceClose", source) end
        return nil
    end
    session.xPlayer = xPlayer
    return session
end

---@param source number
---@return PhoneSession?
function Sessions.get(source)
    return currentSession(source, true)
end

---Session of a phone that is signed in and unlocked: every account-bound action goes through this.
---@param source number
---@return PhoneSession?
function Sessions.getReady(source)
    local session = currentSession(source, true)
    if not session or session.status ~= "ready" or not session.account then return nil end
    return session
end

---Returns `session` (nil when the player can not be resolved).
---@param source number
---@return PhoneSession?
function Sessions.getOrCreate(source)
    local session = currentSession(source, false)
    if session then return session end

    local xPlayer = tgiLib.getPlayer(source)
    if not xPlayer then return nil end

    session = PhoneSession:new(source, xPlayer)
    Sessions.bySource[source] = session
    return session
end

---@param source number
function Sessions.destroy(source)
    if not Sessions.bySource[source] then return end
    Sessions.bySource[source] = nil
    TriggerEvent("tgiann-phone:hook:sessionDestroyed", source)
end

---Runs a callback for every open session bound to the account.
---@param accountId number
---@param cb fun(session: PhoneSession)
function Sessions.forEachOfAccount(accountId, cb)
    for _, session in pairs(Sessions.bySource) do
        if session.account and session.account.id == accountId and session.status == "ready" then
            cb(session)
        end
    end
end

---A SIM was replaced at the store: every phone still running an older copy of
---that number loses service on the spot (the card stays in, shown as disabled).
---`generation`: the generation that stays valid.
---@param number string
---@param generation number
function Sessions.disableSimCopies(number, generation)
    for source, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session.simNumber == number and (session.simGen or 1) ~= generation and not session.simDisabled then
            session.simDisabled = true
            if session.account then session.account:setSimNumber(nil) end
            TriggerClientEvent("tgiann-phone:simState", source, session:getSimPayload())
            TriggerEvent("tgiann-phone:hook:sessionChanged", source)
        end
    end
end

---Pushes the locked state to every open session running an outdated device of the account.
---@param account PhoneAccount
---@param exceptSource number
function Sessions.lockOutdatedDevices(account, exceptSource)
    for source, session in pairs(Sessions.bySource) do
        if source ~= exceptSource and session.account and session.account.id == account.id then
            session.status = "locked"
            session.activeChat = nil
            TriggerClientEvent("tgiann-phone:deviceLocked", source, account.email, session:hasSim(), MapsDevices.getLostMode(session:getDeviceId()))
            TriggerEvent("tgiann-phone:hook:sessionChanged", source)
        end
    end
end

AddEventHandler("playerDropped", function()
    Sessions.destroy(source)
end)

-- A phone item entered or left the inventory: the next carriesPhone asks the inventory again (the client only
-- says "look again", the answer comes from the server's inventory)
RegisterNetEvent("tgiann-phone:phoneItemChanged", function()
    local session = Sessions.get(source)
    if session then session.carryCache = nil end
end)

RegisterNetEvent("tgiann-phone:characterUnloaded", function()
    Sessions.destroy(source)
end)
