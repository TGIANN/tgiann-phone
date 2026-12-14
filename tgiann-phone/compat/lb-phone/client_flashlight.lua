-- lb-phone's ToggleFlashlight / GetFlashlight on tgiann-phone's flashlight (client/exports/flashlight.lua).
-- It uses the same replicated "flashlight" player state bag lb-phone does.

LbPhoneCompat.export("ToggleFlashlight", PhoneExports.setPhoneFlashlight)
LbPhoneCompat.export("GetFlashlight", PhoneExports.isPhoneFlashlightOn)
-- built from client_flashlight.tlua by cfx-lua-ls
