local PAGE_SIZE = 30
local MAX_SUBJECT = 100
local MAX_ADDRESS = 80
local MAX_SENDER = 80
local MAX_QUERY = 60
local MAX_IDS = 100
local MAX_ACTIONS = 5
local MAX_ACTION_LABEL = 40
local MAX_ACTION_EVENT = 120
local MAX_SCRIPT_MESSAGE = 20000
local MAX_ATTACHMENT_URL = 255
local PREVIEW_LENGTH = 140
local SEND_COOLDOWN_MS = 2000
local MIN_LOCAL = 3
local MAX_LOCAL = 30
local MIN_PASSWORD = 6
local MAX_PASSWORD = 40
local MAX_FAILED_LOGINS = 5
local LOGIN_COOLDOWN_SECONDS = 60
local FOLDERS = { inbox = true, sent = true, trash = true }
local DOMAIN = config.emailDomain:lower()
local DOMAIN_PATTERN = DOMAIN:gsub("%p", "%%%0")
local SUMMARY_COLUMNS = "m.id, m.sender, m.sender_name, m.recipient, m.subject, LEFT(m.message, 200) AS preview, m.created_at, m.attachments IS NOT NULL AS has_attachments, m.actions IS NOT NULL AS has_actions, b.folder, b.is_read"
local FULL_COLUMNS = "m.id, m.sender, m.sender_name, m.recipient, m.subject, m.message, m.attachments, m.actions, m.created_at, b.folder, b.is_read"

MailService = {}

---@type table<number, boolean>
local loadedSources = {}
---@type table<number, MailLogins>
local loginCache = {}
---@type table<number, number>
local sendBlockedUntil = {}
---@type table<number, { count: number, blockedUntil: number }>
local failedLogins = {}

---@param value any
---@return boolean
local function isTrue(value)
    return value == true or value == 1
end

---@param value any
---@return string
local function trim(value)
    return TrimText(value) or ""
end

---@param text string
---@return integer
local function charLength(text)
    return utf8.len(text) or #text
end

---@param text string
---@param limit integer
---@return string
local function utf8Sub(text, limit)
    local length = utf8.len(text)
    if not length then return text:sub(1, limit) end
    if length <= limit then return text end
    return text:sub(1, utf8.offset(text, limit + 1) - 1)
end

---@param count integer
---@return string
local function placeholders(count)
    return string.rep("?,", count):sub(1, -2)
end

---@param value any
---@return any[]
local function decodeList(value)
    if type(value) ~= "string" then return {} end
    local decoded = json.decode(value)
    return type(decoded) == "table" and decoded or {}
end

---@param value any
---@return integer?
local function toId(value)
    local number = tonumber(value)
    if not number or number ~= number or number < 1 or number >= 2147483648 then return nil end
    return math.floor(number)
end

---@param errorKey string
---@return { ok: boolean, error: string }
local function fail(errorKey)
    return { ok = false, error = errorKey }
end

---Returns `address`, `localPart`.
---@param value any
---@return string?, string?
local function normalizeAddress(value)
    if type(value) ~= "string" then return nil end
    local address = trim(value):lower()
    if not address:find("@", 1, true) then address = address .. "@" .. DOMAIN end
    if #address > MAX_ADDRESS then return nil end
    local localPart = address:match("^([%w%._%-]+)@" .. DOMAIN_PATTERN .. "$")
    if not localPart then return nil end
    return address, localPart
end

---@param value any
---@return string?
local function normalizeNewAddress(value)
    local address, localPart = normalizeAddress(value)
    if not address or not localPart then return nil end
    if #localPart < MIN_LOCAL or #localPart > MAX_LOCAL then return nil end
    if localPart:sub(1, 1) == "." or localPart:sub(-1) == "." or localPart:find("..", 1, true) then return nil end
    return address
end

---@param password any
---@return boolean
local function isValidPassword(password)
    return type(password) == "string" and #password >= MIN_PASSWORD and #password <= MAX_PASSWORD
end

---@param address string
---@return table?
local function getExtraAccount(address)
    return MySQL.single.await("SELECT id, address, password FROM tgiann_phone_mail_accounts WHERE address = ?", { address })
end

