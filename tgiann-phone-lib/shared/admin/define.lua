-- The phone admin panel (/phoneadmin, tgiann-lib admin lib). This lib runs it: tgiann-phone and tgiann-phone-apps
-- show their tabs in it (their schema has host = "tgiann-phone-lib"), so it opens on servers with only one of them.
-- The command is config.admin.command (configs/config.lua). Loaded last of the admin files.
local PhoneLibPanel = __tlua['tgiann-phone-lib/shared/admin/settings'].PhoneLibPanel;

AdminPanel.Define({
    version = 1,
    title = "UI_ADMIN_TITLE",
    icon = "mobile-screen",
    command = config.admin.command,
    commandHelp = "ADMIN_COMMAND_HELP",
    -- open to everyone: Editable.isAdmin decides (server/admin/main.lua sets AdminPanel.IsAdmin)
    restricted = false,
    files = PhoneLibPanel.files,
    options = PhoneLibPanel.options,
    tabs = PhoneLibPanel.tabs,
})
-- built from define.tlua by cfx-lua-ls
