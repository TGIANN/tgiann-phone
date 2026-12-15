local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/homeWidgets'] = __tlua_m; ---Home screen widget feed: game weather and clock pushed to the UI while the phone is open.
local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local HomeWidgets = {} __tlua_m.HomeWidgets = HomeWidgets;

local REFRESH_MS = 30000
local CHECK_MS = 500
local feedId = 0

local function sendWeather()
    UiUtility.sendNuiMessage("homeWeather", exports["tgiann-phone-lib"]:GameWeather())
end

---Starts the feed for this phone open; the loop ends as soon as the phone closes.
function HomeWidgets.start()
    feedId = feedId + 1
    local id = feedId
    CreateThread(function()
        while Phone.isOpen and id == feedId do
            sendWeather()
            local nextAt = GetGameTimer() + REFRESH_MS
            while Phone.isOpen and id == feedId and GetGameTimer() < nextAt do
                Wait(CHECK_MS)
            end
        end
    end)
end
-- built from homeWidgets.tlua by cfx-lua-ls
