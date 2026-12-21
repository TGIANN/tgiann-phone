PhoneExports = {}

---Opens the phone in the background (the usual open checks still apply).
local function openPhone()
    CreateThread(function()
        Phone:open()
    end)
end

---Closes the phone in the background.
local function closePhone()
    CreateThread(function()
        Phone:close()
    end)
end

---`open`: true opens, false closes, nil flips the current state.
---@param open? boolean
local function togglePhone(open)
    if open == nil then open = not Phone.isOpen end
    if open then openPhone() else closePhone() end
end

---Returns `open` (the phone is open with focus).
---@return boolean
local function isPhoneOpen()
    return Phone.isOpen == true
end

---Returns `onScreen` (the phone is open or lifted for a notification or call).
---@return boolean
local function isPhoneOnScreen()
    return Phone.isOpen == true or Phone.peeking == true
end

---Returns `disabled` (SetPhoneDisabled(true) is in effect).
---@return boolean
local function isPhoneDisabled()
    return Phone.disabled == true
end

---`disabled`: true closes the phone and blocks opening it until set back to false.
---@param disabled boolean
local function setPhoneDisabled(disabled)
    Phone:setDisabled(disabled == true)
end

---Reloads the phone data from the server while it is on screen.
local function reloadPhone()
    CreateThread(function()
        if Phone.isOpen or Phone.peeking then Phone:reload() end
    end)
end

---Returns `number` (number of the phone in use, nil before the phone was first loaded or without a SIM).
---@return string?
local function getPhoneNumber()
    return Phone.phoneNumber
end

---Returns `settings` (last known settings of the phone in use).
---@return PhoneSettings
local function getPhoneSettings()
    return Phone.settings
end

---Returns `enabled` (flight mode is on).
---@return boolean
local function isFlightModeOn()
    return Phone.settings.flightMode == true
end

---Returns `digits` ("" when empty).
---@param value any
---@return string
local function digitsOf(value)
    if type(value) == "number" then value = ("%d"):format(math.floor(value)) end
    if type(value) ~= "string" then return "" end
    return (value:gsub("%D", ""))
end

---`number`: only a phone item with this number counts.
---Returns `has` (the player carries a phone item (always true when config.usePhoneItem is off)).
---@param number? string|number
---@return boolean
local function hasPhone(number)
    if not config.usePhoneItem then return true end
    local wanted = digitsOf(number)
    ---@type table<string, boolean>
    local names = {}
    for _, name in ipairs(config.phoneItemNames) do
        names[name] = true
    end
    ---@type table<any, any>
    local inventory = tgiLib.getPlayerItems() or {}
    for _, item in pairs(inventory) do
        if type(item) == "table" and names[item.name] and (item.count or item.amount or 1) > 0 then
            if wanted == "" then return true end
            ---@type any
            local meta = item.metadata or item.info
            if type(meta) == "table" and (digitsOf(meta.sim) == wanted or digitsOf(meta.number) == wanted) then
                return true
            end
        end
    end
    return false
end

PhoneExports.digits = digitsOf
PhoneExports.openPhone = openPhone
PhoneExports.closePhone = closePhone
PhoneExports.togglePhone = togglePhone
PhoneExports.isPhoneOpen = isPhoneOpen
PhoneExports.isPhoneOnScreen = isPhoneOnScreen
PhoneExports.isPhoneDisabled = isPhoneDisabled
PhoneExports.setPhoneDisabled = setPhoneDisabled
PhoneExports.reloadPhone = reloadPhone
PhoneExports.getPhoneNumber = getPhoneNumber
PhoneExports.getPhoneSettings = getPhoneSettings
PhoneExports.isFlightModeOn = isFlightModeOn
PhoneExports.hasPhone = hasPhone

---Paints the phone frame in this color over the player's own Frame Color pick (tgiann-phone-accessories: the case on the phone).
---`color`: RRGGBB, nil or "" = back to the player's frame color.
---`hideSetting`: true: the Frame Color settings page is hidden while this color is on.
---@param color? string
---@param hideSetting? boolean
local function setFrameColorOverride(color, hideSetting)
    local valid = type(color) == "string" and color:match("^#%x%x%x%x%x%x$") and color:upper() or ""
    UiUtility.sendNuiMessage("frameOverride", { color = valid, hideSetting = hideSetting == true and valid ~= "" })
end

Export("OpenPhone", openPhone)
Export("SetFrameColorOverride", setFrameColorOverride)
Export("ClosePhone", closePhone)
Export("TogglePhone", togglePhone)
Export("IsPhoneOpen", isPhoneOpen)
Export("IsPhoneOnScreen", isPhoneOnScreen)
Export("IsPhoneDisabled", isPhoneDisabled)
Export("SetPhoneDisabled", setPhoneDisabled)
Export("ReloadPhone", reloadPhone)
Export("GetPhoneNumber", getPhoneNumber)
Export("GetPhoneSettings", getPhoneSettings)
Export("IsFlightModeOn", isFlightModeOn)
Export("HasPhone", hasPhone)
