---@class UiLoadData
---@field moneyLocale string tgiann-lib config.locale.moneyLocale
---@field moneyCurrency string tgiann-lib config.locale.moneyCurrency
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

---@alias PhoneSessionStatus "setup"|"locked"|"ready"

---Phone settings in configs/config.lua.
---@class PhoneMainConfig
---@field emailDomain string domain part of phone account emails
---@field usePhoneItem boolean players need a phone item to open the phone
---@field usePhoneAsMetadata boolean with usePhoneItem: the account lives on the item's metadata
---@field phoneItemNames string[] inventory items that work as a phone
---@field phoneNumberPrefixes string[] generated numbers start with one of these
---@field numberMinLength integer shortest phone number the phone accepts (admin panel, 1-15)

---@class PhoneDeviceData
---@field id? number account id (nil = no account on this phone, only its SIM / uid)
---@field number? string phone number (nil when the SIM card system is active, the number lives on the SIM)
---@field device? number device counter value this phone was bound with
---@field sim? string number of the SIM card currently inserted in this phone
---@field simGen? number generation of the inserted SIM card (a replaced SIM leaves older copies disabled)
---@field uid? string stable physical-phone id (item metadata mode) — "Phone" contacts live on it

---A phone item found in the inventory.
---@class PhoneItemRef
---@field name string
---@field slot? number
---@field info table item metadata

---@class PhoneSetupAccountRequest
---@field mode "register"|"login"
---@field email string
---@field password string

---@class PhoneSetupCompleteRequest
---@field pin string|nil nil = no passcode
---@field theme "dark"|"light"
---@field lockScreens? table[] lock screens: wallpaper, paired home screen, clock style, widget ids
---@field lockScreenId? string the active lock screen
---@field hideNotifContentOnLock boolean
---@field motionLevel "full"|"reduced"|"off"
---@field glassQuality? "auto"|"high"|"low"|"off"

---Sign In Again / Erase Phone on a locked phone.
---@class PhoneDevicePasswordRequest
---@field password string

---NUI "phoneState" payload. setup carries only the status, locked adds lockedBy + hasSim,
---ready carries the whole account (email, phoneNumber, sim, settings, notifications, contacts...).
---@class PhoneStatePayload
---@field status PhoneSessionStatus
---@field lockedBy? string locked: email of the account signed in on this phone
---@field hasSim? boolean locked: a SIM card is in the phone (Eject SIM is offered)
---@field setupDone? boolean ready: false = the setup wizard continues after the account step
---@field itemName? string inventory name of the phone item in use (hand prop model)

---@class PhoneActionResult
---@field ok boolean
---@field error? string lang key
---@field state? PhoneStatePayload

---@alias PhoneContactStore "sim"|"phone"|"account"

---@class PhoneContact
---@field id number
---@field store PhoneContactStore where the contact is saved
---@field name string
---@field number string raw digits
---@field favorite boolean
---@field avatarUrl? string custom contact photo, else the person's shared profile photo
---@field customAvatar? boolean true when avatarUrl is the custom photo saved on this contact
---@field birthday? string
---@field company? string
---@field email? string
---@field pronouns? string
---@field ringtoneId? string
---@field texttoneId? string
---@field notes? string

---SIM card system (configs/config.lua).
---@class PhoneSimCardConfig
---@field active boolean true = numbers live on SIM card items, no SIM means no number
---@field itemName string inventory item used as a SIM card

---Phone store (configs/configShop.lua).
---@class PhoneShopConfig
---@field active boolean
---@field simPrice number price of a new SIM card
---@field simReplacePrice number price of replacing a lost SIM (same number, older copies stop working)
---@field phones PhoneShopPhone[] phone models sold in the store
---@field interact { maxDistance: number, pressDistance: number }
---@field blip { active: boolean, sprite: number, color: number, scale: number }

---config.billing (server): built from the admin panel's billing settings (server/admin/billing.lua)
---@class PhoneBillingConfig : PhoneBillingManaged
---@field maxAmount number highest total of one invoice
---@field maxItems number most line items on one invoice
---@field maxQuantity number most units of one line item
---@field maxPhotos number most photos on one invoice
---@field nearbyDistance number meters for the nearby recipient list
---@field createCooldown number seconds between two invoices of one player
---@field frameworkPayment ("bank"|"cash")[] money types used without tgiann-bank
---@field maxPriceItems number most items in a business price list
---@field brandApproval boolean new business logos wait for an admin
---@field refunds { active: boolean, reasonMax: number }
---@field disputes { active: boolean, reasonMax: number, resolvers?: table<string, { minGrade?: number }> } resolvers: job name map from the admin panel
---@field paperItem PhoneBillingPaperItem
---@field pos PhoneBillingPos
---@field bridge { esxBilling: boolean } esx_billing compatibility

---@class PhoneBillingPaperItem
---@field active boolean issuers can print invoices as an inventory item
---@field itemName string inventory item that carries a printed invoice
---@field viewMinutes number minutes a player who used the paper may open the invoice

---@class PhoneBillingPos
---@field active boolean business staff can charge nearby players with the terminal item
---@field itemName string inventory item that opens the terminal
---@field range number meters between the terminal and the customer
---@field timeout number seconds the customer has to answer

---@class PhoneBillingManaged admin panel managed fields of config.billing (server)
---@field personal { active: boolean, requireAccept: boolean }
---@field trustedCitizens table<string, { noAccept: boolean, vatRate?: number }> citizens who bill even when personal invoices are off; noAccept skips the receiver's approval, vatRate overrides the personal VAT
---@field jobs table<string, boolean> jobs whose employees bill in the job name
---@field jobLabels table<string, string> optional name shown on invoices per job
---@field jobAccept table<string, boolean> jobs whose invoices wait for the receiver's approval
---@field ownableAccept table<string, boolean> ownable rules whose businesses' invoices wait for the receiver's approval
---@field jobBosses boolean the boss of any job bills in its name
---@field ownables table<string, boolean> ownable rules: key name, "prefix*" or "@resource"
---@field tax { vatActive: boolean, vatRate: number, vatPersonal: boolean, treasuryJob?: string }
---@field jobVat table<string, number> VAT percent per job, overrides tax.vatRate
---@field jobCommissionMax table<string, integer> highest staff commission percent per job
---@field ownableVat table<string, number> VAT percent per ownable rule, overrides tax.vatRate
---@field collection PhoneBillingCollection due dates, overdue rule, installments, signatures
---@field jobOverdue table<string, BillingOverdueMode> overdue mode per job, overrides collection.overdueMode
---@field ownableOverdue table<string, BillingOverdueMode> overdue mode per ownable rule
---@field city PhoneBillingCity city sender: periodic taxes and the jobs that look up citizens

---@class PhoneBillingCity
---@field label string sender name printed on tax invoices
---@field officials table<string, { minGrade?: number }> jobs that may look up any citizen's open invoices
---@field taxes table<string, PhoneBillingTax>

---@alias BillingTaxKind "vehicle"|"house"|"business"|"custom"

---@class PhoneBillingTax
---@field label string line item label on the invoice
---@field kind BillingTaxKind what the amount is multiplied by
---@field amount number per unit
---@field periodDays number days between two charges
---@field dueDays number due of the tax invoice, 0 = no due date
---@field active boolean

---@class PhoneBillingCollection
---@field defaultDueDays number preselected due when creating, 0 = no due date
---@field maxDueDays number longest due an issuer may pick
---@field overdueMode BillingOverdueMode "partial": take what the account has, multiply the rest; "debt": only multiply; "none": mark overdue only
---@field penaltyMultiplier number remaining amount x this, once, when overdue (1 = no penalty)
---@field installmentsMax number most parts an invoice can be split into, 1 = no installments
---@field installmentMinDays number shortest gap between two parts
---@field signatures boolean issuers may require a signature
---@field sweepSeconds number how often overdue invoices are processed

