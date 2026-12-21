---SIM card system (configs/config.lua).
---@class (exact) PhoneSimCardConfig
---@field active boolean true = numbers live on SIM card items, no SIM means no number
---@field itemName string inventory item used as a SIM card

---Phone store (configs/configShop.lua).
---@class (exact) PhoneShopConfig
---@field active boolean
---@field simPrice number price of a new SIM card
---@field simReplacePrice number price of replacing a lost SIM (same number, older copies stop working)
---@field phones PhoneShopPhone[] phone models sold in the store
---@field interact { maxDistance: number, pressDistance: number }
---@field blip { active: boolean, sprite: number, color: number, scale: number }

---@class (exact) PhoneShopPhone
---@field itemName string inventory item given on purchase
---@field price number
---@field label? string filled on the client from the inventory item list

---A store of the admin panel (data/shopLocations.json).
---@class (exact) PhoneShopLocation
---@field name? table<string, string>|string blip name per language
---@field ped { model: string, coord: { x: number, y: number, z: number, w: number }, idle?: table } clerk (AdminPanel.Ped)

---A registered phone number (tgiann_phone_numbers).
---@class (exact) PhoneNumberInfo
---@field number string
---@field ownerCitizenid? string character that bought or first activated the SIM
---@field ownerName? string character name at purchase
---@field purchasedAt? number epoch ms of the purchase / first activation
---@field holderCitizenid? string character whose phone last used the number
---@field holderName? string phone profile name of that character (character name when the profile has none)
---@field lastUsedAt? number epoch ms the number was last used
---@field generation number current SIM generation, older SIM copies are disabled

---A SIM card the store lists for its owner.
---@class (exact) PhoneShopSim
---@field number string
---@field generation number
---@field inUse boolean an online phone runs this SIM right now
---@field holderName? string who used the SIM last (phone profile name)
---@field lastUsedAt? number epoch ms

---Store snapshot sent to the NUI when the store opens.
---@class (exact) PhoneShopData
---@field ok boolean
---@field money { cash: number, bank: number } player balances
---@field simEnabled boolean SIM cards are sold (config.simCard.active)
---@field simPrice number
---@field simReplacePrice number
---@field phones PhoneShopPhone[]
---@field sims PhoneShopSim[]

---@class (exact) PhoneShopResult : PhoneOkResult
---@field bought? integer
---@field numbers? string[]
---@field data? PhoneShopData
