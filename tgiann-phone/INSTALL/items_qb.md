-- tgiann-phone items for qb-core (add into qb-core/shared/items.lua)
-- Item names must match configs: config.phoneItemNames, config.simCard.itemName, config.billing.paperItem.itemName, config.billing.pos.itemName
-- Put your own <itemName>.png pictures into qb-inventory/html/images (the phone also reads them from config.itemImageUrl)

["phone"] = { name = "phone", label = "Phone", weight = 200, type = "item", image = "phone.png", unique = true, useable = true, shouldClose = true, combinable = nil, description = "Smartphone. Use it to open the phone" },
["sim"] = { name = "sim", label = "SIM Card", weight = 10, type = "item", image = "sim.png", unique = true, useable = false, shouldClose = true, combinable = nil, description = "SIM card with its own phone number. Insert it from the phone settings" },
["invoice"] = { name = "invoice", label = "Invoice", weight = 10, type = "item", image = "invoice.png", unique = true, useable = true, shouldClose = true, combinable = nil, description = "Printed invoice. Use it to read or pay it" },
["pos_terminal"] = { name = "pos_terminal", label = "POS Terminal", weight = 500, type = "item", image = "pos_terminal.png", unique = false, useable = true, shouldClose = true, combinable = nil, description = "Card terminal to charge nearby customers" },
["jammer"] = { name = "jammer", label = "Signal Jammer", weight = 1500, type = "item", image = "jammer.png", unique = false, useable = true, shouldClose = true, combinable = nil, description = "Put it down to cut phone and radio signal around it" },