---@class PhoneAdminBillingEntry
---@field label? string
---@field requireAccept? boolean jobs and businesses: invoices wait for the receiver
---@field vatRate? number jobs and businesses: VAT percent instead of the general rate
---@field overdueMode? BillingOverdueMode jobs and businesses: overdue rule instead of the general one
---@field noAccept? boolean trusted citizens: invoices skip the receiver's approval
---@field minGrade? number dispute resolvers: lowest job grade that may settle disputes
---@field commissionMax? integer jobs: highest staff commission percent bosses may set

---@class PhoneAdminBillingData data/billing.json
---@field personal { active: boolean, requireAccept: boolean, trusted: table<string, PhoneAdminBillingEntry> }
---@field jobs { bosses: boolean, list: table<string, PhoneAdminBillingEntry> }
---@field ownables { list: table<string, PhoneAdminBillingEntry> }
---@field tax { vatActive: boolean, vatRate: number, vatPersonal: boolean, treasuryActive: boolean, treasuryJob: string }
---@field collection { defaultDueDays: number, maxDueDays: number, overdueMode: BillingOverdueMode, penaltyMultiplier: number, installmentsMax: number, installmentMinDays: number, signatures: boolean }
---@field disputes { resolvers: table<string, PhoneAdminBillingEntry> }
---@field city { label: string, officials: table<string, PhoneAdminBillingEntry>, taxes: table<string, PhoneBillingTax> }

---@alias BillingSenderType "player"|"job"|"ownable"|"city"
---@alias BillingStatus "pending"|"unpaid"|"paid"|"declined"|"cancelled"|"disputed"|"refunded"

---@class BillingSender who an invoice is issued as
---@field type BillingSenderType
---@field id string citizenid, job name or ownable key name
---@field label string
---@field manager? boolean job boss or business owner: runs the Business tab
---@field role? BillingRole what the player may do in this name
---@field listOnly? boolean shown in lists, invoices can not be issued in this name

---@class BillingRole
---@field create boolean bill in the business name
---@field cancelAny boolean cancel invoices other employees issued
---@field viewAll boolean see every invoice of the business
---@field commission number percent of the subtotal paid to the issuer

---@class BillingRoleEntry saved per job grade ("0", "1"...) or per business employee citizenid
---@field create? boolean
---@field cancelAny? boolean
---@field viewAll? boolean
---@field customCommission? boolean use commission instead of the business rate
---@field commission? number only kept when customCommission is true

---@class BillingBusinessSettings
---@field color? string
---@field logo? string approved logo url
---@field logoPending? string logo waiting for an admin
---@field logoRejected boolean
---@field listOnly boolean invoices may only use price list items
---@field customPrices boolean the boss edited the price list (a food job stops using its menu)
---@field commission? number business-wide commission percent, nil = 0
---@field roles table<string, BillingRoleEntry>

---@alias BillingBusinessSection "menu"|"prices"|"listOnly"|"roles"|"brand"|"commission"

---@class BillingBusinessOverview what the Business tab shows for one managed business
---@field type BillingSenderType
---@field id string
---@field label string
---@field color? string
---@field logo? string
---@field logoPending? string
---@field logoRejected boolean
---@field listOnly boolean
---@field prices BillingPriceItem[]
---@field fromMenu boolean
---@field menu? BillingMenuItem[]
---@field roles table<string, BillingRoleEntry>
---@field members { key: string, label: string }[]
---@field vatRate number
---@field commission number effective business-wide commission percent
---@field commissionShared boolean the rate is the tgiann-food-jobs worker cut
---@field commissionMax number highest commission percent the boss may set, 100 without an admin cap
---@field brandApproval boolean

---@class BillingPriceItem
---@field label string
---@field price number
---@field name? string inventory item name, menu-backed lists only
---@field image? string item image file name, menu-backed lists only

---@class BillingInventoryPackageItem
---@field name string
---@field label string
---@field count integer
---@field price? integer tgiann-food-jobs menu price when known
---@field image? string item image file name

---@class BillingInventoryPackage
---@field items BillingInventoryPackageItem[]

---@class BillingInventoryItem
---@field name string
---@field label string
---@field count integer
---@field image? string file name incl. extension, the UI prefixes the item image url
---@field ["package"] BillingInventoryPackage? tgiann-food-jobs packet (metadata.type == "menu")

---@class BillingLimits limits sent with the billing snapshot
---@field maxAmount number
---@field maxItems number
---@field maxQuantity number
---@field maxPhotos number
---@field defaultDueDays number
---@field maxDueDays number
---@field installmentsMax number
---@field installmentMinDays number
---@field signatures boolean
---@field refunds boolean refunds are on
---@field disputes boolean disputes are on
---@field disputeResolver boolean the player's job settles disputes
---@field cityOfficial boolean the player's job may look up citizens' open invoices
---@field paperItem boolean invoices can be printed as an inventory item

---@class BillingMenuItem tgiann-food-jobs menu item
---@field name string item name
---@field label string
---@field price number
---@field min number
---@field max number
---@field active boolean shown on the menu

---@class BillingItemInput
---@field label string
---@field price number
---@field quantity number

---@class BillingCreateInput
---@field sender { type: BillingSenderType, id: string, label?: string }
---@field issuer? number|string scripts only: issuing player source or citizenid
---@field target { kind: "source"|"number"|"citizenid", value: string|number }
---@field items BillingItemInput[]
---@field note? string
---@field vat? boolean scripts only: add the sender's VAT on top of the items
---@field requireAccept? boolean scripts only: the receiver must accept before paying
---@field dueDays? number days until the invoice is due, 0 or nil = no due date
---@field installments? { count: number, days: number } split into `count` parts, one every `days` days
---@field requireSignature? boolean the receiver must sign before accepting or paying
---@field photos? string[] pictures attached by the issuer, at most config.billing.maxPhotos
---@field photoUrl? string legacy single picture, read as a one-element `photos`

---@alias BillingOverdueMode "partial"|"debt"|"none"

---@class BillingInstallment one part of a split invoice
---@field seq number 1-based
---@field amount number
---@field dueAt number epoch ms
---@field paidAt? number epoch ms
---@field penalty number added by the overdue rule
---@field overdueAt? number epoch ms, set once the overdue rule ran

---@class BillingInvoice invoice as sent to the UI and returned by exports
---@field id number
---@field ref string
---@field senderType BillingSenderType
---@field senderId string
---@field senderLabel string
---@field issuerCitizenid string
---@field issuerName string
---@field receiverCitizenid string
---@field receiverName string
---@field total number subtotal + vat, what the receiver pays
---@field subtotal number sum of the items
---@field vatRate number
---@field vat number
---@field commission number share of the subtotal paid to the issuer
---@field brandColor? string
---@field brandLogo? string
---@field status BillingStatus
---@field note? string
---@field items { label: string, price: number, quantity: number }[]
---@field createdAt number epoch ms
---@field paidAt? number epoch ms
---@field dueAt? number epoch ms, next due (first unpaid installment for split invoices)
---@field overdueMode BillingOverdueMode rule snapshot taken when the invoice was created
---@field penaltyMultiplier number snapshot, remaining amount is multiplied once when overdue
---@field penalty number total added by the overdue rule
---@field paidAmount number collected so far (installments, partial collection)
---@field amountDue number total + penalty - paidAmount
---@field overdueAt? number epoch ms, set once the overdue rule ran (single payment invoices)
---@field installments BillingInstallment[] empty for single payment invoices
---@field requireSignature boolean
---@field signature? string vector strokes JSON, see BillingService.cleanSignature
---@field signedAt? number epoch ms
---@field photos string[] pictures attached by the issuer
---@field refundedAmount number sent back to the receiver so far
---@field refundedAt? number epoch ms of the last refund
---@field refunds? BillingRefund[] loaded with the invoice detail
---@field dispute? BillingDispute

