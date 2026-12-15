---@class MailConfig
---@field maxMessageLength number max characters in a mail written on the phone
---@field maxAttachments number max pictures in one mail
---@field allowExtraAccounts boolean players can create and sign in to extra mail accounts
---@field maxExtraAccounts number extra mail accounts one phone can be signed in to
---@field deleteToTrash boolean deleted mails go to Trash first instead of being removed right away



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
---@field maxAttachments integer
---@field maxMessageLength integer
---@field allowExtraAccounts boolean
---@field maxExtraAccounts integer
---@field deleteToTrash boolean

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
-- built from mail.tlua by cfx-lua-ls
