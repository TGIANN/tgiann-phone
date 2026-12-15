-- lb-phone's ToggleFlashlight / GetFlashlight on tgiann-phone's flashlight (client/exports/flashlight.lua).
-- It uses the same replicated "flashlight" player state bag lb-phone does.
local LbPhoneClient = __tlua['tgiann-phone/compat/lb-phone/client'].LbPhoneClient;
local FlashlightExports = __tlua['tgiann-phone/client/exports/flashlight'].FlashlightExports;

LbPhoneClient.export("ToggleFlashlight", FlashlightExports.setPhoneFlashlight)
LbPhoneClient.export("GetFlashlight", FlashlightExports.isPhoneFlashlightOn)
-- built from client_flashlight.tlua by cfx-lua-ls