---@class BillingRefund
---@field id number
---@field amount number
---@field actorName string
---@field reason? string
---@field createdAt number epoch ms

---@class BillingDispute
---@field reason string
---@field openedAt number epoch ms
---@field resolution? "rejected"|"reduced"|"cancelled"
---@field note? string
---@field resolvedAt? number epoch ms
---@field resolverName? string

---@class BillingPayOption a source of money the payer can choose
---@field id string iban with tgiann-bank, "bank"/"cash" without it
---@field label string
---@field balance? number
---@field kind? string bank account type, or the money type without tgiann-bank

---@class BillingSummary invoices a citizen received, by state
---@field unpaidCount number
---@field unpaidTotal number still owed on unpaid invoices, penalties included
---@field pendingCount number waiting for the receiver to accept
---@field overdueCount number unpaid invoices past their due date
---@field disputedCount number

---@class BillingOpenInvoice open invoice (pending, unpaid, disputed) as returned by GetUnpaidInvoices
---@field id number
---@field ref string
---@field label string first line item, the sender label when there is none
---@field sender string sender label
---@field senderType BillingSenderType
---@field status BillingStatus
---@field amount number still owed: total + penalty - paid
---@field total number
---@field dueAt? number epoch ms
---@field createdAt number epoch ms

---@class BillingReceivedOptions
---@field offset? number invoices to skip, pages hold 30

---@class BillingViewer who a client read runs as, always resolved from the source
---@field citizenid string
---@field xPlayer table

---@class BillingReadCache last real results of the client reads of one player
---@field citizenid string character the results belong to
---@field keys string[] oldest first
---@field values table<string, table> packed return values per callback and argument

---@class PhoneShopPhone
---@field itemName string inventory item given on purchase
---@field price number
---@field label? string filled on the client from the inventory item list

---A store of the admin panel (data/shopLocations.json).
---@class PhoneShopLocation
---@field name? table<string, string>|string blip name per language
---@field ped { model: string, coord: { x: number, y: number, z: number, w: number }, idle?: table } clerk (AdminPanel.Ped)

---A registered phone number (tgiann_phone_numbers).
---@class PhoneNumberInfo
---@field number string
---@field ownerCitizenid? string character that bought or first activated the SIM
---@field ownerName? string character name at purchase
---@field purchasedAt? number epoch ms of the purchase / first activation
---@field holderCitizenid? string character whose phone last used the number
---@field holderName? string phone profile name of that character (character name when the profile has none)
---@field lastUsedAt? number epoch ms the number was last used
---@field generation number current SIM generation, older SIM copies are disabled

---A SIM card the store lists for its owner.
---@class PhoneShopSim
---@field number string
---@field generation number
---@field inUse boolean an online phone runs this SIM right now
---@field holderName? string who used the SIM last (phone profile name)
---@field lastUsedAt? number epoch ms

---Store snapshot sent to the NUI when the store opens.
---@class PhoneShopData
---@field ok boolean
---@field money { cash: number, bank: number } player balances
---@field simEnabled boolean SIM cards are sold (config.simCard.active)
---@field simPrice number
---@field simReplacePrice number
---@field phones PhoneShopPhone[]
---@field sims PhoneShopSim[]

---TDrop number sharing (configs/config.lua).
---@class PhoneTDropConfig
---@field active boolean master switch for the TDrop feature
---@field range number meters: players within this distance can be shared with
---@field requestTimeout number seconds the receiver has to accept before the request auto-declines

---A nearby TDrop-discoverable player.
---@class TDropTarget
---@field src number player server id
---@field name string display name (phone profile name or character name)

---@class PhoneHomeItem
---@field type "app"|"folder"|"widget"
---@field id string app id, folder id or widget kind
---@field cell number grid cell index: page * cellsPerPage + row * cols + col
---@field name? string folder display name
---@field apps? string[] app ids inside a folder
---@field size? "small"|"medium"|"large" widget size

---Small user preferences stored as JSON in tgiann_phone_accounts.settings.
---Home layout data lives in its own columns (home_layout, hidden_apps, hidden_widgets).
---@class PhoneSettings
---@field frameColor? string #RRGGBB
---@field kiwitterAllPosts? boolean Kiwitter: new posts of profiles not followed notify too (nil = config.kiwitter.notifyAllPosts)
---@field pin? string 4-digit lock pin
---@field language? string
---@field theme? "dark"|"light"
---@field lockScreens? table[] lock screens: wallpaper, paired home screen, clock style, widget ids
---@field lockScreenId? string the active lock screen
---@field hideNotifContentOnLock? boolean
---@field motionLevel? "full"|"reduced"|"off"
---@field brightness? number screen dim level, 0.25 to 1
---@field phoneScale? number phone height as vh percent, 50 to 95
---@field phonePos? { right: number, bottom: number } phone offset from screen edges, vh units
---@field volumes? table<string, number> media/ringtone/notification/alarm, 0 to 1
---@field vibration? boolean
---@field appNotifPrefs? table<string, boolean> per-app notification permission
---@field appNotifOptions? table<string, { sound: boolean, badge: boolean, muted: string[] }> per-app sound / badge and muted notification types
---@field flightMode? boolean calls/messages blocked while enabled
---@field doNotDisturb? boolean notifications arrive silently
---@field dndAllowCalls? "everyone"|"favorites"|"nobody" whose calls still ring during Do Not Disturb
---@field dndRepeatedCalls? boolean a second call within 3 minutes rings during Do Not Disturb
---@field tDropEnabled? boolean discoverable by nearby players for TDrop
---@field ringtoneId? string selected ringtone id from config.ringtones
---@field profileName? string display name shown in settings
---@field avatarUrl? string profile picture url, checked against config.avatarUrlBlacklist
---@field photoSharing? "everyone"|"off" who sees the profile picture on their phone (nil = everyone)
---@field contactStore? PhoneContactStore where new contacts are saved (nil = sim)
---@field tgiFaces? PhoneTgiFace[] registered faces — server-managed, never written from the NUI
---@field setupDone? boolean false until the setup wizard finished (nil on older accounts = done)
---@field blurEffects? boolean glass blur on the phone UI
---@field showKeyHints? boolean phone keys shown beside the phone
---@field appOrder? string[] home grid app order
---@field mapsShowPlaces? boolean Maps shows map places
---@field mapsHiddenCategories? string[] Maps place categories the player hid

---A registered face: the phone auto-unlocks for these characters.
---@class PhoneTgiFace
---@field id string citizenid
---@field name string character name at enroll time
---@field addedAt number epoch ms

---Camera app tuning (admin panel, App settings).
---@class PhoneCameraConfig
---@field maxVideoSeconds number hard limit for a single recording
---@field voice { active: boolean, radius: number, bitrate: number, transferBps: number } nearby-voice capture (tgiann-voice-lib)

---Voice Recorder app tuning (configs/config.lua).
---@class PhoneVoiceRecorderConfig
---@field active boolean
---@field radius number meters around the player whose voices get recorded
---@field bitrate number opus bitrate of the recording
---@field maxSeconds number hard limit for a single recording
---@field maxRecordings number recordings a phone can keep

---A saved voice memo (Voice Recorder app).
---@class PhoneVoiceMemo
---@field id number
---@field name string
---@field url string hosted voice file
---@field duration number ms
---@field folderId? number
---@field createdAt number epoch ms

---Server-only Discord log webhooks (configs/configServer.lua), "" turns a log off.
---@class PhoneWebhooksConfig
---@field kiwitterFeed? string public Kiwitter showcase channel, "" turns it off

