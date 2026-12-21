-- Other players draw the phone flashlight from the "flashlight" player bag (client/exports/flashlight.lua); only the server writes it.

local SWITCH_ONS = 6
local WINDOW_MS = 2000

---}> source -> switch-ons in the current window.
---@type table<number, { count: number, ends: number }>
local windows = {}

---@param src number
---@return boolean
local function allowOn(src)
    local now = GetGameTimer()
    local w = windows[src]
    if not w or now >= w.ends then
        windows[src] = { count = 1, ends = now + WINDOW_MS }
        return true
    end
    if w.count >= SWITCH_ONS then return false end
    w.count = w.count + 1
    return true
end

RegisterNetEvent("tgiann-phone:server:setFlashlight",
    ---@param on any
    function(on)
        local src = source
        local state = Player(src).state
        if on ~= true then
            -- switching off is always taken, so a limited switch-on never leaves the light on
            if state.flashlight then state:set("flashlight", false, true) end
            return
        end
        if not state.flashlight and allowOn(src) then state:set("flashlight", true, true) end
    end)

AddEventHandler("playerDropped", function()
    windows[source] = nil
end)

AddEventHandler("onResourceStop", function(resource)
    if resource ~= cache.resource then return end
    local players = GetPlayers()
    for i = 1, #players do
        local state = Player(players[i]).state
        if state.flashlight then state:set("flashlight", false, true) end
    end
end)
