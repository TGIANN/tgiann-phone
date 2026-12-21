local MAX_BUTTONS = 8
local MAX_INPUTS = 3

---@type { id: number, buttons: PhoneMenuButton[], inputs: PhonePopUpInput[] }?
local popUp = nil
---@type { id: number, buttons: PhoneMenuButton[] }?
local contextMenu = nil
local menuSeq = 0

---@param value any
---@return string?
local function optString(value)
    if type(value) == "string" and value ~= "" then return value end
    return nil
end

---@param buttons any
---@return PhoneMenuButton[]
local function buttonList(buttons)
    local list = {}
    if type(buttons) ~= "table" then return list end
    for i = 1, math.min(#buttons, MAX_BUTTONS) do
        if type(buttons[i]) == "table" then list[#list + 1] = buttons[i] end
    end
    return list
end

---Buttons as the UI gets them (callbacks stay here, the UI answers with the index).
---@param buttons PhoneMenuButton[]
---@return { title: string, color?: string, disabled: boolean, bold: boolean }[]
local function uiButtons(buttons)
    local list = {}
    for i, button in ipairs(buttons) do
        list[i] = {
            title = tostring(button.title or ""),
            color = (button.color == "red" or button.color == "blue") and button.color or nil,
            disabled = button.disabled == true,
            bold = button.bold == true,
        }
    end
    return list
end

---Returns `id` (nil when data is invalid).
---@param data PhonePopUp
---@return number?
local function showPhonePopUp(data)
    if type(data) ~= "table" then return nil end
    ---@type table<string, any>[]
    local inputs = {}
    if type(data.inputs) == "table" then
        for i = 1, math.min(#data.inputs, MAX_INPUTS) do
            if type(data.inputs[i]) == "table" then inputs[#inputs + 1] = data.inputs[i] end
        end
    end
    local uiInputs = {}
    for i, input in ipairs(inputs) do
        uiInputs[i] = {
            placeholder = optString(input.placeholder),
            value = type(input.value) == "string" and input.value or (input.value and tostring(input.value) or ""),
            type = (input.type == "password" or input.type == "number") and input.type or "text",
            minCharacters = tonumber(input.minCharacters),
            maxCharacters = tonumber(input.maxCharacters),
        }
    end
    local buttons = buttonList(data.buttons)
    menuSeq += 1
    popUp = { id = menuSeq, buttons = buttons, inputs = inputs }
    UiUtility.sendNuiMessageAsync("lbPopUp", {
        id = menuSeq,
        title = tostring(data.title or ""),
        description = optString(data.description),
        vertical = data.vertical == true,
        inputs = uiInputs,
        buttons = uiButtons(buttons),
    })
    return menuSeq
end

---Closes the open pop-up without pressing a button.
local function closePhonePopUp()
    popUp = nil
    UiUtility.sendNuiMessageAsync("lbPopUp", false)
end

---Returns `id` (nil when data is invalid).
---@param data PhoneContextMenu
---@return number?
local function showPhoneContextMenu(data)
    if type(data) ~= "table" then return nil end
    local buttons = buttonList(data.buttons)
    menuSeq += 1
    contextMenu = { id = menuSeq, buttons = buttons }
    UiUtility.sendNuiMessageAsync("lbContextMenu", {
        id = menuSeq,
        title = optString(data.title),
        buttons = uiButtons(buttons),
    })
    return menuSeq
end

---Closes the open context menu without pressing a button.
local function closePhoneContextMenu()
    contextMenu = nil
    UiUtility.sendNuiMessageAsync("lbContextMenu", false)
end

---`index`: 1-based, nil when dismissed.
---@param buttons PhoneMenuButton[]
---@param index any
local function pressButton(buttons, index)
    local button = buttons[tonumber(index) or 0]
    if button and button.onSelect then button.onSelect() end
end

RegisterNuiCallback("lbPopUpResult", function(data, cb)
    cb("ok")
    local current = popUp
    if not current or type(data) ~= "table" or data.id ~= current.id then return end
    popUp = nil
    local values = type(data.values) == "table" and data.values or {}
    for i, input in ipairs(current.inputs) do
        if input.onChange and type(values[i]) == "string" then input.onChange(values[i]) end
    end
    pressButton(current.buttons, data.index)
end)

RegisterNuiCallback("lbContextMenuResult", function(data, cb)
    cb("ok")
    local current = contextMenu
    if not current or type(data) ~= "table" or data.id ~= current.id then return end
    contextMenu = nil
    pressButton(current.buttons, data.index)
end)

MenuExports = {}

MenuExports.showPhonePopUp = showPhonePopUp
MenuExports.closePhonePopUp = closePhonePopUp
MenuExports.showPhoneContextMenu = showPhoneContextMenu
MenuExports.closePhoneContextMenu = closePhoneContextMenu

Export("ShowPhonePopUp", showPhonePopUp)
Export("ClosePhonePopUp", closePhonePopUp)
Export("ShowPhoneContextMenu", showPhoneContextMenu)
Export("ClosePhoneContextMenu", closePhoneContextMenu)