---Calls (configs/config.lua).
---@class PhoneCallsConfig
---@field ringSeconds number how long a call rings before it counts as missed
---@field maxParticipants number group call size limit
---@field summaryNotification boolean notification with the call length after every finished call
---@field sounds PhoneCallSounds
---@field voice PhoneCallVoiceConfig
---@field voicemail { active: boolean, maxSeconds: number, bitrate: number }
---@field recording { active: boolean, notifyOthers: boolean, radius: number, bitrate: number }
---@field fixedLines? PhoneFixedLine[] filled from the admin panel (shared/admin/lines.lua)
---@field keys { accept: PhoneCallKey, decline: PhoneCallKey }

---How one voice is heard by a phone (server/callVoice.lua → client/voice.lua).
---@class PhoneVoiceHear
---@field volume number
---@field submix "call"|"speaker"
---@field holder? number speaker phone source the voice comes out of (bystanders only)

---@class PhoneCallVoiceConfig
---@field callVolume number
---@field speakerRadius number
---@field speakerVolume number
---@field speakerBidirectional boolean players near a speaker phone are heard by the other side
---@field speakerSettings { fullVolumeDistance: number, edgeVolume: number, panStrength: number, effect: boolean, effectOverride?: table<string, number> }
---@field effect PhoneCallVoiceEffect

---Radio fx on the other side's voice; unknown keys are ignored.
---@class PhoneCallVoiceEffect
---@field active boolean false = call submix without the radio fx
---@field freq_low? number
---@field freq_hi? number
---@field rm_mod_freq? number
---@field rm_mix? number
---@field fudge? number
---@field o_freq_lo? number
---@field o_freq_hi? number

---One call sound effect.
---@class PhoneCallSound
---@field active boolean
---@field file string file name inside sounds/, must match ^[%w_%-]+%.ogg$
---@field volume number multiplier on the player's ringtone volume

---Incoming ring: the tone is the player's pick, only on/off and volume here.
---@class PhoneCallRingtoneSound
---@field active boolean
---@field volume number

---@class PhoneCallSounds
---@field ringtone PhoneCallRingtoneSound
---@field ringback PhoneCallSound
---@field connect PhoneCallSound
---@field ended PhoneCallSound
---@field busy PhoneCallSound
---@field operatorBusy PhoneCallSound
---@field operatorUnavailable PhoneCallSound
---@field voicemailGreeting PhoneCallSound
---@field voicemailBeep PhoneCallSound

---Call sounds sent to the UI: file is the name without .ogg.
---@alias PhoneCallSoundsUi table<string, { active: boolean, file?: string, volume: number }>

---Key and command answering the phone without the screen.
---@class PhoneCallKey
---@field key string default key (players rebind it in GTA settings)
---@field command string chat command doing the same

---Video calls (configs/apps/configCalls.lua).
---@class PhoneVideoCallsConfig
---@field active boolean
---@field maxParticipants number video streams between at most this many people
---@field effects { active: boolean, fps: number } face effects (on-device face tracker)
---@field quality { width: number, height: number, fps: number, maxBitrate: number }

---A WebRTC signaling message between two participants.
---@class PhoneVideoSignal
---@field from string sender's number
---@field type "offer"|"answer"|"ice"
---@field payload table

---Notification behaviour (configs/config.lua).
---@class PhoneNotificationsConfig
---@field peek { active: boolean, seconds: number } pocket peek: the phone lifts for the pulse on notifications and rings

---Drag-to-look outside the open phone (configs/config.lua).
---@class PhoneLookWhileOpenConfig
---@field active boolean
---@field sensitivity number drag speed multiplier
---@field invertY boolean dragging up looks down
---@field holdToLook PhoneLookHoldConfig

---Hold a key while the phone is open: the mouse turns the camera instead of moving the cursor.
---@class PhoneLookHoldConfig
---@field active boolean
---@field key string default key mapping (keyboard), players can rebind it

---Dead / downed player rules (configs/config.lua).
---Weapon in hand rules (admin panel, Phone > Defaults).
---@class PhoneWeaponsConfig
---@field blockArmed boolean the phone can not be opened or lifted with a weapon in hand; drawing one closes it
---@field holster boolean opening the phone puts the weapon in hand away (tgiLib.HolsterWeapon), when not blocked

---@class PhoneDeadConfig
---@field blockPhone boolean the phone can not be opened or lifted while dead
---@field endCallsOnDeath boolean dying hangs up / declines the current call
---@field blockAnswer boolean incoming calls can not be answered while dead

---Phone in hand prop and animations (configs/configAnimations.lua).
---@class PhoneAnimationsConfig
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
---@field selfie PhoneAnimPoseConfig
---@field photo PhoneAnimPoseConfig
---@field landscape PhoneAnimPoseConfig
---@field hideWhen PhoneAnimHideConfig

---@class PhoneAnimPropConfig
---@field active boolean
---@field model string
---@field bone number
---@field offset vector3
---@field rotation vector3
---@field openModel? string model while the phone is unfolded
---@field openOffset vector3
---@field openRotation vector3
---@field itemModels { item: string, model: string }[] phone items with their own prop model

---@class PhoneAnimDicts
---@field onFoot string
---@field female? string
---@field stealth? string
---@field firstPerson? string
---@field driver? string
---@field driverFirstPerson? string
---@field passenger? string

---One pose. Clips play from the situation's set in dicts; dict = one fixed set, or extra sets per situation
---searched before dicts. false = no clip for that step.
---@class PhoneAnimPoseConfig
---@field dict? string|table<string, string>
---@field base? string looped pose
---@field enter? string|false from nothing
---@field exit? string|false back to nothing
---@field fromText? string|false from the reading pose
---@field toText? string|false back to the reading pose

---@class PhoneAnimHideConfig
---@field swimming boolean
---@field ragdoll boolean
---@field falling boolean
---@field cuffed boolean
---@field aiming boolean
---@field scenario boolean
---@field vehicleClasses number[]

---@alias PhoneAnimState "none"|"text"|"typing"|"speaker"|"call"|"selfie"|"stick"|"photo"|"landscape"

---A special number that rings every online phone of a job.
---Cell tower, a record of data/signalTowers.json (key = its number; admin panel map)
---@class PhoneSignalTowerRow
---@field label string named after its street unless the admin typed one
---@field customLabel boolean the admin typed the label (moving keeps it)
---@field x number
---@field y number
---@field z number
---@field fullRange number meters with full bars
---@field maxRange number meters where the signal is gone

---Dead zone, a record of data/signalZones.json: "sphere" = inside radius of x/y/z, "mlo" = inside the interior whose origin is x/y/z
---@class PhoneSignalZoneRow
---@field label string
---@field customLabel boolean
---@field type "sphere"|"mlo"
---@field x number
---@field y number
---@field z number
---@field radius? number sphere only
---@field penalty number bars taken away (4 = no service)

---@class PhoneSignalSettings
---@field interiorPenalty number bars taken away inside any interior
---@field fullRange number full range of new towers
---@field maxRange number max range of new towers

---@class PhoneSignalConfig
---@field active boolean
---@field checkInterval number

---@class PhoneBatteryConfig
---@field active boolean
---@field drain { idle: number, open: number, call: number } percent per minute
---@field charge number percent per minute while charging
---@field lowWarning number[]
---@field powerbank { active: boolean, item: string, minutes: number, consume: boolean }

