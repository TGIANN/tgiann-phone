-- lb-phone's ToggleFlashlight / GetFlashlight on tgiann-phone's flashlight (client/exports/flashlight.lua).
-- It uses the same replicated "flashlight" player state bag lb-phone does.

LbPhoneClient.export("ToggleFlashlight", FlashlightExports.setPhoneFlashlight)
LbPhoneClient.export("GetFlashlight", FlashlightExports.isPhoneFlashlightOn)
