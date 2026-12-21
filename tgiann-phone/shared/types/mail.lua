---@class (exact) MailConfig
---@field maxMessageLength number max characters in a mail written on the phone
---@field maxAttachments number max pictures in one mail
---@field allowExtraAccounts boolean players can create and sign in to extra mail accounts
---@field maxExtraAccounts number extra mail accounts one phone can be signed in to
---@field deleteToTrash boolean deleted mails go to Trash first instead of being removed right away

---@alias MailFolder "inbox"|"sent"|"trash"

---@class (exact) MailActionData
---@field event string
---@field isServer boolean
---@field data any

---@class (exact) MailAction
---@field label string
---@field data MailActionData

---@class (exact) MailPublicAction
---@field index number
---@field label string

---@class (exact) MailSendData
---@field to string recipient address
---@field from? string sender address, or the sender name for script mail
---@field subject? string
---@field message? string
---@field attachments? string[] image URLs
---@field actions? MailAction[]
---@field replyTo? number

---@class (exact) MailRecord
---@field id number
---@field to string
---@field sender string
---@field subject string
---@field message string
---@field attachments string[]
---@field actions MailAction[]
---@field timestamp number epoch ms

---@class (exact) MailSummary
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

---@class (exact) Mail : MailSummary
---@field message string
---@field attachments string[]
---@field actions MailPublicAction[]

---@class (exact) MailAccountEntry
---@field address string
---@field primary boolean
---@field unread number

---@class (exact) MailBoot
---@field accounts MailAccountEntry[]
---@field active string
---@field domain string
---@field maxAttachments integer
---@field maxMessageLength integer
---@field allowExtraAccounts boolean
---@field maxExtraAccounts integer
---@field deleteToTrash boolean

---@class (exact) MailListResult
---@field mails MailSummary[]
---@field hasMore boolean

---@class (exact) MailSendResult
---@field ok boolean
---@field error? string UI_MAIL_ERR_* lang key
---@field mail? MailSummary

---@class (exact) MailAccountResult
---@field ok boolean
---@field error? string UI_MAIL_ERR_* lang key
---@field boot? MailBoot

---@class (exact) MailDelta
---@field type "new"|"read"|"deleted"
---@field address string
---@field mail? MailSummary new only
---@field ids? number[] read and deleted
---@field read? boolean read only

---@class (exact) MailNotificationClickData
---@field app "mail"
---@field id number
---@field address string

---@class (exact) MailLogins
---@field list string[]
---@field set table<string, boolean>
---@field active? string

-- Server exports (server/exports)
