---@class (exact) UiLoadData
---@field moneyLocale string tgiann-lib config.locale.moneyLocale
---@field moneyCurrency string tgiann-lib config.locale.moneyCurrency
---@field moneyDecimals integer tgiann-lib config.locale.moneyDecimals
---@field lang table<string, string>
---@field currentLang string
---@field languages string[]
---@field emailDomain string
---@field ringtones { id: string, label: string }[]
---@field textTones { id: string, label: string }[]
---@field version string
---@field simOperator string
---@field simEnabled boolean config.simCard.active
---@field devPanel boolean config.devPanel
---@field avatarUrlBlacklist string[]
---@field fixedLines { number: string, label: string }[] fixed lines pinned in the contacts list
---@field voiceMaxSeconds number config.voiceRecorder.maxSeconds
---@field videoCalls { active: boolean, maxParticipants: number, effects: { active: boolean, fps: number }, quality: { width: number, height: number, fps: number, maxBitrate: number } }
---@field itemImageUrl string picture folder of tgiann-lib config.itemImages
---@field unavailableApps string[] app ids turned off in the admin panel
---@field appConfig table<string, PhoneAppUiConfig> built-in app settings from the admin panel
---@field callSounds PhoneCallSoundsUi config.calls.sounds, validated
---@field numberMinLength integer config.numberMinLength, the shortest number the phone accepts
---@field lineInbox { number: string, label: string }|false the job's messages line, false without one
---@field showPhoneNearby { active: boolean, debug: boolean }
---@field locationSharing boolean

---@alias PhoneSessionStatus "setup"|"locked"|"ready"

---@class (exact) PhoneDeviceData
---@field id? number account id (nil = no account on this phone, only its SIM / uid)
---@field number? string phone number (nil when the SIM card system is active, the number lives on the SIM)
---@field device? number device counter value this phone was bound with
---@field sim? string number of the SIM card currently inserted in this phone
---@field simGen? number generation of the inserted SIM card (a replaced SIM leaves older copies disabled)
---@field uid? string stable physical-phone id (item metadata mode) — "Phone" contacts live on it

---A phone item found in the inventory.
---@class (exact) PhoneItemRef
---@field name string
---@field slot? number
---@field info table item metadata

---@class (exact) PhoneSetupAccountRequest
---@field mode "register"|"login"
---@field email string
---@field password string

---@class (exact) PhoneSetupCompleteRequest
---@field pin string|nil nil = no passcode
---@field theme "dark"|"light"
---@field lockScreens? table[] lock screens: wallpaper, paired home screen, clock style, widget ids
---@field lockScreenId? string the active lock screen
---@field hideNotifContentOnLock boolean
---@field motionLevel "full"|"reduced"|"off"
---@field glassQuality? "auto"|"high"|"low"|"off"

---Sign In Again / Erase Phone on a locked phone.
---@class (exact) PhoneDevicePasswordRequest
---@field password string

---NUI "phoneState" payload. setup carries only the status, locked adds lockedBy + hasSim,
---ready carries the whole account (email, phoneNumber, sim, settings, notifications, contacts...).
---@class (exact) PhoneStatePayload
---@field status PhoneSessionStatus
---@field lockedBy? string locked: email of the account signed in on this phone
---@field hasSim? boolean locked: a SIM card is in the phone (Eject SIM is offered)
---@field setupDone? boolean ready: false = the setup wizard continues after the account step
---@field itemName? string inventory name of the phone item in use (hand prop model)
---@field appInstalls? table<string, boolean> ready: the account's installed market apps

---@class (exact) PhoneActionResult
---@field ok boolean
---@field error? string lang key
---@field state? PhoneStatePayload

---Server-only Discord log webhooks (configs/configServer.lua), "" turns a log off.
---@class (exact) PhoneWebhooksConfig
---@field kiwitterFeed? string public Kiwitter showcase channel, "" turns it off

---@class (exact) PhoneBatteryConfig
---@field active boolean
---@field drain { idle: number, open: number, call: number } percent per minute
---@field charge number percent per minute while charging
---@field lowWarning number[]
---@field powerbank { active: boolean, item: string, minutes: number, consume: boolean }

---A callback answer: ok, or the lang key of what went wrong.
---@class (exact) PhoneOkResult
---@field ok boolean
---@field error? string
