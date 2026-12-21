---@alias PhoneContactStore "sim"|"phone"|"account"

---@class (exact) PhoneContact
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

---@class (exact) PhoneContactsResult
---@field ok boolean
---@field contacts? PhoneContact[]

---@class (exact) PhoneContactSaveResult : PhoneOkResult
---@field contact? PhoneContact
---@field merged? boolean
---@field removedId? number

---An admin People tool answer: errKey / msgKey are lang keys.
---@class (exact) PhoneAdminPeopleResult
---@field ok boolean
---@field errKey? string
---@field msgKey? string
---@field password? string
