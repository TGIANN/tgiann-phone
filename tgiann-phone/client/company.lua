---Company messages and the player's company calls switch (server/company.lua).

local companyCalls = true

---@param company string
---@param message? string
---@param anonymous? boolean
---@return number? messageId
local function sendCompanyMessage(company, message, anonymous)
    return lib.callback.await("tgiann-phone:companyMessage", false, company, message, nil, anonymous == true)
end

---@param company string
---@param coords? vector3 the player's position when left out
---@param anonymous? boolean
---@return number? messageId
local function sendCompanyCoords(company, coords, anonymous)
    local point = coords or GetEntityCoords(cache.ped)
    return lib.callback.await("tgiann-phone:companyMessage", false, company, nil, { x = point.x, y = point.y }, anonymous == true)
end

---@param enabled boolean
---@return boolean enabled
local function setCompanyCalls(enabled)
    companyCalls = enabled == true
    TriggerServerEvent("tgiann-phone:companyCalls", companyCalls)
    return companyCalls
end

PhoneExports.sendCompanyMessage = sendCompanyMessage
PhoneExports.sendCompanyCoords = sendCompanyCoords
PhoneExports.setCompanyCalls = setCompanyCalls
PhoneExports.getCompanyCallsStatus = function() return companyCalls end

Export("SendCompanyMessage", sendCompanyMessage)
Export("SendCompanyCoords", sendCompanyCoords)
Export("ToggleCompanyCalls", setCompanyCalls)
Export("GetCompanyCallsStatus", PhoneExports.getCompanyCallsStatus)

AddEventHandler("tgiann-phone:companyCallBack", function(number)
    if type(number) == "string" then CreateThread(function() PhoneExports.startCall(number) end) end
end)

AddEventHandler("tgiann-phone:companyWaypoint", function(point)
    local x, y = type(point) == "table" and tonumber(point.x), type(point) == "table" and tonumber(point.y)
    if x and y then SetNewWaypoint(x + 0.0, y + 0.0) end
end)

local baseNotificationClicked = Editable.onNotificationClicked

-- A company message's buttons open as a context menu on tap
---@param data PhoneNotificationData
---@diagnostic disable-next-line: duplicate-set-field
function Editable.onNotificationClicked(data)
    baseNotificationClicked(data)
    local company = type(data) == "table" and type(data.clickData) == "table" and data.clickData.company or nil
    local buttons = type(company) == "table" and company.buttons or nil
    if type(buttons) ~= "table" or #buttons == 0 then return end
    local list = {}
    for _, button in ipairs(buttons) do
        list[#list + 1] = {
            title = tostring(button.title),
            onSelect = function() TriggerEvent(button.event, button.data) end,
        }
    end
    PhoneExports.showPhoneContextMenu({ title = data.title, buttons = list })
end
