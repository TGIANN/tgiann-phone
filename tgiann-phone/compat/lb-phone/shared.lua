-- lb-phone named API: every lb-phone export and event also exists on this phone (exports["tgiann-phone"]:Name,
-- "tgiann-phone:<event>"). With config.compat.lbPhone on, the same calls answer as exports["lb-phone"] too and the
-- lb-phone events and state bags fire as well.

LbPhoneCompat = {
    active = config.compat ~= nil and config.compat.lbPhone == true,

    -- lb-phone app ids (lowercased) -> this phone's app ids. Apps missing here keep their lowercased lb-phone id.
    appIds = {
        phone = "phone",
        messages = "messages",
        notes = "notes",
        settings = "settings",
        photos = "gallery",
        camera = "camera",
        calculator = "calculator",
        appstore = "appmarket",
        mail = "mail",
        twitter = "kiwitter",
        birdy = "kiwitter",
        wallet = "bank",
        voicememo = "voice",
        contacts = "contacts",
        calendar = "calendar",
    } --[[@as table<string, string>]],

    -- This phone's app ids -> the lb-phone app id scripts expect back.
    lbAppIds = {
        phone = "Phone",
        messages = "Messages",
        notes = "Notes",
        settings = "Settings",
        gallery = "Photos",
        camera = "Camera",
        calculator = "Calculator",
        appmarket = "AppStore",
        mail = "Mail",
        kiwitter = "Twitter",
        bank = "Wallet",
        voice = "VoiceMemo",
    },

    -- Social media app names used by the lb-phone social exports ("birdy", "instapic"...) -> this phone's app ids.
    socialApps = {
        birdy = "kiwitter",
        twitter = "kiwitter",
    },
}

---`lbApp`: lb-phone app id ("Twitter", "Mail", "Photos"...).
---Returns `appId` (this phone's app id).
---@param lbApp any
---@return string
function LbPhoneCompat.toAppId(lbApp)
    if type(lbApp) ~= "string" or lbApp == "" then return "settings" end
    local key = lbApp:lower()
    return LbPhoneCompat.appIds[key] or key
end

---`appId`: this phone's app id.
---Returns `lbApp`.
---@param appId string
---@return string
function LbPhoneCompat.toLbAppId(appId)
    return LbPhoneCompat.lbAppIds[appId] or appId
end

---`app`: lb-phone social app name.
---Returns `appId` (nil when this phone has no such app).
---@param app any
---@return string?
function LbPhoneCompat.toSocialApp(app)
    if type(app) ~= "string" then return nil end
    return LbPhoneCompat.socialApps[app:lower()]
end

---Fixed line (configCalls.lua fixedLines) of an lb-phone company name: matched by job or label.
---@param company any
---@return PhoneFixedLine?
function LbPhoneCompat.fixedLine(company)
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

---Cell towers of /phoneadmin > Cell Signal as vector3s
---@return vector3[]
function LbPhoneCompat.cellTowers()
    ---@type vector3[]
    local list = {}
    for _, tower in pairs(AdminPanel.All("signalTowers")) do list[#list + 1] = vector3(tower.x, tower.y, tower.z) end
    return list
end

---Digits of a phone number ("(212) 345-6789" -> "2123456789").
---Returns `digits` (nil when nothing is left).
---@param number any
---@return string?
function LbPhoneCompat.digits(number)
    if type(number) == "number" then number = ("%d"):format(math.floor(number)) end
    if type(number) ~= "string" then return nil end
    local digits = number:gsub("%D", "")
    if digits == "" then return nil end
    return digits
end
