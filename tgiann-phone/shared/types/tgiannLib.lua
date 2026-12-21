---tgiann-lib exports this resource calls whose code carries no types: what they give, as far as this resource reads it.

---A business of tgiann-lib's playerOwnable (GetControlPanelData).
---@class (exact) TgiLibControlPanel
---@field keyName string
---@field isBought boolean
---@field owner? string
---@field ownerResource? string
---@field employeeList? { id: number, citizenId: string, name?: string }[]
---@field tgiannShopData? { name?: string|table<string, string> } shop name, one text or per language

---@export tgiann-lib.GetControlPanelData fun(keyName: string):TgiLibControlPanel?
