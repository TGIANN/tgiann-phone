local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/exports/phone'] = __tlua_m; local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local PhoneExports = {} __tlua_m.PhoneExports = PhoneExports;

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

---@param open? boolean true opens, false closes, nil flips the current state
local function togglePhone(open)
    if open == nil then open = not Phone.isOpen end
    if open then openPhone() else closePhone() end
end

---@return boolean open the phone is open with focus
local function isPhoneOpen()
    return Phone.isOpen == true
end

---@return boolean onScreen the phone is open or lifted for a notification or call
local function isPhoneOnScreen()
    return Phone.isOpen == true or Phone.peeking == true
end

---@return boolean disabled SetPhoneDisabled(true) is in effect
local function isPhoneDisabled()
    return Phone.disabled == true
end

---@param disabled boolean true closes the phone and blocks opening it until set back to false
local function setPhoneDisabled(disabled)
    Phone:setDisabled(disabled == true)
end

---Reloads the phone data from the server while it is on screen.
local function reloadPhone()
    CreateThread(function()
        if Phone.isOpen or Phone.peeking then Phone:reload() end
    end)
end

---@return string? number number of the phone in use, nil before the phone was first loaded or without a SIM
local function getPhoneNumber()
    return Phone.phoneNumber
end

---@return PhoneSettings settings last known settings of the phone in use
local function getPhoneSettings()
    return Phone.settings
end

---@return boolean enabled flight mode is on
local function isFlightModeOn()
    return Phone.settings.flightMode == true
end

---@return string digits "" when empty
local function digitsOf(value)
    if type(value) == "number" then value = ("%d"):format(math.floor(value)) end
    if type(value) ~= "string" then return "" end
    return (value:gsub("%D", ""))
end

---@param number? string|number only a phone item with this number counts
---@return boolean has the player carries a phone item (always true when config.usePhoneItem is off)
local function hasPhone(number)
    if not config.usePhoneItem then return true end
    local wanted = digitsOf(number)
    local names = {}
    for _, name in ipairs(config.phoneItemNames) do
        names[name] = true
    end
    local inventory = tgiLib.getPlayerItems() or {}
    for _, item in pairs(inventory) do
        if type(item) == "table" and names[item.name] and (item.count or item.amount or 1) > 0 then
            if wanted == "" then return true end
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
---@param color? string #RRGGBB, nil or "" = back to the player's frame color
---@param hideSetting? boolean true: the Frame Color settings page is hidden while this color is on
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
-- built from phone.tlua by cfx-lua-ls
