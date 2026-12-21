---@class (exact) CalendarReminderClickData
---@field type "calendar"
---@field key string Event key ("p:<id>")
---@field start number Event start (ms)
---@field allDay boolean
---@field location? string
---@field color? string Category color
---@field ["end"] number

---@class (exact) CalendarCategoryConfig
---@field id string lowercase id, label from the UI_CAL_CAT_<ID> lang key
---@field icon string Font Awesome icon name
---@field color string hex color
---@field label? string fallback label when the lang key is missing

---@class (exact) CalendarConfig
---@field useTgiannEvent boolean show and publish tgiann-event events while that resource is running
---@field maxPersonalEvents number personal events per phone account
---@field reminderOptions number[] reminder choices in minutes before the start
---@field categories CalendarCategoryConfig[]

---@class (exact) CalendarCoords
---@field x number
---@field y number
---@field z number

---@alias CalendarSource "personal"|"public"

---@class (exact) CalendarEvent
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

---@class (exact) CalendarCategory
---@field id string
---@field label string
---@field labels? table<string, string> per-language labels of tgiann-event types
---@field icon string
---@field color string

---@class (exact) CalendarBoot
---@field eventsEnabled boolean
---@field isAdmin boolean
---@field needApproval boolean
---@field categories CalendarCategory[]
---@field eventTypes CalendarCategory[]
---@field reminderOptions number[]

---@class (exact) CalendarSavePayload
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

---@class (exact) CalendarPublishPayload
---@field title string
---@field description string
---@field image string
---@field start number epoch ms
---@field category string
---@field coords CalendarCoords

---@class (exact) CalendarResult
---@field ok boolean
---@field error? string UI_CAL_* lang key
---@field event? CalendarEvent

---@class (exact) CalendarDelta
---@field type "upsert"|"remove"
---@field event? CalendarEvent upsert only
---@field key? string remove only

---@class (exact) TgiannEventRecord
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
