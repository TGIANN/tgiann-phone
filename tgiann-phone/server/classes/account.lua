---A phone account: email + password identity that owns a phone number.
---`activeDevice` is a monotonic counter — every login from a new phone bumps it,
---which invalidates every phone item still carrying an older device value.

---@class (exact) PhoneAccount : OxClass
---@field id number
---@field email string
---@field password string
---@field phoneNumber? string account-owned number (nil when the SIM card system is active)
---@field simNumber? string number of the SIM inserted in the account's active phone (SIM mode)
---@field activeDevice number
---@field settings PhoneSettings
---@field homeLayout PhoneHomeItem[]
---@field hiddenApps string[]
---@field hiddenWidgets string[]
---@field dockApps string[]|nil nil = client default dock
---@field constructor fun(self: PhoneAccount, row: table)
---@field verifyPassword fun(self: PhoneAccount, password: string):boolean
---@field bumpDevice fun(self: PhoneAccount):number
---@field isDeviceValid fun(self: PhoneAccount, device: number):boolean
---@field setSimNumber fun(self: PhoneAccount, number: string|nil)
---@field getNumber fun(self: PhoneAccount):string?
---@field ensureNumber fun(self: PhoneAccount)
---@field isSetupDone fun(self: PhoneAccount):boolean
---@field hasTgiFace fun(self: PhoneAccount, citizenid: string):boolean
---@field saveSettings fun(self: PhoneAccount, settings: PhoneSettings)
---@field saveHomeLayout fun(self: PhoneAccount, layout: PhoneHomeItem[], hiddenApps: string[], hiddenWidgets: string[], dockApps: string[]?)
---@field toDeviceData fun(self: PhoneAccount):PhoneDeviceData
---@field toUiPayload fun(self: PhoneAccount):table
PhoneAccount = Class("PhoneAccount") --@as PhoneAccount

---`value`: raw column value (JSON string or already-decoded table).
---@param value any
---@return table
local function decodeColumn(value)
    if type(value) == "string" then return json.decode(value) or {} end
    return type(value) == "table" and value or {}
end

---`row`: raw tgiann_phone_accounts row.
---@param row table
function PhoneAccount:constructor(row)
    self.id = row.id
    self.email = row.email
    self.password = row.password
    self.phoneNumber = row.phone_number
    self.simNumber = row.sim_number
    self.activeDevice = row.active_device
    self.settings = decodeColumn(row.settings)
    self.homeLayout = decodeColumn(row.home_layout)
    self.hiddenApps = decodeColumn(row.hidden_apps)
    self.hiddenWidgets = decodeColumn(row.hidden_widgets)
    -- nil until the player customizes the dock — the UI then keeps its default
    self.dockApps = type(row.dock_apps) == "string" and json.decode(row.dock_apps) or nil
end

---@param password string
---@return boolean
function PhoneAccount:verifyPassword(password)
    return self.password == password
end

---Bumps the device counter (a login from a new phone) and persists it.
---Returns `newDevice`.
---@return number
function PhoneAccount:bumpDevice()
    self.activeDevice += 1
    MySQL.update.await("UPDATE tgiann_phone_accounts SET active_device = ? WHERE id = ?", {
        self.activeDevice, self.id,
    })
    return self.activeDevice
end

---`device`: device value carried by a phone item.
---@param device number
---@return boolean
function PhoneAccount:isDeviceValid(device)
    return device == self.activeDevice
end

---Mirrors the SIM number inserted in the account's active phone so the account
---can be found by number (offline delivery) while the SIM system is active.
---`number`: nil = no SIM inserted.
---@param number string|nil
function PhoneAccount:setSimNumber(number)
    if self.simNumber == number then return end
    self.simNumber = number
    MySQL.update.await("UPDATE tgiann_phone_accounts SET sim_number = ? WHERE id = ?", {
        number, self.id,
    })
end

---The number this account currently answers to.
---Returns `number` (nil in SIM mode while no SIM is inserted).
---@return string?
function PhoneAccount:getNumber()
    if config.simCard.active then return self.simNumber end
    return self.phoneNumber
end

---Safety for servers that turn the SIM system off later: accounts created while
---it was active have no own number, so one is generated on first use.
function PhoneAccount:ensureNumber()
    if config.simCard.active or self.phoneNumber then return end
    local number = NumberUtility.generate()
    if not number then return end
    self.phoneNumber = number
    MySQL.update.await("UPDATE tgiann_phone_accounts SET phone_number = ? WHERE id = ?", {
        number, self.id,
    })
end

---Accounts made before the setup flag existed count as set up.
---@return boolean
function PhoneAccount:isSetupDone()
    return self.settings.setupDone ~= false
end

---@param citizenid string
---@return boolean
function PhoneAccount:hasTgiFace(citizenid)
    for _, face in ipairs(self.settings.tgiFaces or {}) do
        if face.id == citizenid then return true end
    end
    return false
end

---@param settings PhoneSettings
function PhoneAccount:saveSettings(settings)
    self.settings = settings
    MySQL.update.await("UPDATE tgiann_phone_accounts SET settings = ? WHERE id = ?", {
        json.encode(settings), self.id,
    })
end

---@param layout PhoneHomeItem[]
---@param hiddenApps string[]
---@param hiddenWidgets string[]
---@param dockApps string[]?
function PhoneAccount:saveHomeLayout(layout, hiddenApps, hiddenWidgets, dockApps)
    self.homeLayout = layout
    self.hiddenApps = hiddenApps
    self.hiddenWidgets = hiddenWidgets
    self.dockApps = dockApps
    MySQL.update.await(
        "UPDATE tgiann_phone_accounts SET home_layout = ?, hidden_apps = ?, hidden_widgets = ?, dock_apps = ? WHERE id = ?",
        { json.encode(layout), json.encode(hiddenApps), json.encode(hiddenWidgets), json.encode(dockApps), self.id }
    )
end

---Data a phone item stores in its metadata.
---@return PhoneDeviceData
function PhoneAccount:toDeviceData()
    return {
        id = self.id,
        number = self.phoneNumber,
        device = self.activeDevice,
    }
end

---Everything the UI needs for a ready (unlocked-capable) phone.
---The UI consumes one flat settings object; layout columns are merged in here.
---@return table
function PhoneAccount:toUiPayload()
    ---@type table<string, any>
    local settings = {}
    ---@type table<string, any>
    local stored = self.settings
    for key, value in pairs(stored) do
        settings[key] = value
    end
    settings.motionLevel = settings.motionLevel or config.displayDefaults.motionLevel
    settings.glassQuality = settings.glassQuality or config.displayDefaults.glassQuality
    settings.tgiKey = settings.tgiKey or TgiKeyDefaults
    settings.homeLayout = self.homeLayout
    settings.hiddenApps = self.hiddenApps
    settings.hiddenWidgets = self.hiddenWidgets
    settings.dockApps = self.dockApps
    return {
        email = self.email,
        phoneNumber = self.phoneNumber,
        settings = settings,
    }
end
