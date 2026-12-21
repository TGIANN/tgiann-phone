---@class (exact) PhoneConfigInfo
---@field framework "qbox"|"qb"|"esx"
---@field debug boolean
---@field emailDomain string
---@field phoneItem { required: boolean, names: string[], unique: boolean } unique = every phone item carries its own data
---@field numberPrefixes string[]

---@class (exact) PhoneContactInput
---@field name string shown name (the number when empty)
---@field number string|number
---@field avatarUrl? string
---@field email? string
---@field notes? string

---@class (exact) PhoneSmsData
---@field body? string
---@field media? string[] image URLs
---@field conversationId? number send into this conversation instead of the one between the two numbers

---@class (exact) PhoneSmsResult
---@field conversationId number
---@field messageId number

---@class (exact) PhoneStartCallOptions
---@field callerNumber? string|number number shown to the callee (defaults to the caller's own number)
---@field hideNumber? boolean
---@field requirePhone? boolean false = the caller does not need a phone of their own (needs callerNumber)
---@field line? string job or label of a fixed line (config.calls.fixedLines) to call instead of a number
---@field video? boolean

---@class (exact) PhoneCallInfoParticipant
---@field number string
---@field source? number
---@field state PhoneCallParticipantState
---@field muted boolean
---@field speaker boolean

---@class (exact) PhoneCallInfo
---@field id number
---@field status PhoneCallStatus
---@field video boolean
---@field hideNumber boolean
---@field startedAt number epoch ms
---@field answeredAt? number epoch ms
---@field line? { label: string, jobs: string[] } fixed line the call was placed to
---@field caller { number: string, source?: number }
---@field callee { number?: string, source?: number } first participant that is not the caller (whoever answered, for fixed lines)
---@field participants PhoneCallInfoParticipant[]

---@class (exact) KiwitterProfileInfo
---@field id number
---@field handle string
---@field displayName string
---@field avatarUrl? string
---@field verified boolean
---@field premium boolean
---@field badges SocialBadge[] held badges, government > business > verified > premium
---@field badge? SocialBadge the one shown next to the name

---@class (exact) PhoneMailInput
---@field to string address, or a phone number (sent to that phone's email)
---@field from? string sender address, or the sender name for script mail
---@field subject? string
---@field message? string
---@field attachments? string[] image URLs
---@field actions? MailAction[]

-- Client exports (client/exports)

---@class (exact) PhoneMenuButton
---@field title string
---@field color? "red"|"blue"
---@field disabled? boolean
---@field bold? boolean
---@field onSelect? fun() called when the player presses the button

---@class (exact) PhonePopUpInput
---@field placeholder? string
---@field value? string
---@field type? "text"|"password"|"number"
---@field minCharacters? number
---@field maxCharacters? number
---@field onChange? fun(value: string) called with the typed value when a button is pressed

---@class (exact) PhonePopUp
---@field title string
---@field description? string
---@field vertical? boolean buttons stacked instead of side by side
---@field inputs? PhonePopUpInput[] up to 3
---@field buttons PhoneMenuButton[] up to 8

---@class (exact) PhoneContextMenu
---@field title? string
---@field buttons PhoneMenuButton[] up to 8

-- lb-phone compatibility (compat/lb-phone)
