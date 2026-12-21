---Drag-to-look outside the open phone (configs/config.lua).
---@class (exact) PhoneLookWhileOpenConfig
---@field active boolean
---@field sensitivity number drag speed multiplier
---@field invertY boolean dragging up looks down
---@field holdToLook PhoneLookHoldConfig

---Hold a key while the phone is open: the mouse turns the camera instead of moving the cursor.
---@class (exact) PhoneLookHoldConfig
---@field active boolean
---@field key string default key mapping (keyboard), players can rebind it

---Dead / downed player rules (configs/config.lua).
---Weapon in hand rules (admin panel, Phone > Defaults).
---@class (exact) PhoneWeaponsConfig
---@field blockArmed boolean the phone can not be opened or lifted with a weapon in hand; drawing one closes it
---@field holster boolean opening the phone puts the weapon in hand away (tgiLib.HolsterWeapon), when not blocked

---@class (exact) PhoneDeadConfig
---@field blockPhone boolean the phone can not be opened or lifted while dead
---@field endCallsOnDeath boolean dying hangs up / declines the current call
---@field blockAnswer boolean incoming calls can not be answered while dead

---Phone in hand prop and animations (configs/configAnimations.lua).
---@class (exact) PhoneAnimationsConfig
---@field active boolean
---@field inVehicle boolean false = no prop and no animation in vehicles
---@field blend number TaskPlayAnim blend speed
---@field checkInterval number ms between pose checks while the phone is in use
---@field prop PhoneAnimPropConfig
---@field dicts PhoneAnimDicts
---@field text PhoneAnimPoseConfig
---@field typing PhoneAnimPoseConfig
---@field call PhoneAnimPoseConfig
---@field speaker PhoneAnimPoseConfig
---@field selfie PhoneAnimSelfieConfig
---@field photo PhoneAnimPoseConfig
---@field landscape PhoneAnimPoseConfig
---@field hideWhen PhoneAnimHideConfig

---@class (exact) PhoneAnimPropConfig
---@field active boolean
---@field model string
---@field bone number
---@field offset vector3
---@field rotation vector3
---@field openModel? string model while the phone is unfolded
---@field openOffset vector3
---@field openRotation vector3
---@field stickOffset? vector3 the selfie stick in the hand, on the same bone
---@field stickRotation? vector3
---@field itemModels { item: string, model: string }[] phone items with their own prop model

---@class (exact) PhoneAnimDicts
---@field onFoot string
---@field female? string
---@field stealth? string
---@field firstPerson? string
---@field driver? string
---@field driverFirstPerson? string
---@field passenger? string

---One pose. Clips play from the situation's set in dicts; dict = one fixed set, or extra sets per situation
---searched before dicts. false = no clip for that step.
---@class (exact) PhoneAnimPoseConfig
---@field dict? string|table<string, string>
---@field base? string looped pose
---@field enter? string|false from nothing
---@field exit? string|false back to nothing
---@field fromText? string|false from the reading pose
---@field toText? string|false back to the reading pose

---The selfie pose plays from one fixed set (the panel requires its name).
---@class (exact) PhoneAnimSelfieConfig : PhoneAnimPoseConfig
---@field dict string

---@class (exact) PhoneAnimHideConfig
---@field swimming boolean
---@field ragdoll boolean
---@field falling boolean
---@field cuffed boolean
---@field aiming boolean
---@field scenario boolean
---@field vehicleClasses number[]

---@alias PhoneAnimState "none"|"text"|"typing"|"speaker"|"call"|"selfie"|"stick"|"photo"|"landscape"
