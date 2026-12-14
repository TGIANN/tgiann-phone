---@tlua nostrict
---The call audio needs the compatibility module inside pma-voice; tgiann-voice takes the call targets through its export.
local function running(name)
    local state = GetResourceState(name)
    return state == "started" or state == "starting"
end
-- a running voice wins; with neither running yet, an installed tgiann-voice is the one that will start
if running("tgiann-voice") or (not running("pma-voice") and GetResourceState("tgiann-voice") ~= "missing") then return end
local filePath = ("%s/client/module/tgiann_phone.lua"):format(GetResourcePath("pma-voice"))
local file = io.open(filePath, "r")
if not file then
    return tgiLib.SpamError("tgiann-phone: pma-voice/client/module/tgiann_phone.lua is missing, copy it from the phone's install folder (calls will have no audio)")
end
file:close()
-- built from checkPma.tlua by cfx-lua-ls
