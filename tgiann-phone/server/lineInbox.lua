---Job line inbox: players text a job line (911...) in their normal Messages app, the line number is a plain sms
---address. Job members read and answer those chats in the Messages app's line tab ("smsline"), acting as the
---line: every reply goes out from the line number. The caller is masked by the line's revealName / revealNumber:
---members only ever see a label, replies go by conversation id.

local APP = "smsline"

LineInbox = {}

---Open line conversation of each member phone (no notification while looking at it).
---@type table<number, number>
local activeBySource = {}

---The line a player answers messages for (first one by number), nil when none.
---@param source number
---@return PhoneFixedLine?
function LineInbox.lineOf(source)
    local session = Sessions.getReady(source)
    if not session then return nil end
    local job = tgiLib.GetJobData(session.xPlayer)
    if not job then return nil end
    for _, line in ipairs(config.calls.fixedLines or {}) do
        if line.messages and (not line.onDuty or job.onDuty) then
            for _, name in ipairs(line.jobs) do
                if name == job.name then return line end
            end
        end
    end
    return nil
end

---Members whose line tab shows this line (a job on two lines answers the first one only, like LineInbox.lineOf).
---@param line PhoneFixedLine
---@return number[]
local function memberSources(line)
    ---@type number[]
    local sources = {}
    for _, source in ipairs(tgiLib.GetJobPlayers(line.jobs, line.onDuty == true)) do
        local served = LineInbox.lineOf(source)
        if served and served.number == line.number then sources[#sources + 1] = source end
    end
    return sources
end

---Phone profile names of caller numbers, one query.
---@param numbers string[]
---@return table<string, string>
local function namesOf(numbers)
    ---@type table<string, string>
    local names = {}
    if #numbers == 0 then return names end
    local rows = MySQL.query.await("SELECT number, holder_name FROM tgiann_phone_numbers WHERE number IN (?)", { numbers }) or {}
    for _, row in ipairs(rows) do
        if row.holder_name and row.holder_name ~= "" then names[row.number] = row.holder_name end
    end
    return names
end

---What members see instead of the caller's number: name and / or number by the line settings, a ticket number
---when the number is hidden (keeps every chat apart).
---@param line PhoneFixedLine
---@param conversationId number
---@param number string
---@param name? string
---@return string
local function labelOf(line, conversationId, number, name)
    local tail = line.revealNumber and FormatPhoneNumber(number) or t("LINE_TICKET", conversationId)
    if line.revealName and name then return ("%s · %s"):format(name, tail) end
    return tail
end

---@param message PhoneMessage
---@param line PhoneFixedLine
---@param label string
---@return PhoneMessage
local function masked(message, line, label)
    local copy = table.clone(message)
    copy.reactions = nil -- reactor addresses would show the caller number
    if copy.sender ~= line.number then copy.sender = label end
    if type(copy.replyTo) == "table" and copy.replyTo.sender and copy.replyTo.sender ~= line.number then
        copy.replyTo = table.clone(copy.replyTo)
        copy.replyTo.sender = label
    end
    return copy
end

---The caller of a line conversation (nil when the line is not in it).
---@param line PhoneFixedLine
---@param conversationId any
---@return string?
local function callerOf(line, conversationId)
    if type(conversationId) ~= "number" then return nil end
    -- sms chats only (the messenger reads its own app), one-to-one only
    local conversation = SmsMessenger.getConversation(line.number, conversationId)
    if not conversation or conversation.kind then return nil end
    return conversation.address
end

---A caller wrote to a line (sms onSent hook): live to every member phone, notification unless looking at it.
---@param fromAddress string
---@param toAddress string
---@param message PhoneMessage
function LineInbox.onSent(fromAddress, toAddress, message)
    local line = Calls.fixedLine(toAddress)
    if not line or not line.messages or Calls.fixedLine(fromAddress) then return end
    local label = labelOf(line, message.conversationId, fromAddress, line.revealName and namesOf({ fromAddress })[fromAddress] or nil)
    local live = masked(message, line, label)
    -- A chat a member archived comes back when the caller writes again
    SmsMessenger.setPrefs(line.number, message.conversationId, { archived = false })
    local members, banner = memberSources(line), {}
    if #members == 0 then return end
    lib.triggerClientEvent(PHONE_CHAT_EVENTS.message, members, APP, live)
    for _, source in ipairs(members) do
        if activeBySource[source] ~= message.conversationId then banner[#banner + 1] = source end
    end
    -- Live banner only, not stored per member: one event for the whole line, no row per member
    Notifications.addLive(banner, {
        app = "messages",
        category = "message",
        title = ("%s · %s"):format(line.label, label),
        message = NotificationTextOf(message),
        clickData = { app = APP, conversationId = message.conversationId, address = label },
    })
end

---A message of a line chat changed (the caller edited or deleted it): the open line tabs swap it in, masked.
---@param message PhoneMessage
---@param members string[]
function LineInbox.onUpdated(message, members)
    local line, caller
    for _, member in ipairs(members) do
        local found = Calls.fixedLine(member)
        if found then line = found else caller = member end
    end
    if not line or not caller or not line.messages then return end
    local targets = memberSources(line)
    if #targets == 0 then return end
    local label = labelOf(line, message.conversationId, caller, line.revealName and namesOf({ caller })[caller] or nil)
    lib.triggerClientEvent(PHONE_CHAT_EVENTS.updated, targets, APP, masked(message, line, label))
end

---Requests of the line tab: same shapes as a Messenger's handlers, the player acting as the line.
local api = { app = APP }

---@param source integer
---@param data any
---@return ChatConversationsResult
function api.handleConversations(source, data)
    local line = LineInbox.lineOf(source)
    if not line then return { ok = false } end
    local conversations, hasMore = SmsMessenger.getConversations(line.number, tonumber(data.offset) or 0)
    ---@type (string?)[]
    local numbers = {}
    for _, conversation in ipairs(conversations) do numbers[#numbers + 1] = conversation.address end
    local names = line.revealName and namesOf(numbers) or {}
    for _, conversation in ipairs(conversations) do
        local label = labelOf(line, conversation.id, conversation.address, names[conversation.address])
        conversation.address = label
        conversation.peerReadId = 0
        if conversation.lastMessage then conversation.lastMessage = masked(conversation.lastMessage, line, label) end
    end
    return { ok = true, address = line.number, conversations = conversations, hasMore = hasMore }
end

---@param source integer
---@param data any
---@return ChatMessagesResult
function api.handleMessages(source, data)
    local line = LineInbox.lineOf(source)
    local caller = line and callerOf(line, data.conversationId)
    if not caller then return { ok = false } end
    local messages, hasMore = SmsMessenger.getMessages(line.number, data.conversationId, tonumber(data.offset) or 0)
    if not messages then return { ok = false } end
    local label = labelOf(line, data.conversationId, caller, line.revealName and namesOf({ caller })[caller] or nil)
    for i, message in ipairs(messages) do messages[i] = masked(message, line, label) end
    return { ok = true, messages = messages, hasMore = hasMore }
end

---Replies go out from the line number into the caller's chat; money never leaves a line.
---@param source integer
---@param data any
---@return ChatSendResult
function api.handleSend(source, data)
    local line = LineInbox.lineOf(source)
    local caller = line and callerOf(line, data.conversationId)
    if not caller then return { ok = false } end
    local attachment = type(data.attachment) == "table" and data.attachment or nil
    if attachment and (attachment.type == "money" or attachment.kind == "money") then return { ok = false, error = "UI_MSG_LINE_NO_MONEY" } end
    if SignalStore and SignalStore.noService(source) then return { ok = false, error = "UI_MSG_NO_SIGNAL" } end
    if Calls.isBlocked(caller, line.number) then return { ok = false, error = "UI_MSG_CANT_DELIVER" } end
    local message = SmsMessenger.post(line.number, data.conversationId, {
        body = data.body,
        media = data.media,
        attachment = attachment,
        replyTo = data.replyTo,
        forwarded = data.forwarded == true,
    }, caller)
    if not message then return { ok = false } end
    local label = labelOf(line, data.conversationId, caller, line.revealName and namesOf({ caller })[caller] or nil)
    local live = masked(message, line, label)
    ---@type number[]
    local others = {}
    for _, member in ipairs(memberSources(line)) do
        if member ~= source then others[#others + 1] = member end
    end
    if #others > 0 then lib.triggerClientEvent(PHONE_CHAT_EVENTS.message, others, APP, live) end
    return { ok = true, message = live }
end

---Members edit or delete what the line sent (any member, the line is one sender); the caller and the other
---members get the change through deliverUpdate / LineInbox.onUpdated.
---@param source number
---@param messageId any
---@param change fun(line: PhoneFixedLine):PhoneMessage?
---@return ChatSendResult
local function changeOwn(source, messageId, change)
    local line = LineInbox.lineOf(source)
    if not line or type(messageId) ~= "number" then return { ok = false } end
    local message = change(line)
    if not message then return { ok = false } end
    local caller = callerOf(line, message.conversationId)
    local label = caller and labelOf(line, message.conversationId, caller, line.revealName and namesOf({ caller })[caller] or nil) or ""
    return { ok = true, message = masked(message, line, label) }
end

---@param source integer
---@param data any
---@return ChatSendResult
function api.handleEdit(source, data)
    local attachment = type(data.attachment) == "table" and data.attachment or nil
    if attachment and (attachment.type == "money" or attachment.kind == "money") then return { ok = false, error = "UI_MSG_LINE_NO_MONEY" } end
    return changeOwn(source, data.messageId, function(line)
        return SmsMessenger.edit(line.number, data.messageId, { body = data.body, attachment = attachment })
    end)
end

---@param source integer
---@param data any
---@return ChatSendResult
function api.handleDelete(source, data)
    return changeOwn(source, data.messageId, function(line)
        return SmsMessenger.delete(line.number, data.messageId)
    end)
end

---@param source integer
---@param data any
---@return boolean
function api.handleMarkRead(source, data)
    local line = LineInbox.lineOf(source)
    if not line or not callerOf(line, data.conversationId) then return false end
    SmsMessenger.markRead(line.number, data.conversationId)
    return true
end

---Pin and archive are shared by the line's members; clearing or muting the line's history is not offered.
---@param source integer
---@param data any
---@return { ok: boolean }
function api.handlePrefs(source, data)
    local line = LineInbox.lineOf(source)
    if not line or not callerOf(line, data.conversationId) then return { ok = false } end
    return { ok = SmsMessenger.setPrefs(line.number, data.conversationId, { pinned = data.pinned, archived = data.archived }) }
end

---@param source integer
---@param conversationId number?
function api.setActive(source, conversationId)
    SmsMessenger.setActive(source, nil)
    activeBySource[source] = conversationId
end

---Anything else a chat screen asks (react, groups...) is not offered on a line.
setmetatable(api, { __index =
    ---@return fun():{ ok: boolean }
    function() return function() return { ok = false } end end })

PhoneMessengers[APP] = api

AddEventHandler("playerDropped", function()
    activeBySource[source] = nil
end)
