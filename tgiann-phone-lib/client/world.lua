---Game world facts the phone pages show: weather with a believable temperature, the clock and where the player is.

local PEAK_HOUR = 15

---Daily mean temperature (°C) and day/night swing per GTA weather type.
---@type table<string, { mean: number, swing: number }>
local WEATHER_MODEL = {
    extrasunny = { mean = 29, swing = 7 },
    clear = { mean = 25, swing = 6 },
    neutral = { mean = 22, swing = 5 },
    clouds = { mean = 21, swing = 4 },
    clearing = { mean = 17, swing = 4 },
    overcast = { mean = 18, swing = 3 },
    smog = { mean = 24, swing = 4 },
    foggy = { mean = 15, swing = 3 },
    rain = { mean = 15, swing = 2 },
    thunder = { mean = 14, swing = 2 },
    rain_halloween = { mean = 11, swing = 2 },
    halloween = { mean = 12, swing = 4 },
    snowlight = { mean = 0, swing = 3 },
    snow = { mean = -2, swing = 2 },
    xmas = { mean = -3, swing = 2 },
    snow_halloween = { mean = -3, swing = 2 },
    blizzard = { mean = -7, swing = 1 },
}

---@type table<integer, string>
local WEATHER_BY_HASH = {}
for name in pairs(WEATHER_MODEL) do
    WEATHER_BY_HASH[joaat(name) & 0xFFFFFFFF] = name
end

---@return string
local function currentWeather()
    local _, _, transition = GetWeatherTypeTransition()
    local hash = transition > 0.5 and GetNextWeatherTypeHashName() or GetPrevWeatherTypeHashName()
    return WEATHER_BY_HASH[hash & 0xFFFFFFFF] or "clear"
end

---@param weather string
---@param hour number
---@param minute number
---@param unit "C"|"F"
---@return number
local function temperatureAt(weather, hour, minute, unit)
    local model = WEATHER_MODEL[weather]
    local celsius = model.mean + model.swing * math.cos((hour + minute / 60 - PEAK_HOUR) / 24 * 2 * math.pi)
    if unit == "F" then return math.floor(celsius * 9 / 5 + 32 + 0.5) end
    return math.floor(celsius + 0.5)
end

exports("GameWeather",
    ---@return { weather: string, temperature: number, unit: "C"|"F", hour: number, minute: number }
    function()
        local weather = currentWeather()
        local hour, minute = GetClockHours(), GetClockMinutes()
        local unit = config.weather.temperatureUnit == "F" and "F" or "C"
        return { weather = weather, temperature = temperatureAt(weather, hour, minute, unit), unit = unit, hour = hour, minute = minute }
    end)

exports("GameLocation",
    ---@return { street: string, zone: string }
    function()
        local coords = GetEntityCoords(cache.ped)
        local streetHash = GetStreetNameAtCoord(coords.x, coords.y, coords.z)
        return { street = GetStreetNameFromHashKey(streetHash), zone = GetFilenameForAudioConversation(GetNameOfZone(coords.x, coords.y, coords.z)) }
    end)
