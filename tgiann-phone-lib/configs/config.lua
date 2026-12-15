tgiLibExports = exports["tgiann-lib"]
---@type PhoneLibConfig
config = tgiLibExports:getConfig()

config.langs = {}

-- This resource runs the shared services of tgiann-phone and tgiann-phone-apps (messages, social apps, payments)
-- and the phone admin panel (/phoneadmin). Start it before tgiann-phone and tgiann-phone-apps.
-- Language comes from the tgiann-lib config
-- Camera, weather, verification codes and auto moderation are set in the admin panel (/phoneadmin, saved to data/*.json)

-- Phone admin panel
config.admin = {
    command = "phoneadmin", -- Chat command that opens the panel. Who may open it: Editable.isAdmin (server/editable.lua)
}
-- built from config.tlua by cfx-lua-ls
