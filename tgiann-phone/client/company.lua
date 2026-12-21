---Company messages and the player's company calls switch (server/company.lua).

local companyCalls = true

---Returns `messageId`.
---@param company string
---@param message? string
---@param anonymous? boolean
---@return number?
local function sendCompanyMessage(company, message, anonymous)
    return lib.callback.await("tgiann-phone:companyMessage", false, company, message, nil, anonymous == true)
end

---`coords`: the player's position when left out.
---Returns `messageId`.
---@param company string
---@param coords? vector3
---@param anonymous? boolean
---@return number?
local function sendCompanyCoords(company, coords, anonymous)
    local point = coords or GetEntityCoords(cache.ped)
    return lib.callback.await("tgiann-phone:companyMessage", false, company, nil, { x = point.x, y = point.y }, anonymous == true)
end

---Returns `enabled`.
---@param enabled boolean
---@return boolean
local function setCompanyCalls(enabled)
    companyCalls = enabled == true
    TriggerServerEvent("tgiann-phone:companyCalls", companyCalls)
    return companyCalls
end

CompanyExports = {}

CompanyExports.sendCompanyMessage = sendCompanyMessage
CompanyExports.sendCompanyCoords = sendCompanyCoords
CompanyExports.setCompanyCalls = setCompanyCalls
---@return boolean
CompanyExports.getCompanyCallsStatus = function() return companyCalls end

Export("SendCompanyMessage", sendCompanyMessage)
Export("SendCompanyCoords", sendCompanyCoords)
Export("ToggleCompanyCalls", setCompanyCalls)
Export("GetCompanyCallsStatus", CompanyExports.getCompanyCallsStatus)

AddEventHandler("tgiann-phone:companyCallBack", function(number)
    if type(number) == "string" then CreateThread(function() CallExports.startCall(number) end) end
end)

AddEventHandler("tgiann-phone:companyWaypoint", function(point)
    local x, y = type(point) == "table" and tonumber(point.x), type(point) == "table" and tonumber(point.y)
    if x and y then SetNewWaypoint(x + 0.0, y + 0.0) end
end)

local baseNotificationClicked = Editable.onNotificationClicked

-- A company message's buttons open as a context menu on tap
---@param data PhoneNotificationData
Editable.onNotificationClicked = function(data)
    baseNotificationClicked(data)
    local company = type(data) == "table" and type(data.clickData) == "table" and data.clickData.company or nil
    local buttons = type(company) == "table" and company.buttons or nil
    if type(buttons) ~= "table" or #buttons == 0 then return end
    local list = {}
    for _, button in ipairs(buttons --[=[@as any[]]=]) do
        list[#list + 1] = {
            title = tostring(button.title),
            onSelect = function() TriggerEvent(button.event, button.data) end,
        }
    end
    MenuExports.showPhoneContextMenu({ title = data.title, buttons = list })
end
