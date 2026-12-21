---tgiann-event exports the calendar calls. The resource is optional (the calendar
---reads it only while it runs), so its shapes are written here, as far as this
---resource reads them.

---@class (exact) TgiannEventFilter
---@field from? number epoch seconds
---@field to? number epoch seconds
---@field includePending? boolean

---@class (exact) TgiannEventType
---@field id string
---@field icon? string
---@field label? string|table<string, string> plain text or one text per language code

---@class (exact) TgiannEventCreate
---@field eventName string
---@field imgUrl string
---@field date number epoch ms
---@field selectedEventType string
---@field description string
---@field coords CalendarCoords

---@class (exact) TgiannEventStats
---@field pending? number events waiting for approval: admins only

---@export tgiann-event.IsAdmin fun(source: number):boolean
---@export tgiann-event.NeedsApproval fun():boolean
---@export tgiann-event.GetEvents fun(filter: TgiannEventFilter):TgiannEventRecord[]
---@export tgiann-event.GetEvent fun(id: number):TgiannEventRecord?
---@export tgiann-event.GetEventTypeList fun():TgiannEventType[]
---the new event's id, or nil and an error key
---@export tgiann-event.CreateEvent fun(source: number, data: TgiannEventCreate):number?, string?
---@export tgiann-event.DeleteEvent fun(source: number, id: number):boolean, string?
---@export tgiann-event.ApproveEvent fun(source: number, id: number):boolean, string?
---@export tgiann-event.GetStats fun(period: string):TgiannEventStats?
