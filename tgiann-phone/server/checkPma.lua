---The call audio needs the compatibility module inside pma-voice.
local filePath = ("%s/client/module/tgiann_phone.lua"):format(GetResourcePath("pma-voice"))
local file = io.open(filePath, "r")
if not file then
    return tgiCore.SpamError("tgiann-phone: pma-voice/client/module/tgiann_phone.lua is missing, copy it from the phone's install folder (calls will have no audio)")
end
file:close()