---@param address string
---@return boolean
local function addressExists(address)
    if Accounts.getByEmail(address) then return true end
    return MySQL.scalar.await("SELECT 1 FROM tgiann_phone_mail_accounts WHERE address = ?", { address }) ~= nil
end

---@param account PhoneAccount
---@return string
local function primaryAddress(account)
    return account.email:lower()
end

---@param accountId number
---@return MailLogins
local function getLogins(accountId)
    local cached = loginCache[accountId]
    if cached then return cached end
    ---@type { address: string, active: number }[]
    local rows = MySQL.query.await(
        "SELECT address, active FROM tgiann_phone_mail_logins WHERE account_id = ? ORDER BY created_at, address",
        { accountId }
    )
    ---@type MailLogins
    local logins = { list = {}, set = {} }
    for i = 1, #rows do
        local address = rows[i].address:lower()
        logins.list[#logins.list + 1] = address
        logins.set[address] = true
        if isTrue(rows[i].active) then logins.active = address end
    end
    loginCache[accountId] = loginCache[accountId] or logins
    return loginCache[accountId]
end

---@param account PhoneAccount
---@param address string
---@return boolean
local function accountHasAddress(account, address)
    if primaryAddress(account) == address then return true end
    return getLogins(account.id).set[address] == true
end

---@param account PhoneAccount
---@return string
local function activeAddress(account)
    return getLogins(account.id).active or primaryAddress(account)
end

---@param accountId number
---@param address string
local function addLogin(accountId, address)
    local logins = getLogins(accountId)
    MySQL.update.await("UPDATE tgiann_phone_mail_logins SET active = 0 WHERE account_id = ?", { accountId })
    MySQL.insert.await(
        "INSERT INTO tgiann_phone_mail_logins (account_id, address, active, created_at) VALUES (?, ?, 1, ?) ON DUPLICATE KEY UPDATE active = 1",
        { accountId, address, os.time() * 1000 }
    )
    if not logins.set[address] then
        logins.set[address] = true
        logins.list[#logins.list + 1] = address
    end
    logins.active = address
end

---@param accountId number
---@param address string
local function removeLogin(accountId, address)
    local logins = getLogins(accountId)
    MySQL.update.await("DELETE FROM tgiann_phone_mail_logins WHERE account_id = ? AND address = ?", { accountId, address })
    logins.set[address] = nil
    for i = #logins.list, 1, -1 do
        if logins.list[i] == address then table.remove(logins.list, i) end
    end
    if logins.active == address then logins.active = nil end
end

---@param account PhoneAccount
---@param address string
local function setActive(account, address)
    local logins = getLogins(account.id)
    if address == primaryAddress(account) then
        MySQL.update.await("UPDATE tgiann_phone_mail_logins SET active = 0 WHERE account_id = ?", { account.id })
        logins.active = nil
        return
    end
    MySQL.update.await(
        "UPDATE tgiann_phone_mail_logins SET active = IF(address = ?, 1, 0) WHERE account_id = ?",
        { address, account.id }
    )
    logins.active = address
end

---@param account PhoneAccount
---@return MailBoot
local function buildBoot(account)
    local primary = primaryAddress(account)
    local logins = getLogins(account.id)
    local addresses = { primary }
    for i = 1, #logins.list do
        addresses[#addresses + 1] = logins.list[i]
    end
    local rows = MySQL.query.await(
        "SELECT address, COUNT(*) AS unread FROM tgiann_phone_mail_boxes WHERE folder = 'inbox' AND is_read = 0 AND address IN (" .. placeholders(#addresses) .. ") GROUP BY address",
        addresses
    )
    ---@type table<string, number>
    local unread = {}
    for i = 1, #rows do
        unread[rows[i].address:lower()] = rows[i].unread
    end
    local accounts = {}
    for i = 1, #addresses do
        accounts[i] = { address = addresses[i], primary = i == 1, unread = unread[addresses[i]] or 0 }
    end
    return {
        accounts = accounts,
        active = logins.active or primary,
        domain = config.emailDomain,
        maxAttachments = config.mail.maxAttachments,
        maxMessageLength = config.mail.maxMessageLength,
        allowExtraAccounts = config.mail.allowExtraAccounts == true,
        maxExtraAccounts = config.mail.maxExtraAccounts,
        deleteToTrash = config.mail.deleteToTrash == true,
    }
end

---@param source number
---@return PhoneSession?
local function readySession(source)
    if not PhoneApps.isEnabled("mail") then return nil end
    return Sessions.getReady(source)
end

---@param session PhoneSession
---@param value any
---@return string?
local function resolveOwned(session, value)
    local address = normalizeAddress(value)
    if not address or not accountHasAddress(session.account, address) then return nil end
    return address
end

---@param list any
---@return number[]
local function sanitizeIds(list)
    ---@type integer[]
    local ids = {}
    if type(list) ~= "table" then return ids end
    for i = 1, math.min(#list, MAX_IDS) do
        local id = toId(list[i])
        if id then ids[#ids + 1] = id end
    end
    return ids
end

---@param address string
---@param delta MailDelta
---@param exceptSource? number
local function pushToAddress(address, delta, exceptSource)
    ---@type number[]
    local targets = {}
    for source in pairs(loadedSources) do
        if source ~= exceptSource then targets[#targets + 1] = source end
    end
    for i = 1, #targets do
        local session = Sessions.bySource[targets[i]]
        if session and loadedSources[targets[i]] and session.status == "ready" and session.account and accountHasAddress(session.account, address) then
            TriggerClientEvent("tgiann-phone:mailDelta", targets[i], delta)
        end
    end
end

---@param text any
---@return string
local function toPreview(text)
    if type(text) ~= "string" then return "" end
    return utf8Sub(trim((text:gsub("%s+", " "))), PREVIEW_LENGTH)
end

---@param row table
---@return MailSummary
local function toSummary(row)
    return {
        id = row.id,
        sender = row.sender,
        senderName = row.sender_name,
        to = row.recipient,
        subject = row.subject,
        preview = toPreview(row.preview),
        time = row.created_at,
        read = isTrue(row.is_read),
        hasAttachments = isTrue(row.has_attachments),
        hasActions = isTrue(row.has_actions),
        folder = row.folder,
    }
end

---@param row table
---@return Mail
local function toMail(row)
    local attachments = decodeList(row.attachments)
    local storedActions = decodeList(row.actions)
    local actions = {}
    for i = 1, #storedActions do
        actions[i] = { index = i, label = storedActions[i].label }
    end
    return {
        id = row.id,
        sender = row.sender,
        senderName = row.sender_name,
        to = row.recipient,
        subject = row.subject,
        preview = toPreview(row.message),
        time = row.created_at,
        read = isTrue(row.is_read),
        hasAttachments = #attachments > 0,
        hasActions = #actions > 0,
        folder = row.folder,
        message = row.message or "",
        attachments = attachments,
        actions = actions,
    }
end

---Returns `urls`, `errorKey`.
---@param list any
---@param strict boolean
---@return string[]?, string?
local function sanitizeAttachments(list, strict)
    ---@type string[]
    local urls = {}
    if list == nil then return urls end
    if type(list) ~= "table" then
        if strict then return nil, "UI_MAIL_ERR_ATTACHMENT" end
        return urls
    end
    ---@type any[]
    local items = list
    for i = 1, #items do
        local raw = items[i]
        local url = type(raw) == "string" and #raw <= MAX_ATTACHMENT_URL and IsImageUrlAllowed(raw) or nil
        if url and url ~= "" then
            if #urls >= config.mail.maxAttachments then
                if strict then return nil, "UI_MAIL_ERR_TOO_MANY_ATTACHMENTS" end
                break
            end
            urls[#urls + 1] = url
        elseif strict then
            return nil, "UI_MAIL_ERR_ATTACHMENT"
        end
    end
    return urls
end

---@param list any
---@return MailAction[]
local function sanitizeActions(list)
    local actions = {}
    if type(list) ~= "table" then return actions end
    ---@type table<string, any>[]
    local entries = list
    for i = 1, #entries do
        local entry = entries[i]
        if type(entry) == "table" and type(entry.data) == "table" and type(entry.data.event) == "string" and entry.data.event ~= "" then
            local label = entry.label or entry.name
            label = (type(label) == "string" or type(label) == "number") and utf8Sub(tostring(label), MAX_ACTION_LABEL) or tostring(#actions + 1)
            actions[#actions + 1] = {
                label = label,
                data = {
                    event = entry.data.event:sub(1, MAX_ACTION_EVENT),
                    isServer = entry.data.isServer == true,
                    data = entry.data.data,
                },
            }
            if #actions >= MAX_ACTIONS then break end
        end
    end
    return actions
end

---@param address string
---@param localPart string
---@return string
local function mailboxDisplayName(address, localPart)
    local account = Accounts.getByEmail(address)
    local profileName = account and account.settings and account.settings.profileName
    if type(profileName) == "string" and profileName ~= "" then return utf8Sub(profileName, MAX_SENDER) end
    return localPart
end

---Returns `sender`, `senderName`, `isMailbox`.
---@param from any
---@return string, string, boolean
local function resolveScriptSender(from)
    local address, localPart
    if type(from) == "string" and from:find("@", 1, true) then
        address, localPart = normalizeAddress(from)
    end
    if address and localPart and addressExists(address) then
        return address, mailboxDisplayName(address, localPart), true
    end
    local name = utf8Sub(trim(from), MAX_SENDER)
    if name == "" then name = t("MAIL_SYSTEM_SENDER") end
    return name, name, false
end

---@param address string
---@return PhoneAccount[]
local function recipientAccounts(address)
    ---@type PhoneAccount[], table<number, true>
    local list, seen = {}, {}
    local primary = Accounts.getByEmail(address)
    if primary then
        list[1] = primary
        seen[primary.id] = true
    end
    local rows = MySQL.query.await("SELECT account_id FROM tgiann_phone_mail_logins WHERE address = ?", { address })
    for i = 1, #rows do
        local accountId = rows[i].account_id
        if not seen[accountId] then
            seen[accountId] = true
            local account = Accounts.getById(accountId)
            if account then list[#list + 1] = account end
        end
    end
    return list
end

---@param mailIds number[]
local function purgeOrphans(mailIds)
    if #mailIds == 0 then return end
    MySQL.update.await(
        "DELETE m FROM tgiann_phone_mails m LEFT JOIN tgiann_phone_mail_boxes b ON b.mail_id = m.id WHERE m.id IN (" .. placeholders(#mailIds) .. ") AND b.mail_id IS NULL",
        mailIds
    )
end

---Returns `ok`, `idOrError`, `copy`.
---@param data MailSendData
---@param player? { source: number, address: string, accountId: number }
---@return boolean, number|string, MailSummary?
local function deliver(data, player)
    local strict = player ~= nil
    local to = normalizeAddress(data.to)
    if not to or not addressExists(to) then return false, "UI_MAIL_ERR_NO_RECIPIENT" end

    local subject = trim(data.subject)
    if strict and charLength(subject) > MAX_SUBJECT then return false, "UI_MAIL_ERR_SUBJECT" end
    subject = utf8Sub(subject, MAX_SUBJECT)

    local message = trim(data.message)
    if strict and charLength(message) > config.mail.maxMessageLength then return false, "UI_MAIL_ERR_TOO_LONG" end
    message = utf8Sub(message, MAX_SCRIPT_MESSAGE)

    local attachments, attachmentError = sanitizeAttachments(data.attachments, strict)
    if not attachments then return false, attachmentError or "UI_MAIL_ERR_ATTACHMENT" end
    if message == "" and subject == "" and #attachments == 0 then return false, "UI_MAIL_ERR_EMPTY" end

    local actions = strict and {} or sanitizeActions(data.actions)

    local sender, senderName, isMailbox
    if player then
        local _, localPart = normalizeAddress(player.address)
        sender, senderName, isMailbox = player.address, mailboxDisplayName(player.address, localPart or player.address), true
    else
        sender, senderName, isMailbox = resolveScriptSender(data.from)
    end

    local replyTo = toId(data.replyTo)

    local now = os.time() * 1000
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_mails (sender, sender_name, recipient, subject, message, attachments, actions, reply_to, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        {
            sender, senderName, to, subject, message,
            #attachments > 0 and json.encode(attachments) or nil,
            #actions > 0 and json.encode(actions) or nil,
            replyTo, now,
        }
    )
    if not id then return false, "UI_MAIL_ERR_FAILED" end

    local selfSend = isMailbox and sender == to
    local keepSentCopy = isMailbox and not selfSend
    if keepSentCopy then
        MySQL.insert.await(
            "INSERT INTO tgiann_phone_mail_boxes (mail_id, address, origin, folder, is_read, created_at) VALUES (?, ?, 'inbox', 'inbox', 0, ?), (?, ?, 'sent', 'sent', 1, ?)",
            { id, to, now, id, sender, now }
        )
    else
        MySQL.insert.await(
            "INSERT INTO tgiann_phone_mail_boxes (mail_id, address, origin, folder, is_read, created_at) VALUES (?, ?, 'inbox', 'inbox', 0, ?)",
            { id, to, now }
        )
    end

    ---@type { id: number, sender: string, sender_name: string, recipient: string, subject: string, preview: string, created_at: integer, has_attachments: boolean, has_actions: boolean, folder?: string, is_read?: boolean }
    local base = {
        id = id,
        sender = sender,
        sender_name = senderName,
        recipient = to,
        subject = subject,
        preview = message,
        created_at = now,
        has_attachments = #attachments > 0,
        has_actions = #actions > 0,
    }
    base.folder, base.is_read = "inbox", false
    local inboxCopy = toSummary(base)
    local sentCopy
    if keepSentCopy then
        base.folder, base.is_read = "sent", true
        sentCopy = toSummary(base)
    end

    local exceptSource = player and player.source or nil
    pushToAddress(to, { type = "new", address = to, mail = inboxCopy }, selfSend and exceptSource or nil)
    if sentCopy then
        pushToAddress(sender, { type = "new", address = sender, mail = sentCopy }, exceptSource)
    end

    local notifyMessage = subject ~= "" and subject or (message ~= "" and toPreview(message)) or t("MAIL_NO_SUBJECT")
    for _, account in ipairs(recipientAccounts(to)) do
        if not (selfSend and player and player.accountId == account.id) then
            Notifications.add(account, {
                app = "mail",
                category = "mail",
                title = senderName,
                message = notifyMessage,
                clickData = { app = "mail", id = id, address = to },
            })
        end
    end

    ---@type MailRecord
    local record = {
        id = id,
        to = to,
        sender = sender,
        subject = subject,
        message = message,
        attachments = attachments,
        actions = actions,
        timestamp = now,
    }
    TriggerEvent("tgiann-phone:hook:mailSent", record)

    return true, id, sentCopy or inboxCopy
end

---Returns `ok`, `idOrError`.
---@param data MailSendData
---@return boolean, number|string
function MailService.send(data)
    if not PhoneApps.isEnabled("mail") then return false, "UI_MAIL_ERR_DISABLED" end
    if type(data) ~= "table" then return false, "UI_MAIL_ERR_FAILED" end
    local ok, result = deliver(data, nil)
    return ok, result
end

---`address`: full address or local part.
---Returns `ok`, `reason` (UI_MAIL_ERR_* lang key).
---@param address any
---@param password any
---@return boolean, string?
function MailService.createAccount(address, password)
    local normalized = normalizeNewAddress(address)
    if not normalized then return false, "UI_MAIL_ERR_INVALID_ADDRESS" end
    if not isValidPassword(password) then return false, "UI_MAIL_ERR_INVALID_PASSWORD" end
    if addressExists(normalized) then return false, "UI_MAIL_ERR_TAKEN" end
    local id = MySQL.insert.await(
        "INSERT IGNORE INTO tgiann_phone_mail_accounts (address, password, created_at) VALUES (?, ?, ?)",
        { normalized, password, os.time() * 1000 }
    )
    if not id or id == 0 then return false, "UI_MAIL_ERR_TAKEN" end
    return true
end

---@param phoneNumber any
---@return string?
function MailService.getAddressByNumber(phoneNumber)
    if type(phoneNumber) ~= "string" and type(phoneNumber) ~= "number" then return nil end
    local account = Accounts.getByNumber(tostring(phoneNumber))
    return account and primaryAddress(account) or nil
end

---Lowercased full address (a bare local part gets the phone domain), nil when it is not valid.
---@param value any
---@return string?
function MailService.normalizeAddress(value)
    return (normalizeAddress(value))
end

---`address`: normalized address.
---@param address string
---@return boolean
function MailService.addressExists(address)
    return addressExists(address)
end

---Addresses signed in on the phone account, its phone e-mail first.
---@param account PhoneAccount
---@return string[]
function MailService.addressesOf(account)
    local list = { primaryAddress(account) }
    for _, address in ipairs(getLogins(account.id).list) do
        if address ~= list[1] then list[#list + 1] = address end
    end
    return list
end

---@param id any
---@return boolean
function MailService.delete(id)
    id = toId(id)
    if not id then return false end
    ---@type { address: string }[]
    local rows = MySQL.query.await("SELECT address FROM tgiann_phone_mail_boxes WHERE mail_id = ?", { id })
    local affected = MySQL.update.await("DELETE FROM tgiann_phone_mails WHERE id = ?", { id })
    MySQL.update.await("DELETE FROM tgiann_phone_mail_boxes WHERE mail_id = ?", { id })
    for i = 1, #rows do
        local address = rows[i].address:lower()
        pushToAddress(address, { type = "deleted", address = address, ids = { id } })
    end
    return affected > 0
end

---@param source number
---@return string?
function MailService.getAccountForSource(source)
    local session = readySession(source)
    if not session then return nil end
    return activeAddress(session.account)
end

---Extra accounts: signs the address out of every phone unless dontLogOut. A phone email changes its phone account password.
---@param address any
---@param password any
---@param dontLogOut? boolean
---@return boolean
function MailService.changePassword(address, password, dontLogOut)
    local normalized = normalizeAddress(address)
    if not normalized or not isValidPassword(password) then return false end
    local extra = getExtraAccount(normalized)
    if extra then
        MySQL.update.await("UPDATE tgiann_phone_mail_accounts SET password = ? WHERE id = ?", { password, extra.id })
        if not dontLogOut then
            MySQL.update.await("DELETE FROM tgiann_phone_mail_logins WHERE address = ?", { normalized })
        end
        return true
    end
    local account = Accounts.getByEmail(normalized)
    if not account then return false end
    MySQL.update.await("UPDATE tgiann_phone_accounts SET password = ? WHERE id = ?", { password, account.id })
    account.password = password
    return true
end

---@param source number
---@return boolean
local function isLoginThrottled(source)
    local entry = failedLogins[source]
    return entry ~= nil and os.time() < entry.blockedUntil
end

---@param source number
local function registerLoginFailure(source)
    local entry = failedLogins[source] or { count = 0, blockedUntil = 0 }
    entry.count += 1
    if entry.count >= MAX_FAILED_LOGINS then
        entry.count = 0
        entry.blockedUntil = os.time() + LOGIN_COOLDOWN_SECONDS
    end
    failedLogins[source] = entry
end

lib.callback.register("tgiann-phone:mailBoot", function(source)
    local session = readySession(source)
    if not session then return { accounts = {}, active = "", domain = config.emailDomain } end
    loadedSources[source] = true
    return buildBoot(session.account)
end)

lib.callback.register("tgiann-phone:mailList",
    ---@param data any
    function(source, data)
        local empty = { mails = {}, hasMore = false }
        local session = readySession(source)
        if not session or type(data) ~= "table" or not FOLDERS[data.folder] then return empty end
        local address = resolveOwned(session, data.address)
        if not address then return empty end
        loadedSources[source] = true

        local offset = type(data.offset) == "number" and data.offset == data.offset and math.floor(math.min(math.max(data.offset, 0), 100000)) or 0
        local sql = "SELECT " .. SUMMARY_COLUMNS .. " FROM tgiann_phone_mail_boxes b JOIN tgiann_phone_mails m ON m.id = b.mail_id WHERE b.address = ? AND b.folder = ?"
        local params = { address, data.folder }
        local query = trim(data.query)
        if query ~= "" then
            local like = "%" .. (utf8Sub(query, MAX_QUERY):gsub("[%%_\\]", "\\%0")) .. "%"
            sql = sql .. " AND (m.subject LIKE ? OR m.sender LIKE ? OR m.sender_name LIKE ? OR m.message LIKE ?)"
            params[#params + 1] = like
            params[#params + 1] = like
            params[#params + 1] = like
            params[#params + 1] = like
        end
        sql = sql .. " ORDER BY b.created_at DESC, b.mail_id DESC LIMIT ? OFFSET ?"
        params[#params + 1] = PAGE_SIZE + 1
        params[#params + 1] = offset

        ---@type table<string, any>[]
        local rows = MySQL.query.await(sql, params)
        ---@type table<integer, MailSummary>
        local mails = {}
        for i = 1, math.min(#rows, PAGE_SIZE) do
            mails[i] = toSummary(rows[i])
        end
        return { mails = mails, hasMore = #rows > PAGE_SIZE }
    end)

lib.callback.register("tgiann-phone:mailGet",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return nil end
        local address = resolveOwned(session, data.address)
        local id = toId(data.id)
        if not address or not id then return nil end

        local row = MySQL.single.await(
            "SELECT " .. FULL_COLUMNS .. " FROM tgiann_phone_mail_boxes b JOIN tgiann_phone_mails m ON m.id = b.mail_id WHERE b.address = ? AND b.mail_id = ?",
            { address, id }
        )
        if not row then return nil end
        loadedSources[source] = true

        if not isTrue(row.is_read) then
            MySQL.update.await("UPDATE tgiann_phone_mail_boxes SET is_read = 1 WHERE address = ? AND mail_id = ?", { address, id })
            row.is_read = true
            pushToAddress(address, { type = "read", address = address, ids = { id }, read = true }, source)
        end
        return toMail(row)
    end)

lib.callback.register("tgiann-phone:mailSend",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return fail("UI_MAIL_ERR_FAILED") end
        local from = resolveOwned(session, data.from)
        if not from then return fail("UI_MAIL_ERR_FAILED") end

        local now = GetGameTimer()
        if (sendBlockedUntil[source] or 0) > now then return fail("UI_MAIL_ERR_RATE_LIMIT") end
        sendBlockedUntil[source] = now + SEND_COOLDOWN_MS
        loadedSources[source] = true

        local ok, result, mail = deliver({
            to = data.to,
            subject = data.subject,
            message = data.message,
            attachments = data.attachments,
            replyTo = data.replyTo,
        }, { source = source, address = from, accountId = session.account.id })
        if not ok then
            sendBlockedUntil[source] = nil
            return fail(tostring(result))
        end
        return { ok = true, mail = mail }
    end)

lib.callback.register("tgiann-phone:mailDelete",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return { ok = false } end
        local address = resolveOwned(session, data.address)
        if not address then return { ok = false } end
        local ids = sanitizeIds(data.ids)
        if #ids == 0 then return { ok = true } end

        local marks = placeholders(#ids)
        local params = { address, table.unpack(ids) }
        if config.mail.deleteToTrash then
            MySQL.update.await("DELETE FROM tgiann_phone_mail_boxes WHERE address = ? AND folder = 'trash' AND mail_id IN (" .. marks .. ")", params)
            MySQL.update.await("UPDATE tgiann_phone_mail_boxes SET folder = 'trash' WHERE address = ? AND mail_id IN (" .. marks .. ")", params)
        else
            MySQL.update.await("DELETE FROM tgiann_phone_mail_boxes WHERE address = ? AND mail_id IN (" .. marks .. ")", params)
        end
        purgeOrphans(ids)
        pushToAddress(address, { type = "deleted", address = address, ids = ids }, source)
        return { ok = true }
    end)

lib.callback.register("tgiann-phone:mailRestore",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return { ok = false } end
        local address = resolveOwned(session, data.address)
        if not address then return { ok = false } end
        local ids = sanitizeIds(data.ids)
        if #ids == 0 then return { ok = true } end

        MySQL.update.await(
            "UPDATE tgiann_phone_mail_boxes SET folder = origin WHERE address = ? AND folder = 'trash' AND mail_id IN (" .. placeholders(#ids) .. ")",
            { address, table.unpack(ids) }
        )
        return { ok = true }
    end)

lib.callback.register("tgiann-phone:mailMarkRead",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return { ok = false } end
        local address = resolveOwned(session, data.address)
        if not address then return { ok = false } end
        local ids = sanitizeIds(data.ids)
        if #ids == 0 then return { ok = true } end

        local read = data.read ~= false
        MySQL.update.await(
            "UPDATE tgiann_phone_mail_boxes SET is_read = ? WHERE address = ? AND mail_id IN (" .. placeholders(#ids) .. ")",
            { read and 1 or 0, address, table.unpack(ids) }
        )
        pushToAddress(address, { type = "read", address = address, ids = ids, read = read }, source)
        return { ok = true }
    end)

lib.callback.register("tgiann-phone:mailAction",
    ---@param data any
    ---@return MailActionData?
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return nil end
        local address = resolveOwned(session, data.address)
        local id = toId(data.id)
        local index = toId(data.index)
        if not address or not id or not index then return nil end

        ---@type string?
        local stored = MySQL.scalar.await(
            "SELECT m.actions FROM tgiann_phone_mail_boxes b JOIN tgiann_phone_mails m ON m.id = b.mail_id WHERE b.address = ? AND b.mail_id = ?",
            { address, id }
        )
        local action = decodeList(stored)[index]
        if type(action) ~= "table" or type(action.data) ~= "table" or type(action.data.event) ~= "string" then return nil end
        return { event = action.data.event, isServer = action.data.isServer == true, data = action.data.data }
    end)

lib.callback.register("tgiann-phone:mailAccountCreate",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return fail("UI_MAIL_ERR_FAILED") end
        if not config.mail.allowExtraAccounts then return fail("UI_MAIL_ERR_EXTRA_DISABLED") end
        if #getLogins(session.account.id).list >= config.mail.maxExtraAccounts then return fail("UI_MAIL_ERR_ACCOUNT_LIMIT") end

        local ok, reason = MailService.createAccount(data.address, data.password)
        if not ok then return fail(reason or "UI_MAIL_ERR_FAILED") end
        local address = normalizeNewAddress(data.address)
        if not address then return fail("UI_MAIL_ERR_FAILED") end
        addLogin(session.account.id, address)
        loadedSources[source] = true
        return { ok = true, boot = buildBoot(session.account) }
    end)

lib.callback.register("tgiann-phone:mailAccountLogin",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return fail("UI_MAIL_ERR_FAILED") end
        if not config.mail.allowExtraAccounts then return fail("UI_MAIL_ERR_EXTRA_DISABLED") end
        if isLoginThrottled(source) then return fail("UI_MAIL_ERR_THROTTLED") end

        local address = normalizeAddress(data.address)
        local extra = address and getExtraAccount(address)
        if not address or not extra or type(data.password) ~= "string" or extra.password ~= data.password then
            registerLoginFailure(source)
            return fail("UI_MAIL_ERR_WRONG_CREDENTIALS")
        end
        failedLogins[source] = nil

        if accountHasAddress(session.account, address) then
            setActive(session.account, address)
        else
            if #getLogins(session.account.id).list >= config.mail.maxExtraAccounts then return fail("UI_MAIL_ERR_ACCOUNT_LIMIT") end
            addLogin(session.account.id, address)
        end
        loadedSources[source] = true
        return { ok = true, boot = buildBoot(session.account) }
    end)

lib.callback.register("tgiann-phone:mailAccountLogout",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return fail("UI_MAIL_ERR_FAILED") end
        local address = resolveOwned(session, data.address)
        if not address then return fail("UI_MAIL_ERR_FAILED") end
        if address == primaryAddress(session.account) then return fail("UI_MAIL_ERR_PRIMARY") end

        removeLogin(session.account.id, address)
        return { ok = true, boot = buildBoot(session.account) }
    end)

lib.callback.register("tgiann-phone:mailSetActive",
    ---@param data any
    function(source, data)
        local session = readySession(source)
        if not session or type(data) ~= "table" then return fail("UI_MAIL_ERR_FAILED") end
        local address = resolveOwned(session, data.address)
        if not address then return fail("UI_MAIL_ERR_FAILED") end

        setActive(session.account, address)
        return { ok = true, boot = buildBoot(session.account) }
    end)

AddEventHandler("playerDropped", function()
    loadedSources[source] = nil
    sendBlockedUntil[source] = nil
    failedLogins[source] = nil
end)
