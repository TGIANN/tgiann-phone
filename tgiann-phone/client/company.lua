local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/company'] = __tlua_m; ---Company messages and the player's company calls switch (server/company.lua).
local CallExports = __tlua['tgiann-phone/client/exports/calls'].CallExports;
local MenuExports = __tlua['tgiann-phone/client/exports/menus'].MenuExports;

local companyCalls = true

---@return number? messageId
local function sendCompanyMessage(company, message, anonymous)
    return lib.callback.await("tgiann-phone:companyMessage", false, company, message, nil, anonymous == true)
end

---@param coords? vector3 the player's position when left out
---@return number? messageId
local function sendCompanyCoords(company, coords, anonymous)
    local point = coords or GetEntityCoords(cache.ped)
    return lib.callback.await("tgiann-phone:companyMessage", false, company, nil, { x = point.x, y = point.y }, anonymous == true)
end

---@return boolean enabled
local function setCompanyCalls(enabled)
    companyCalls = enabled == true
    TriggerServerEvent("tgiann-phone:companyCalls", companyCalls)
    return companyCalls
end

local CompanyExports = {} __tlua_m.CompanyExports = CompanyExports;

CompanyExports.sendCompanyMessage = sendCompanyMessage
CompanyExports.sendCompanyCoords = sendCompanyCoords
CompanyExports.setCompanyCalls = setCompanyCalls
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
    MenuExports.showPhoneContextMenu({ title = data.title, buttons = list })
end
-- built from company.tlua by cfx-lua-ls
