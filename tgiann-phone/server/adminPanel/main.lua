---Kiwitter's moderation in the phone admin panel (/phoneadmin, run by tgiann-phone-lib): the social moderation tabs of
---the lib, with this resource's texts.

---Module texts of every language: the lang keys starting with one of the prefixes.
---@param ... string
---@return table<string, table<string, string>>
function AdminTexts(...)
    return PhoneLib:Utils().adminTexts(config.langs, { ... })
end

---@type table<string, { export: string, build: fun(): table }>
local definitions = {}

---Registers a social app's moderation now and again whenever tgiann-phone-lib (re)starts: the lib adds the report
---queue and account moderation to it.
---@param name string
---@param build fun(): PhoneSocialAdminModule
function RegisterPhoneSocialAdminModule(name, build)
    definitions[name] = { export = "RegisterSocialAdminModule", build = build }
    PhoneLib:RegisterSocialAdminModule(name, build())
end

AddEventHandler("onResourceStart", function(resource)
    if resource ~= "tgiann-phone-lib" then return end
    for name, definition in pairs(definitions) do PhoneLib[definition.export](PhoneLib, name, definition.build()) end
end)
