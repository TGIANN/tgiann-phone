-- tgiann-phone items for ox_inventory (add into ox_inventory/data/items.lua)
-- Item names must match configs: config.phoneItemNames, config.simCard.itemName, config.billing.paperItem.itemName, config.billing.pos.itemName
-- Put your own <itemName>.png pictures into ox_inventory/web/images (the phone also reads them from config.itemImageUrl)
-- Phone, SIM and invoice keep their data in item metadata, so they must not stack

['phone'] = {
    label = 'Phone',
    weight = 200,
    stack = false,
    close = true,
    consume = 0,
    description = 'Smartphone. Use it to open the phone',
},
['sim'] = {
    label = 'SIM Card',
    weight = 10,
    stack = false,
    close = true,
    description = 'SIM card with its own phone number. Insert it from the phone settings',
},
['invoice'] = {
    label = 'Invoice',
    weight = 10,
    stack = false,
    close = true,
    consume = 0,
    description = 'Printed invoice. Use it to read or pay it',
},
['pos_terminal'] = {
    label = 'POS Terminal',
    weight = 500,
    stack = true,
    close = true,
    consume = 0,
    description = 'Card terminal to charge nearby customers',
},
-- Signal jammer: put down, phones and radios around it lose their signal (settings: /phoneadmin > Signal)
['jammer'] = {
    label = 'Signal Jammer',
    weight = 1500,
    stack = true,
    close = true,
    consume = 0,
    description = 'Put it down to cut phone and radio signal around it',
},
