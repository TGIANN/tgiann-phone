---@class (exact) LbCheck
---@field event string lb-phone check event ("postBirdy"...)
---@field handler function|table only an explicit false blocks (a function of another resource arrives as a table)
---@field resource string resource that added the check (removed when it stops)

---@class (exact) LbCallbackOptions
---@field preventSpam? boolean one call at a time per player
---@field rateLimit? number calls per player per minute
---@field defaultReturn? any value sent back when the call is blocked or the player has no phone number

---@class (exact) LbCallbackEntry
---@field handler function
---@field options LbCallbackOptions
---@field base boolean BaseCallback: handler gets (source, phoneNumber, ...)
---@field resource string
---@field busy table<number, boolean>
---@field calls table<number, { count: number, resetAt: number }>
---@field eventData? table AddEventHandler result, removed when the resource stops

---@class (exact) LbPendingRequest
---@field source number
---@field resolve fun(...any)

---@class (exact) LbNotificationButton
---@field title string
---@field event? string
---@field server? boolean
---@field data any
---@field remove? boolean

---@class (exact) LbNotification
---@field app? string lb-phone app id ("Mail", "Twitter"...)
---@field title string
---@field content? string
---@field thumbnail? string
---@field avatar? string
---@field showAvatar? boolean
---@field customData? { buttons: LbNotificationButton[] }

---@class (exact) LbCallData
---@field callId number
---@field started number os.time() of the call start
---@field answered boolean
---@field videoCall boolean
---@field hideCallerId boolean
---@field company? string
---@field caller { source?: number, number: string, nearby: number[] }
---@field callee { source?: number, number?: string, nearby: number[] }

---@class (exact) LbBirdyPost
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
