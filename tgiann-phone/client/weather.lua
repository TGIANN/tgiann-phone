---@tlua nostrict
---Weather app: the game weather with the live wind, rain and snow.

RegisterNuiCallback("weatherGet", function(_, cb)
    local now = exports["tgiann-phone-lib"]:GameWeather()
    local toward = GetWindDirection()
    now.windSpeed = GetWindSpeed()
    now.windFrom = math.floor((math.deg(math.atan(toward.x, toward.y)) + 180) % 360)
    now.rain = GetRainLevel()
    now.snow = GetSnowLevel()
    cb(now)
end)
-- built from weather.tlua by cfx-lua-ls
