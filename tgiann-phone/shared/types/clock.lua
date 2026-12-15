---@class PhoneClockSound
---@field id string file name inside sounds/ without .ogg
---@field label string

---@class PhoneClockPresetConfig
---@field label string
---@field seconds number

---@class PhoneClockConfig
---@field snoozeMinutes number
---@field ringSeconds number
---@field maxAlarms number
---@field maxCities number
---@field maxPresets number
---@field sounds PhoneClockSound[]
---@field defaultCities { city: string }[]
---@field defaultPresets PhoneClockPresetConfig[]
-- built from clock.tlua by cfx-lua-ls
