tgiLibExports = exports["tgiann-lib"]
---@type PhoneConfig
config = tgiLibExports:getConfig()

config.langs = {}

-- Settings live in a few topic files next to this one:
--   config.lua           core, SIM cards
--   configApps.lua       which apps are on and pre-installed, your own custom apps, home screen widgets
--   configShop.lua       phone store (SIM cards and phones)
--   configAnimations.lua phone prop and hand animations
--   configServer.lua     SERVER ONLY: log webhooks, api keys, TURN relay secrets (photo and video storage: tgiann-media-lib)
--   apps/configCalls.lua key binds of voice and video calls (registered once at start)
-- Keys, TDrop, battery, tones, notifications, cell signal, billing and the other settings a server owner tunes are set in game:
-- /phoneadmin (the command is config.admin.command in tgiann-phone-lib/configs/config.lua)

config.debug = false             -- Prints debug logs to the console (F8/server)
config.devPanel = false          -- Shows a test panel next to the open phone (fake notifications, calls, pulse states...). For testing only, keep it off on a live server

config.emailDomain = "tgi.mail"  -- Domain part of phone account emails (players only type the name before the @)
config.usePhoneItem = true       -- true = players need a phone item and open the phone by using it, false = one phone per character (keybind only)
config.usePhoneAsMetadata = true -- Only matters when usePhoneItem is true. true = the phone account lives on the used item's metadata (phones are physical and tradable), false = the item is only required to open the phone, phone data stays on the character
config.phoneItemNames = {        -- Inventory item names that work as a phone when usePhoneItem is true (e.g. different phone models)
    "phone", "black_phone", "white_phone", "cream_phone", "mint_phone",
    "fuchsia_phone", "lightgreen_phone", "orange_phone", "rose_phone"
}
-- Phone number prefixes are set in the admin panel (/phoneadmin, Phone > Carrier)

-- SIM card system
---@type PhoneSimCardConfig
config.simCard = {
    active = true,    -- true = phone numbers live on SIM card items: a phone without a SIM has no number (calls/contacts do not work), false = every phone account gets a number automatically
    itemName = "sim", -- Inventory item used as a SIM card
}

-- Compatibility with scripts made for other phones
config.compat = {
    -- true = scripts made for lb-phone work with this phone (exports["lb-phone"], lb-phone events and state bags). The same exports and events always exist on this phone too (exports["tgiann-phone"], tgiann-phone: events).
    -- The provide 'lb-phone' line in fxmanifest.lua stays even when this is false: delete that line there if you also run the real lb-phone
    lbPhone = true,
}
-- built from config.tlua by cfx-lua-ls
