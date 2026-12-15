-- Built-in apps (data/apps.json): which ones the server turns off and which ones new phones do not get on the home
-- screen. Read where an app is used (PhoneApps.isEnabled), so an edit works at once; the UI gets the new lists.
local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;
local AdminLive = __tlua['tgiann-phone/shared/admin/live'].AdminLive;

local turnOff, marketOnly, turnOffIds, marketOnlyIds = {}, {}, {}, {}
for _, id in ipairs(PhoneApps.BUILTIN) do
    local option = { value = id, label = "UI_APP_" .. id:upper() }
    if not PhoneApps.CORE[id] then
        turnOff[#turnOff + 1] = option
        turnOffIds[#turnOffIds + 1] = id
    end
    if not PhoneApps.SYSTEM[id] then
        marketOnly[#marketOnly + 1] = option
        marketOnlyIds[#marketOnlyIds + 1] = id
    end
end
PhoneAdmin.options.appsTurnOff = turnOff
PhoneAdmin.options.appsMarketOnly = marketOnly

PhoneAdmin.files.apps = {
    kind = "settings",
    path = "data/apps.json",
    sync = "all",
    defaults = {
        disabledApps = {},
        marketOnlyApps = {},
    },
    sections = {
        disabledApps = { type = "list", max = #turnOffIds, of = { type = "enum", values = turnOffIds } },
        marketOnlyApps = { type = "list", max = #marketOnlyIds, of = { type = "enum", values = marketOnlyIds } },
    },
}

AdminLive.live("apps")

PhoneAdmin.tab(2, {
    id = "apps",
    file = "apps",
    icon = "table-cells",
    label = "UI_ADMIN_MODULE_APPS",
    desc = "UI_ADMIN_MODULE_APPS_DESC",
    cards = {
        { icon = "ban", title = "UI_ADMIN_APPS_OFF", desc = "UI_ADMIN_APPS_OFF_DESC", fields = {
            { widget = "checklist", path = "disabledApps", source = "options:appsTurnOff", label = "UI_ADMIN_APPS_OFF_LIST", hint = "UI_ADMIN_APPS_OFF_HINT" },
        } },
        { icon = "store", title = "UI_ADMIN_APPS_MARKET", desc = "UI_ADMIN_APPS_MARKET_DESC", fields = {
            { widget = "checklist", path = "marketOnlyApps", source = "options:appsMarketOnly", label = "UI_ADMIN_APPS_MARKET_LIST", hint = "UI_ADMIN_APPS_MARKET_HINT" },
        } },
    },
})
-- built from apps.tlua by cfx-lua-ls
