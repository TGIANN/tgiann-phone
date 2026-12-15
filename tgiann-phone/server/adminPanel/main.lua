local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/adminPanel/main'] = __tlua_m; ---Kiwitter's moderation in the phone admin panel (/phoneadmin, run by tgiann-phone-lib): the social moderation tabs of
---the lib, with this resource's texts.
local PhoneLib = __tlua['tgiann-phone/server/phoneLib'].PhoneLib;

---Module texts of every language: the lang keys starting with one of the prefixes.
local function AdminTexts(...)
    return PhoneLib:Utils().adminTexts(config.langs, { ... })
end __tlua_m.AdminTexts = AdminTexts;

local definitions = {}

---Registers a social app's moderation now and again whenever tgiann-phone-lib (re)starts: the lib adds the report
---queue and account moderation to it.
local function RegisterPhoneSocialAdminModule(name, build)
    definitions[name] = { export = "RegisterSocialAdminModule", build = build }
    PhoneLib:RegisterSocialAdminModule(name, build())
end __tlua_m.RegisterPhoneSocialAdminModule = RegisterPhoneSocialAdminModule;

AddEventHandler("onResourceStart", function(resource)
    if resource ~= "tgiann-phone-lib" then return end
    for name, definition in pairs(definitions) do PhoneLib[definition.export](PhoneLib, name, definition.build()) end
end)
-- built from main.tlua by cfx-lua-ls
