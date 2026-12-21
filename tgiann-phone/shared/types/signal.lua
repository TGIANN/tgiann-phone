---A special number that rings every online phone of a job.
---Cell tower, a record of data/signalTowers.json (key = its number; admin panel map)
---@class (exact) PhoneSignalTowerRow
---@field label string named after its street unless the admin typed one
---@field customLabel boolean the admin typed the label (moving keeps it)
---@field x number
---@field y number
---@field z number
---@field fullRange number meters with full bars
---@field maxRange number meters where the signal is gone

---Dead zone, a record of data/signalZones.json: "sphere" = inside radius of x/y/z, "mlo" = inside the interior whose origin is x/y/z
---@class (exact) PhoneSignalZoneRow
---@field label string
---@field customLabel boolean
---@field type "sphere"|"mlo"
---@field x number
---@field y number
---@field z number
---@field radius? number sphere only
---@field penalty number bars taken away (4 = no service)

---@class (exact) PhoneSignalSettings
---@field interiorPenalty number bars taken away inside any interior
---@field fullRange number full range of new towers
---@field maxRange number max range of new towers

---@class (exact) PhoneSignalConfig
---@field active boolean
---@field checkInterval number

---An admin signal tool answer: msgKey is the lang key of the toast.
---@class (exact) PhoneAdminSignalResult
---@field ok boolean
---@field msgKey? string
---@field key? string
---@field same? boolean