---@class PhoneFixedLine
---@field number string dialed number
---@field label string shown instead of a contact name
---@field jobs string[]
---@field onDuty? boolean only on-duty players ring
---@field showInContacts? boolean pinned at the top of the contacts list
---@field calls boolean players can call the line
---@field messages boolean players can text the line (job members answer in the Messages app's line tab)
---@field revealName boolean members see the caller's name (calls and messages)
---@field revealNumber boolean members see the caller's number (calls and messages)

---@alias PhoneCallStatus "ringing"|"active"|"voicemail"|"ended"
---@alias PhoneCallEndReason "ended"|"cancelled"|"declined"|"noAnswer"|"missed"|"taken"
---@alias PhoneCallParticipantState "ringing"|"joined"|"left"|"declined"|"missed"|"blocked"

---@class PhoneCallParticipant
---@field number string dialed number (fixed line: the line number)
---@field sources number[] phones ringing for this seat
---@field source? number the phone that holds the seat once joined
---@field answeredBy? string real number of the player who answered a fixed line
---@field line? PhoneFixedLine set when this seat is a fixed line
---@field invitedBy? string number that added this seat to a live call
---@field rang? table<number, true> fixed line: every phone it rang on (final state goes to them masked)
---@field state PhoneCallParticipantState
---@field muted boolean
---@field hold boolean
---@field speaker boolean
---@field video boolean camera on (WebRTC stream offered to the others)
---@field ringStartedAt number epoch ms
---@field joinedAt? number epoch ms
---@field endedAt? number epoch ms

---@class PhoneCallRecording
---@field by string recorder's seat number (fixed line: the line number)
---@field logNumber string number whose log row gets the url (fixed line: the member who answered)
---@field source number
---@field startedAt number
---@field url? string saved recording, filled in when it is uploaded

---Call state as one phone sees it (NUI "callState").
---@class PhoneCallView
---@field id number
---@field status PhoneCallStatus
---@field owner? string
---@field me? string this phone's number
---@field direction? "incoming"|"outgoing"
---@field invite? { by: string, count: number } this phone rings for an invite into a live call: who added it and how many are talking
---@field participants? { number: string, state: PhoneCallParticipantState, muted: boolean, hold: boolean, speaker: boolean, video: boolean, source?: number, avatarUrl?: string }[]
---@field video? boolean placed as a video call (cameras turn on when it connects)
---@field startedAt? number
---@field answeredAt? number
---@field endedAt? number
---@field endReason? PhoneCallEndReason
---@field phoneWasOpen? boolean client-side: the phone was already open when the state arrived
---@field answerBlocked? boolean client-side: this player is dead and config.dead.blockAnswer is on
---@field fixedLine? string label of the dialed fixed line
---@field lineCaller? { number: string, label: string } line member view: the caller's number as shown (alias when hidden) and name or "Caller"
---@field recording? { by: string }
---@field voicemail? { recording: boolean } caller side: greeting playing, then recording the message
---@field localCall? boolean client-side: a call that runs on this client only (lb-phone custom numbers)

---A message left for a number (tgiann_phone_voicemails).
---@class PhoneVoicemail
---@field id number
---@field number string who left it
---@field url string
---@field duration number ms
---@field time number epoch ms
---@field listened boolean

---One recents row (tgiann_phone_calls).
---@class PhoneCallLog
---@field id number
---@field number string the other side
---@field direction "incoming"|"outgoing"|"missed"|"blocked"
---@field time number epoch ms
---@field duration? number seconds talked (missed: seconds it rang)
---@field recordingUrl? string

---@class PhoneNotificationData
---@field id? number Database id (server-persisted) or UI-assigned negative id (transient)
---@field app string App id (phone, messages, garage...)
---@field title string
---@field message? string
---@field time? number Epoch ms, stamped on save/arrival when omitted
---@field clickData? any Forwarded to Editable.onNotificationClicked; { customApp = { id, message } } opens that custom app and posts `message` to its page
---@field actions? boolean Accept/decline buttons on the pulse banner — the choice arrives at Editable.onNotificationAction
---@field avatarUrl? string Person picture for the banner's left slot ("" shows an initial); the app icon shrinks into a corner badge
---@field detail? { title: string, subtitle?: string } Right-side preview card on actions banners (what is being shared)
---@field category? string Notification type inside the app (message, call, like...): the player can turn each type off in Settings > Notifications. Actions banners are never muted
---@field live? boolean Not stored, set by the server's AddLiveNotifications (new feed posts)

---@class CalendarReminderClickData
---@field type "calendar"
---@field key string Event key ("p:<id>")
---@field start number Event start (ms)
---@field ["end"] number Event end (ms)
---@field allDay boolean
---@field location? string
---@field color? string Category color

---The non-plan Kiwitter settings of the admin panel (data/kiwitter.json, GetKiwitterSettings()); plans and limits
---have their own getters.
---@class KiwitterSettings
---@field posting { reportReasons: string[], notifyAllPosts: boolean } report reasons (UI_SOCIAL_REPORT_<REASON> lang keys) and the default of the player setting "posts from everyone" (followed profiles always notify)
---@field extraPerks { premium: { text: table<string, string> }[], verified: { text: table<string, string> }[] } extra perk lines per plan, text per language code
---@field discordFeed KiwitterDiscordFeedConfig public Discord showcase feed look (the webhook is config.webhooks.kiwitterFeed)

---@class KiwitterDiscordFeedConfig
---@field username? string webhook display name
---@field avatarUrl? string https picture of the webhook, "" keeps the one set in Discord
---@field footerText? string footer text under every post
---@field iconUrl? string https footer icon, "" for none
---@field color? string embed side colour, "#RRGGBB"
---@field premiumColorActive? boolean premium authors get premiumColor
---@field premiumColor? string embed side colour for premium authors, "#RRGGBB"
---@field includeReplies? boolean replies are mirrored too
---@field includeQuotes? boolean quotes are mirrored too
---@field deleteOnPostDelete? boolean a deleted or admin-removed post loses its Discord message (default true)
---@field deleteOnAccountDelete? boolean a deleted profile loses all its Discord messages (default true)
---@field deleteOnBan? boolean a banned profile loses all its Discord messages (default true)

---@alias KiwitterFeedJobKind "create"|"edit"|"delete"

---@class KiwitterFeedJob
---@field kind KiwitterFeedJobKind
---@field postId number
---@field authorId? number
---@field post? SocialPost create / edit payload
---@field tries number transient failures so far

---@class KiwitterFeedResponse
---@field status number
---@field body? string
---@field headers table
---@field error? string

---@class PhoneAdminKiwitterData data/kiwitter.json
---@field limits PhoneAdminKiwitterLimits
---@field premium PhoneAdminKiwitterPlan
---@field verified PhoneAdminKiwitterPlan
---@field badges { government: { features: SocialBadgeFeatures }, business: { features: SocialBadgeFeatures } }

---@class PhoneAdminKiwitterPlan
---@field active boolean
---@field price number
---@field mode SocialPlanMode
---@field periodDays number
---@field graceDays number
---@field moneyType "bank"|"cash"|"custom"
---@field customAccount string
---@field currencySymbol string
---@field features SocialBadgeFeatures

---@class PhoneAdminKiwitterLimits
---@field bodyMax number
---@field mediaMax number
---@field bioMax number
---@field postCooldown number seconds between two posts of a profile
---@field pollMaxOptions number
---@field pollMaxDays number
---@field dmRequests boolean first DMs from people the receiver does not follow land in Requests
---@field trendDays number days the trending hashtags look back
---@field searchMax number max characters in a post search
---@field maxProfilesPerAccount number most Kiwitter profiles one phone account can create

---@class AdminKiwitterBanInput
---@field days? number 1-365, nil = permanent
---@field reason? string
---@field purgePosts? boolean also soft delete every live post of the profile

---@class AdminKiwitterProfile : SocialProfileSummary
---@field premiumUntil? number
---@field premiumAdmin boolean
---@field premiumAuto boolean
---@field premiumLifetime boolean
---@field verifiedAdmin boolean
---@field verifiedLifetime boolean
---@field verifiedUntil? number
---@field badgeGovernment boolean
---@field badgeBusiness boolean
---@field postsCount number
---@field followersCount number
---@field createdAt number
---@field accountId number
---@field citizenid? string payer, else a character that used the account
---@field hasPassword boolean
---@field otherLogins number phone accounts other than the owner's that remember the profile
---@field email? string login / recovery mail address
---@field ban? SocialBan nil when not banned

---@class AdminKiwitterReportTarget
---@field kind SocialReportKind
---@field post? SocialPost kind "post"
---@field profile? SocialProfileSummary kind "profile"
---@field body? string kind "message"
---@field sender? SocialProfileSummary kind "message"

---@class AdminKiwitterReport : SocialReport
---@field target? AdminKiwitterReportTarget nil when the content no longer exists
---@field subjectId? number account the report is about
---@field ban? SocialBan banned rows only, nil once the ban is gone

---@class CalendarCategoryConfig
---@field id string lowercase id, label from the UI_CAL_CAT_<ID> lang key
---@field icon string Font Awesome icon name
---@field color string hex color
---@field label? string fallback label when the lang key is missing

---@class CalendarConfig
---@field useTgiannEvent boolean show and publish tgiann-event events while that resource is running
---@field maxPersonalEvents number personal events per phone account
---@field reminderOptions number[] reminder choices in minutes before the start
---@field categories CalendarCategoryConfig[]

---@class CalendarCoords
---@field x number
---@field y number
---@field z number

---@alias CalendarSource "personal"|"public"

---@class CalendarEvent
---@field key string "p:<id>" personal, "e:<id>" tgiann-event
---@field id number
---@field source CalendarSource
---@field title string
---@field description string plain text (personal) or Markdown (public)
---@field start number epoch ms
---@field end? number epoch ms, nil for public events
---@field allDay boolean
---@field location string
---@field coords? CalendarCoords
---@field category string category id (personal) or tgiann-event type key (public)
---@field image? string
---@field creatorName? string
---@field creatorImage? string
---@field mine boolean
---@field approved boolean
---@field reminder? number minutes before start (personal only)

---@class CalendarCategory
---@field id string
---@field label string
---@field labels? table<string, string> per-language labels of tgiann-event types
---@field icon string
---@field color string

---@class CalendarBoot
---@field eventsEnabled boolean
---@field isAdmin boolean
---@field needApproval boolean
---@field categories CalendarCategory[]
---@field eventTypes CalendarCategory[]
---@field reminderOptions number[]

---@class CalendarSavePayload
---@field id? number
---@field title string
---@field description string
---@field start number epoch ms
---@field end number epoch ms
---@field allDay boolean
---@field location string
---@field coords? CalendarCoords
---@field category string
---@field reminder? number

---@class CalendarPublishPayload
---@field title string
---@field description string
---@field image string
---@field start number epoch ms
---@field category string
---@field coords CalendarCoords

---@class CalendarResult
---@field ok boolean
---@field error? string UI_CAL_* lang key
---@field event? CalendarEvent

---@class CalendarDelta
---@field type "upsert"|"remove"
---@field event? CalendarEvent upsert only
---@field key? string remove only

---@class TgiannEventRecord tgiann-event server export record
---@field id number
---@field title string
---@field description string
---@field img string
---@field unixTime number epoch seconds
---@field coords? CalendarCoords
---@field creatorCitizenId string
---@field creatorName string
---@field creatorImg? string
---@field type string
---@field approved boolean

---@class MailConfig
---@field maxMessageLength number max characters in a mail written on the phone
---@field maxAttachments number max pictures in one mail
---@field allowExtraAccounts boolean players can create and sign in to extra mail accounts
---@field maxExtraAccounts number extra mail accounts one phone can be signed in to
---@field deleteToTrash boolean deleted mails go to Trash first instead of being removed right away

---@alias MailFolder "inbox"|"sent"|"trash"

---@class MailActionData
---@field event string
---@field isServer boolean
---@field data any

---@class MailAction
---@field label string
---@field data MailActionData

---@class MailPublicAction
---@field index number
---@field label string

---@class MailSendData
---@field to string recipient address
---@field from? string sender address, or the sender name for script mail
---@field subject? string
---@field message? string
---@field attachments? string[] image URLs
---@field actions? MailAction[]
---@field replyTo? number

---@class MailRecord payload of the local "tgiann-phone:hook:mailSent" event
---@field id number
---@field to string
---@field sender string
---@field subject string
---@field message string
---@field attachments string[]
---@field actions MailAction[]
---@field timestamp number epoch ms

---@class MailSummary
---@field id number
---@field sender string
---@field senderName string
---@field to string
---@field subject string
---@field preview string
---@field time number epoch ms
---@field read boolean
---@field hasAttachments boolean
---@field hasActions boolean
---@field folder MailFolder

---@class Mail : MailSummary
---@field message string
---@field attachments string[]
---@field actions MailPublicAction[]

---@class MailAccountEntry
---@field address string
---@field primary boolean
---@field unread number

---@class MailBoot
---@field accounts MailAccountEntry[]
---@field active string
---@field domain string

---@class MailListResult
---@field mails MailSummary[]
---@field hasMore boolean

---@class MailSendResult
---@field ok boolean
---@field error? string UI_MAIL_ERR_* lang key
---@field mail? MailSummary

---@class MailAccountResult
---@field ok boolean
---@field error? string UI_MAIL_ERR_* lang key
---@field boot? MailBoot

---@class MailDelta
---@field type "new"|"read"|"deleted"
---@field address string
---@field mail? MailSummary new only
---@field ids? number[] read and deleted
---@field read? boolean read only

---@class MailNotificationClickData
---@field app "mail"
---@field id number
---@field address string

---@class MailLogins
---@field list string[]
---@field set table<string, boolean>
---@field active? string

-- Server exports (server/exports)

---@class PhoneConfigInfo
---@field framework "qbox"|"qb"|"esx"
---@field debug boolean
---@field emailDomain string
---@field phoneItem { required: boolean, names: string[], unique: boolean } unique = every phone item carries its own data
---@field numberPrefixes string[]

---@class PhoneContactInput
---@field name string shown name (the number when empty)
---@field number string|number
---@field avatarUrl? string
---@field email? string
---@field notes? string

---@class PhoneSmsData
---@field body? string
---@field media? string[] image URLs
---@field conversationId? number send into this conversation instead of the one between the two numbers

---@class PhoneSmsResult
---@field conversationId number
---@field messageId number

---@class PhoneStartCallOptions
---@field callerNumber? string|number number shown to the callee (defaults to the caller's own number)
---@field hideNumber? boolean
---@field requirePhone? boolean false = the caller does not need a phone of their own (needs callerNumber)
---@field line? string job or label of a fixed line (config.calls.fixedLines) to call instead of a number
---@field video? boolean

---@class PhoneCallInfoParticipant
---@field number string
---@field source? number
---@field state PhoneCallParticipantState
---@field muted boolean
---@field speaker boolean

---@class PhoneCallInfo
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

---@class KiwitterProfileInfo
---@field id number
---@field handle string
---@field displayName string
---@field avatarUrl? string
---@field verified boolean
---@field premium boolean
---@field badges SocialBadge[] held badges, government > business > verified > premium
---@field badge? SocialBadge the one shown next to the name

---@class PhoneMailInput
---@field to string address, or a phone number (sent to that phone's email)
---@field from? string sender address, or the sender name for script mail
---@field subject? string
---@field message? string
---@field attachments? string[] image URLs
---@field actions? MailAction[]

-- Client exports (client/exports)

---@class PhoneMenuButton
---@field title string
---@field color? "red"|"blue"
---@field disabled? boolean
---@field bold? boolean
---@field onSelect? fun() called when the player presses the button

---@class PhonePopUpInput
---@field placeholder? string
---@field value? string
---@field type? "text"|"password"|"number"
---@field minCharacters? number
---@field maxCharacters? number
---@field onChange? fun(value: string) called with the typed value when a button is pressed

---@class PhonePopUp
---@field title string
---@field description? string
---@field vertical? boolean buttons stacked instead of side by side
---@field inputs? PhonePopUpInput[] up to 3
---@field buttons PhoneMenuButton[] up to 8

---@class PhoneContextMenu
---@field title? string
---@field buttons PhoneMenuButton[] up to 8

-- lb-phone compatibility (compat/lb-phone)

---@class LbCheck
---@field event string lb-phone check event ("postBirdy"...)
---@field handler function|table only an explicit false blocks (a function of another resource arrives as a table)
---@field resource string resource that added the check (removed when it stops)

---@class LbCallbackOptions
---@field preventSpam? boolean one call at a time per player
---@field rateLimit? number calls per player per minute
---@field defaultReturn? any value sent back when the call is blocked or the player has no phone number

---@class LbCallbackEntry
---@field handler function
---@field options LbCallbackOptions
---@field base boolean BaseCallback: handler gets (source, phoneNumber, ...)
---@field resource string
---@field busy table<number, boolean>
---@field calls table<number, { count: number, resetAt: number }>
---@field eventData? table AddEventHandler result, removed when the resource stops

---@class LbPendingRequest
---@field source number
---@field resolve fun(...)

---@class LbNotificationButton
---@field title string
---@field event? string
---@field server? boolean
---@field data any
---@field remove? boolean

---@class LbNotification
---@field app? string lb-phone app id ("Mail", "Twitter"...)
---@field title string
---@field content? string
---@field thumbnail? string
---@field avatar? string
---@field showAvatar? boolean
---@field customData? { buttons: LbNotificationButton[] }

---@class LbCallData
---@field callId number
---@field started number os.time() of the call start
---@field answered boolean
---@field videoCall boolean
---@field hideCallerId boolean
---@field company? string
---@field caller { source?: number, number: string, nearby: number[] }
---@field callee { source?: number, number?: string, nearby: number[] }

---@class LbBirdyPost
---@field id string
---@field username string
---@field content string
---@field attachments? string JSON encoded url list
---@field reply_to? string
---@field timestamp number
---@field replyToAuthor? string
---@field display_name string
---@field profile_image? string
---@field verified boolean
---@field like_count number
---@field reply_count number
---@field retweet_count number

---@class PhoneAppMarketConfig
---@field reviewsEnabled boolean players can write a short text with their star rating
---@field reviewMaxLength number max characters in a written review (255 at most)

---@class PhoneCustomAppConfig
---@field name string
---@field description string
---@field developer? string
---@field defaultApp? boolean installed on every phone and can not be removed
---@field game? boolean listed under Games in the App Market
---@field parentApp? string app this store item lives in (an Arcade game): no home icon, opening it opens the parent
---@field size? number kB
---@field images? string[]
---@field ui? string page the app opens ("resource/ui/index.html" or a full link)
---@field icon? string full image link
---@field price? number one time App Market price
---@field landscape? boolean
---@field keepOpen? boolean only for apps without ui: the phone stays open after onUse
---@field category? string
---@field ageRating? number
---@field onUse? fun() client, when the app is opened
---@field onServerUse? fun(source: number) server, when the app is opened

---@class PhoneAppMeta
---@field category string
---@field ageRating? number
---@field size number kB
---@field developer string
---@field addedAt number epoch ms

---@class PhoneCustomAppCatalogEntry
---@field price number
---@field removable boolean
---@field resource? string
---@field name string
---@field game boolean
---@field category? string
---@field origin "config"|"server"|"client" where the price and removable state come from

---@class PhoneAppMarketStats
---@field downloads number
---@field rating number 0-5, one decimal
---@field ratingCount number

---@class PhoneAppReview
---@field name string
---@field avatarUrl? string
---@field stars number
---@field text? string
---@field time number epoch ms
---@field mine boolean

---@alias PhoneAppSource "builtin"|"custom"|"config"

---Built-in app settings sent to the UI (admin panel Apps tab + store info).
---@class PhoneAppUiConfig
---@field enabled boolean
---@field defaultInstalled boolean
---@field core boolean always enabled and installed
---@field category? string
---@field ageRating? number
---@field size? number kB
---@field developer? string
---@field addedAt? number ms

---App a script adds with exports["tgiann-phone"]:AddPhoneApp(app) (same fields as lb-phone AddCustomApp).
---@class PhoneCustomAppInput
---@field identifier string unique app id: letters, digits, _ - . (40 characters at most)
---@field name string name under the icon
---@field description? string App Market text
---@field developer? string
---@field defaultApp? boolean installed for everyone and cannot be removed
---@field game? boolean listed under Games in the App Market
---@field parentApp? string app this store item lives in (an Arcade game): no home icon, opening it opens the parent
---@field size? number size in kB shown in the App Market
---@field images? string[] App Market screenshots
---@field ui? string "resource/ui/index.html" or a full URL of the app page
---@field icon? string icon image URL (shown as it is in every icon look)
---@field iconGlyph? string white glyph on a transparent square (SVG/PNG): the phone then draws the icon itself in the Default, Dark, Clear and Tinted looks like its own apps
---@field iconColors? { background: string[], accent?: string } glyph icons: background gradient stops top to bottom (#rrggbb), accent = glyph color in the Dark look
---@field price? number one time price to install
---@field landscape? boolean the phone turns sideways while the app is open
---@field fixBlur? boolean sharp rendering (the app uses em/rem units)
---@field keepOpen? boolean apps without ui: the phone stays open after onUse
---@field category? string
---@field ageRating? number
---@field notificationCategories? { id: string, label: string }[] notification types the app sends (the `category` of its notifications), listed in Settings > Notifications
---@field onUse? function
---@field onOpen? function
---@field onClose? function
---@field onInstall? function
---@field onDelete? function

---Custom app as the phone UI receives it.
---@class PhoneAppEntry
---@field id string
---@field label string
---@field source PhoneAppSource
---@field description? string
---@field developer? string
---@field category? string
---@field ageRating? number
---@field size? number
---@field images? string[]
---@field iconUrl? string
---@field glyphUrl? string
---@field iconColors? { background: string[], accent?: string }
---@field price number
---@field game boolean
---@field landscape boolean
---@field fixBlur boolean
---@field ui? string
---@field resourceName? string
---@field keepOpen boolean
---@field removable boolean
---@field enabled boolean
---@field defaultInstalled boolean
---@field addedAt number
---@field notifCategories? { id: string, label: string }[]

---@class PhoneCustomApp
---@field entry PhoneAppEntry
---@field owner? string resource that added the app, nil for config.customApps
---@field handlers table<string, function> onUse / onOpen / onClose / onInstall / onDelete

---@class PhoneAppListItem
---@field id string
---@field source PhoneAppSource
---@field label? string
---@field resourceName? string
---@field enabled boolean
---@field removable boolean
---@field installed boolean

---@alias MapStyle "day"|"night"
---@alias MapTurn "left"|"right"|"straight"|"uturn"
---@alias MapShareDuration "1h"|"eod"|"forever"
---@alias MapPlaceSource "blip"|"pin"|"saved"|"postal"
---@alias MapPlaceCategory "health"|"police"|"fire"|"gas"|"bank"|"shop"|"food"|"services"|"entertainment"|"transport"|"government"|"other"|string

---@class MapPoint
---@field x number
---@field y number

---@class MapPosition : MapPoint
---@field heading number compass bearing in degrees, clockwise from north (0 = north, 90 = east)
---@field street? string
---@field zone? string
---@field postal? string
---@field speed? number m/s

---@class MapPlace
---@field id string "blip:<sprite>:<n>" or "pin:<pin id>"
---@field name string
---@field x number
---@field y number
---@field category? string
---@field description? string
---@field icon? string lucide icon name, image url or "blip:<radar name>"
---@field color? string "#rrggbb" blip colour
---@field source MapPlaceSource

---@class SavedPlace
---@field id number
---@field name string
---@field x number
---@field y number
---@field icon? string
---@field note? string
---@field createdAt number epoch ms

---@class RouteInfo
---@field active boolean
---@field x? number waypoint
---@field y? number waypoint
---@field distance? number metres by road (straight line when approximate)
---@field approximate? boolean
---@field eta? number seconds
---@field street? string street the player is on
---@field turn? MapTurn
---@field turnDistance? number metres to the next junction
---@field arrived? boolean
---@field path? number[][] { x, y } points along the game's GPS route
---@field pathId? number changes whenever the path is sampled again

---@class LocationShare
---@field id number
---@field number string
---@field name? string
---@field avatarUrl? string
---@field expiresAt number|nil epoch ms, nil = until stopped
---@field since number epoch ms

---@class ShareRequest
---@field id number
---@field number string
---@field name? string
---@field avatarUrl? string
---@field time number epoch ms

---@class PersonLocation
---@field number string
---@field x number
---@field y number
---@field heading? number
---@field updatedAt number epoch ms
---@field online boolean

---@class PhoneDeviceLostMode
---@field message string
---@field number? string

---@class PhoneDevice
---@field deviceId string
---@field label string
---@field isThis boolean
---@field online boolean
---@field x? number
---@field y? number
---@field updatedAt? number epoch ms
---@field lostMode PhoneDeviceLostMode|nil

---@class ChatLocationAttachment
---@field kind "location"
---@field x number
---@field y number
---@field label? string

---Postal row from data/postals.json: { code, x, y }.
---@alias MapPostal [string, number, number]

---@class MapsBootData
---@field position MapPosition
---@field waypoint MapPoint|nil
---@field places MapPlace[] map blips + pins
---@field postals MapPostal[]
---@field tileUrl string|nil
---@field maxNativeZoom number
---@field styles MapStyle[]
---@field maxSavedPlaces number
---@field lostModeMessageMax number

---@class MapInfoAt
---@field street? string
---@field zone? string
---@field postal? string

---AddMapPin / UpdateMapPin input.
---@class MapPinInput
---@field x number
---@field y number
---@field label string
---@field description? string
---@field icon? string lucide icon name or image url
---@field category? string

---@class MapPin
---@field owner string resource that added the pin
---@field place MapPlace

---Debounce state of GenerateDirectionsToCoord turn hints.
---@class MapsTurnState
---@field committed? MapTurn
---@field pending? MapTurn
---@field count number

---Known blip sprite: lang key of its name and the place category.
---@class MapBlipLabel
---@field labelKey string
---@field category MapPlaceCategory

---@class PhoneMapsDeviceSoundConfig
---@field name string GTA sound name
---@field set string GTA sound set
---@field duration number seconds

---@class PhoneMapsConfig
---@field tileUrl? string tile url template with {style} {z} {x} {y}, nil = built-in tiles
---@field maxNativeZoom number
---@field maxSavedPlaces number
---@field peopleUpdateInterval number ms
---@field shareDurations MapShareDuration[]
---@field lostModeMessageMax number
---@field deviceSound PhoneMapsDeviceSoundConfig

---@alias PhoneVehicleState "garaged"|"out"|"impounded"

---@class PhoneVehicleGarage
---@field key string
---@field label string
---@field x number
---@field y number

---@class PhoneVehicleImpound
---@field reason? string
---@field fee number
---@field until? number epoch ms the police fine ends
---@field garage? PhoneVehicleGarage impound lot

---Vehicle as Garage shows it (garageList, GetPhoneVehicles export).
---@class PhoneVehicle
---@field plate string trimmed upper case
---@field model string spawn name ("" when the server can not resolve it)
---@field hash number signed model hash
---@field label? string display name when the framework knows it
---@field brand? string
---@field class? string
---@field state PhoneVehicleState
---@field garage? PhoneVehicleGarage
---@field fuel number 0-100
---@field engine number 0-100
---@field body number 0-100
---@field tank? number 0-100
---@field mileage? number km
---@field insurance? { daysLeft: number, towing: number }
---@field impound? PhoneVehicleImpound
---@field shared? { owner: string } shared with me, owner name
---@field sharedWith? { cid: string, name: string }[] my vehicle shared with others
---@field job? string
---@field nickname? string
---@field favorite boolean
---@field colors? { primary: number[] } rgb

---Server-side vehicle record: the UI shape plus what spawning and locating need.
---@class GarageEntry
---@field vehicle PhoneVehicle
---@field props table decoded vehicle properties (never sent to the UI)
---@field ownerCid string
---@field rawPlate? string plate exactly as the framework table stores it
---@field parked? { x: number, y: number } parked slot position (realparking)
---@field lastCoords? { x: number, y: number } last saved position (qbx)
---@field vehicleId? number qbx player_vehicles id
---@field entity? number live entity when the vehicle is out
---@field modelClass? number GTA vehicle class reported by the owner client during a valet check

---@class GarageLocation
---@field key string
---@field label string
---@field x number
---@field y number
---@field impound boolean
---@field fee? number
---@field kind "car"|"air"|"boat"|"any"
---@field jobs? string[]

---@class GarageBackend
---@field list fun(citizenid: string, job?: string, from?: vector3): GarageEntry[]
---@field canTakeOut fun(): boolean
---@field takeOut fun(entry: GarageEntry, entity: number): boolean
---@field spawn? fun(source: number, entry: GarageEntry, point: { x: number, y: number, z: number, h: number }): number? backends that spawn the vehicle themselves (look, fuel, keys)

---@class PhoneGarageValetConfig
---@field enabled boolean
---@field basePrice number
---@field perKm number
---@field maxDistance number meters, 0 = no limit
---@field cooldownSeconds number
---@field spawnDistanceMin number meters
---@field spawnDistanceMax number meters
---@field allowImpounded boolean
---@field allowShared boolean

---@class PhoneGarageRemoteConfig
---@field enabled boolean
---@field range number meters
---@field actions { lock: boolean, lights: boolean, engine: boolean }
---@field lockSound? { name: string, volume?: number, maxDistance?: number } lock/unlock beep file (tgiann-sounds or interact-sound)

---@alias PhoneGarageKeySystem "auto"|"tgiann-hotwire"|"qbx_vehiclekeys"|"qb-vehiclekeys"|"wasabi_carlock"|"none"

---@class PhoneGarageConfig
---@field keys PhoneGarageKeySystem
---@field valet PhoneGarageValetConfig
---@field remote PhoneGarageRemoteConfig
---@field useTgiannRealparking boolean

---@class PhoneClockSound
---@field id string file name inside sounds/ without .ogg
---@field label string

---@class PhoneClockPresetConfig
---@field label string
---@field seconds number

---@class PhoneClockConfig
---@field snoozeMinutes number
---@field ringSeconds number
---@field maxAlarms number
---@field maxCities number
---@field maxPresets number
---@field sounds PhoneClockSound[]
---@field defaultCities { city: string }[]
---@field defaultPresets PhoneClockPresetConfig[]

---@class PhoneHealthHeartRateConfig
---@field rest number
---@field vehicle number
---@field walk number
---@field run number
---@field sprint number
---@field swim number
---@field cycleBase number
---@field cyclePerMs number
---@field fatigue number
---@field injured number
---@field max number

---@class PhoneHealthGoals
---@field move number active kcal
---@field exercise number minutes
---@field stand number hours
---@field steps number

---@class PhoneHealthConfig
---@field flushSeconds number
---@field strideWalk number
---@field strideRun number
---@field bodyWeight number
---@field heartRate PhoneHealthHeartRateConfig
---@field goals PhoneHealthGoals
---@field keepDays number
---@field leaderboardSize number

---@class PhoneAppCall
---@field app string app id the call belongs to (the pulse opens this app)
---@field id number|string call id, handed back with every pulse action
---@field name string caller / callee name
---@field avatarUrl? string
---@field status "ringing"|"active"
---@field direction "incoming"|"outgoing"
---@field elapsed? number seconds since the call was answered
---@field muted? boolean
---@field speaker? boolean
---@field minimized? boolean the app shows its call minimized (the pulse carries it while the app is in front)
