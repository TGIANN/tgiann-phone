PhoneApps = {
    CORE = { phone = true, settings = true, appmarket = true, mail = true },

    SYSTEM = { phone = true, settings = true, appmarket = true, mail = true, messages = true, contacts = true, camera = true, gallery = true },

    BUILTIN = {
        "phone", "messages", "voice", "contacts", "appmarket", "notes", "gallery", "camera",
        "settings", "calendar", "mail", "bank", "billing", "kiwitter", "calculator", "maps", "garage", "clock", "weather",
        "health",
    },

    META = {
        phone = { category = "communication", size = 18420, developer = "TGIANN", addedAt = 1756684800000 },
        messages = { category = "communication", size = 24310, developer = "TGIANN", addedAt = 1756684800000 },
        voice = { category = "utilities", size = 9870, developer = "TGIANN", addedAt = 1760486400000 },
        contacts = { category = "communication", size = 7650, developer = "TGIANN", addedAt = 1756684800000 },
        appmarket = { category = "utilities", size = 31240, developer = "TGIANN", addedAt = 1756684800000 },
        notes = { category = "productivity", size = 12580, developer = "TGIANN", addedAt = 1756684800000 },
        gallery = { category = "photo", size = 28760, developer = "TGIANN", addedAt = 1756684800000 },
        camera = { category = "photo", size = 35120, developer = "TGIANN", addedAt = 1756684800000 },
        settings = { category = "utilities", size = 15940, developer = "TGIANN", addedAt = 1756684800000 },
        calendar = { category = "productivity", size = 14230, developer = "TGIANN", addedAt = 1776643200000 },
        mail = { category = "productivity", size = 21470, developer = "TGIANN", addedAt = 1770681600000 },
        bank = { category = "finance", size = 38650, developer = "TGIANN", addedAt = 1781481600000 },
        billing = { category = "finance", size = 19320, developer = "TGIANN", addedAt = 1785542400000 },
        kiwitter = { category = "social", ageRating = 12, size = 59812, developer = "TGIANN", addedAt = 1788220800000 },
        calculator = { category = "utilities", size = 4380, developer = "TGIANN", addedAt = 1756684800000 },
        maps = { category = "travel", size = 48210, developer = "TGIANN", addedAt = 1790380800000 },
        garage = { category = "travel", size = 36000, developer = "TGIANN", addedAt = 1790380800000 },
        clock = { category = "utilities", size = 11240, developer = "TGIANN", addedAt = 1790899200000 },
        weather = { category = "utilities", size = 6420, developer = "TGIANN", addedAt = 1791331200000 },
        health = { category = "health", size = 22840, developer = "TGIANN", addedAt = 1792540800000 },
    } --[[@as table<string, PhoneAppMeta>]],
}

---@param list string[]?
---@param id string
---@return boolean
local function listed(list, id)
    if type(list) ~= "table" then return false end
    for i = 1, #list do
        if list[i] == id then return true end
    end
    return false
end

---Turned off in the admin panel (Apps tab). Custom app ids are always on.
---@param id string
---@return boolean
function PhoneApps.isEnabled(id)
    if PhoneApps.CORE[id] then return true end
    return not listed(config.disabledApps, id)
end

---@param id string
---@return boolean
function PhoneApps.isDefaultInstalled(id)
    if PhoneApps.SYSTEM[id] then return true end
    return not listed(config.marketOnlyApps, id)
end
