local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/compat/lb-phone/shared'] = __tlua_m; -- lb-phone named API: every lb-phone export and event also exists on this phone (exports["tgiann-phone"]:Name,
-- "tgiann-phone:<event>"). With config.compat.lbPhone on, the same calls answer as exports["lb-phone"] too and the
-- lb-phone events and state bags fire as well.

local LbPhoneCompat = {} __tlua_m.LbPhoneCompat = LbPhoneCompat;
LbPhoneCompat.active = config.compat ~= nil and config.compat.lbPhone == true

-- lb-phone app ids (lowercased) -> this phone's app ids. Apps missing here keep their lowercased lb-phone id.
---@type table<string, string>
LbPhoneCompat.appIds = {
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
}

-- This phone's app ids -> the lb-phone app id scripts expect back.
LbPhoneCompat.lbAppIds = {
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
}

-- Social media app names used by the lb-phone social exports ("birdy", "instapic"...) -> this phone's app ids.
LbPhoneCompat.socialApps = {
    birdy = "kiwitter",
    twitter = "kiwitter",
}

---@param lbApp any lb-phone app id ("Twitter", "Mail", "Photos"...)
---@return string appId this phone's app id
function LbPhoneCompat.toAppId(lbApp)
    if type(lbApp) ~= "string" or lbApp == "" then return "settings" end
    local key = lbApp:lower()
    return LbPhoneCompat.appIds[key] or key
end

---@param appId string this phone's app id
---@return string lbApp
function LbPhoneCompat.toLbAppId(appId)
    return LbPhoneCompat.lbAppIds[appId] or appId
end

---@param app any lb-phone social app name
---@return string? appId nil when this phone has no such app
function LbPhoneCompat.toSocialApp(app)
    if type(app) ~= "string" then return nil end
    return LbPhoneCompat.socialApps[app:lower()]
end

---Fixed line (configCalls.lua fixedLines) of an lb-phone company name: matched by job or label.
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
function LbPhoneCompat.cellTowers()
    local list = {}
    for _, tower in pairs(AdminPanel.All("signalTowers")) do list[#list + 1] = vector3(tower.x, tower.y, tower.z) end
    return list
end

---Digits of a phone number ("(212) 345-6789" -> "2123456789").
---@return string? digits nil when nothing is left
function LbPhoneCompat.digits(number)
    if type(number) == "number" then number = ("%d"):format(math.floor(number)) end
    if type(number) ~= "string" then return nil end
    local digits = number:gsub("%D", "")
    if digits == "" then return nil end
    return digits
end
-- built from shared.tlua by cfx-lua-ls
