---@class PhoneHealthHeartRateConfig
---@field rest number
---@field vehicle number
---@field walk number
---@field run number
---@field sprint number
---@field swim number
---@field cycleBase number
---@field cyclePerMs number
---@field fatigue number
---@field injured number
---@field max number

---@class PhoneHealthGoals
---@field move number active kcal
---@field exercise number minutes
---@field stand number hours
---@field steps number

---@class PhoneHealthConfig
---@field flushSeconds number
---@field strideWalk number
---@field strideRun number
---@field bodyWeight number
---@field heartRate PhoneHealthHeartRateConfig
---@field goals PhoneHealthGoals
---@field keepDays number
---@field leaderboardSize number

---A day of the Health app as the UI reads it (hours only for today).

















---One hour of today: steps, kcal and the heart rate min / max / sum / sample count.
























---What the client counted since its last upload (added to the server's data on the client).
















-- built from health.tlua by cfx-lua-ls
