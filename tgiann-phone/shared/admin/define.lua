-- Hands the topic files (shared/admin/*.lua) to the admin lib. No command of its own: the tabs join tgiann-phone-lib's
-- panel (/phoneadmin, config.admin.command of tgiann-phone-lib). Loaded last.
local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

table.sort(PhoneAdmin.tabs, function(a, b) return a.order < b.order end)
local tabs = {}
for i, entry in ipairs(PhoneAdmin.tabs) do tabs[i] = entry.tab end

AdminPanel.Define({
    version = 1,
    title = "UI_ADMIN_MODULE_PHONE",
    icon = "mobile-screen",
    host = "tgiann-phone-lib",
    files = PhoneAdmin.files,
    options = PhoneAdmin.options,
    tabs = tabs,
})

-- built from define.tlua by cfx-lua-ls
