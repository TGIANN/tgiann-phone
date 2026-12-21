---Company messages: a player writes to a company (a fixed line of configCalls.lua, by job or label), every reachable
---phone of that line gets it as a notification with call back / waypoint buttons. Workers can turn the line's calls off.

local nextMessageId = 0

local PhoneCompany = {}

---`company`: job or label of a fixed line.
---@param company any
---@return PhoneFixedLine?
function PhoneCompany.lineOf(company)
    if type(company) ~= "string" or company == "" then return nil end
    local name = company:lower()
    for _, line in ipairs(config.calls.fixedLines or {}) do
        if line.label:lower() == name then return line end
        for _, job in ipairs(line.jobs or {}) do
            if job:lower() == name then return line end
        end
    end
    return nil
end

---Returns `messageId` (nil when the company has no fixed line or nobody gets it).
---@param source number
---@param company string
---@param message? string
---@param coords? vector2|vector3|table
---@param anonymous? boolean
---@return number?
function PhoneCompany.send(source, company, message, coords, anonymous)
    local line = PhoneCompany.lineOf(company)
    local session = Sessions.getReady(source)
    if not line or not session then return nil end
    local sender = session:getNumber()
    if not sender then return nil end
    local text = type(message) == "string" and message:sub(1, 500) or nil
    if text == "" then text = nil end
    local point = nil
    if coords then
        local x, y = tonumber(coords.x or coords[1]), tonumber(coords.y or coords[2])
        if x and y then point = { x = x, y = y } end
    end
    if not text and not point then return nil end
    anonymous = anonymous == true

    nextMessageId += 1
    local id = nextMessageId
    local buttons = {}
    if not anonymous then buttons[#buttons + 1] = { title = t("COMPANY_MSG_CALL_BACK"), event = "tgiann-phone:companyCallBack", data = sender } end
    if point then buttons[#buttons + 1] = { title = t("COMPANY_MSG_WAYPOINT"), event = "tgiann-phone:companyWaypoint", data = point } end
    local from = anonymous and t("COMPANY_MSG_ANONYMOUS") or FormatPhoneNumber(sender)
    for _, target in ipairs(Calls.fixedLineSources(line, sender)) do
        AddPhoneNotification(target, {
            app = "messages",
            title = t("COMPANY_MSG_TITLE", line.label, from),
            message = text or t("COMPANY_MSG_LOCATION"),
            clickData = { company = { buttons = buttons } },
        })
    end
    TriggerEvent("tgiann-phone:newCompanyMessage", {
        id = id,
        company = company,
        sender = not anonymous and sender or nil,
        sentByEmployee = false,
        message = text or "",
        coords = point and vector2(point.x, point.y) or nil,
        anonymous = anonymous,
    })
    return id
end

---@param source number
---@param enabled boolean
function PhoneCompany.setCalls(source, enabled)
    Calls.lineCallsOff[source] = not enabled or nil
end

lib.callback.register("tgiann-phone:companyMessage",
    ---@param company any
    ---@param message any
    ---@param coords any
    ---@param anonymous any
    function(source, company, message, coords, anonymous)
        return PhoneCompany.send(source, company, message, coords, anonymous)
    end)

RegisterNetEvent("tgiann-phone:companyCalls",
    ---@param enabled any
    function(enabled)
        PhoneCompany.setCalls(source, enabled == true)
    end)

AddEventHandler("playerDropped", function()
    Calls.lineCallsOff[source] = nil
end)

Export("SendCompanyMessage", PhoneCompany.send)
Export("SetCompanyCalls", PhoneCompany.setCalls)
Export("GetCompanyCallsStatus",
    ---@param source any
    ---@return boolean
    function(source) return not Calls.lineCallsOff[source] end)
