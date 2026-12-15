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
---@field parent? string id of the app it opens inside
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

---The App Market's first load.








---An install or uninstall answer, with the account's installs after it.




-- built from apps.tlua by cfx-lua-ls
