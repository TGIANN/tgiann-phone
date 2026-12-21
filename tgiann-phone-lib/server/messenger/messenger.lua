---App-agnostic messaging core. Every chat app (sms, kiwitter, whatsup...) creates its own instance:
---conversations and messages share the same tables, separated by the `app` column. Addresses are
---app-specific identities (sms: raw phone number, a social app: "app:<profileId>").
---Direct chats are keyed by the two sorted addresses; groups get a generated key and member roles.
---@class (exact) Messenger : OxClass
---@field instances table<string, Messenger> every messenger by app name
---@field app string
---@field hooks MessengerHooks
---@field events MessengerEvents
---@field owner string resource that created the instance
---@field systemLine fun(self: Messenger, conversationId: number, by: string, key: string, extra?: table)
---@field createGroup fun(self: Messenger, ownerAddress: string, data: { title: string, avatarUrl?: string, description?: string, members?: string[] }):number?, string?
---@field updateGroup fun(self: Messenger, address: string, conversationId: number, data: { title?: string, avatarUrl?: string, description?: string }):boolean
---@field addMembers fun(self: Messenger, address: string, conversationId: number, targets: string[]):boolean, string?
---@field join fun(self: Messenger, address: string, conversationId: number):boolean, string?
---@field removeMember fun(self: Messenger, address: string, conversationId: number, target: string?):boolean
---@field setAdmin fun(self: Messenger, address: string, conversationId: number, target: string, admin: boolean):boolean
---@field handleConversations fun(self: Messenger, source: number, data: { offset?: number }):ChatConversationsResult
---@field handleMessages fun(self: Messenger, source: number, data: { conversationId: number, offset?: number }):ChatMessagesResult
---@field handleSend fun(self: Messenger, source: number, data: { conversationId?: number, to?: string, body?: string, media?: string[], attachment?: table, replyTo?: number, forwarded?: boolean }):ChatSendResult
---@field handleEdit fun(self: Messenger, source: number, data: { messageId: number, body?: string, attachment?: table }):ChatSendResult
---@field handleDelete fun(self: Messenger, source: number, data: { messageId: number }):ChatSendResult
---@field handleReact fun(self: Messenger, source: number, data: { messageId: number, emoji?: string }):ChatSendResult
---@field handleMarkRead fun(self: Messenger, source: number, data: { conversationId: number }):boolean
---@field handlePrefs fun(self: Messenger, source: number, data: { conversationId: number, pinned?: boolean, archived?: boolean, mutedUntil?: number, clear?: boolean }):{ ok: boolean }
---@field handleTtl fun(self: Messenger, source: number, data: { conversationId: number, ttl: number }):{ ok: boolean }
---@field handleCreateGroup fun(self: Messenger, source: number, data: { title: string, avatarUrl?: string, description?: string, members: string[] }):{ ok: boolean, conversation?: PhoneConversation, error?: string }
---@field handleGroup fun(self: Messenger, source: number, data: { conversationId: number, action: string, title?: string, avatarUrl?: string, description?: string, members?: string[], member?: string, admin?: boolean }):{ ok: boolean, error?: string, members?: table[] }
---@field constructor fun(self: Messenger, app: string, hooks: MessengerHooks, events: MessengerEvents, owner: string)
---@field get fun(app: string):Messenger?
---@field setActive fun(source: number, app: string?, conversationId: number?)
---@field conversationRow fun(conversationId: number):table?
---@field addressOf fun(self: Messenger, source: number):string?
---@field sourcesOf fun(self: Messenger, address: string):number[]
---@field getOrCreateConversation fun(self: Messenger, a: string, b: string):number
---@field isMember fun(self: Messenger, address: string, conversationId: number):boolean
---@field roleOf fun(self: Messenger, address: string, conversationId: number):string?
---@field getOtherMember fun(self: Messenger, address: string, conversationId: number):string?
---@field membersOf fun(self: Messenger, conversationId: number):string[]
---@field memberList fun(self: Messenger, conversationId: number):{ address: string, role: string, joinedAt: number }[]
---@field getConversations fun(self: Messenger, address: string, offset: number):PhoneConversation[], boolean
---@field getConversation fun(self: Messenger, address: string, conversationId: number):PhoneConversation?
---@field getMessages fun(self: Messenger, address: string, conversationId: number, offset: number):PhoneMessage[]?, boolean
---@field isViewing fun(self: Messenger, address: string, conversationId: number):boolean
---@field post fun(self: Messenger, fromAddress: string, conversationId: number, data: { body?: string, media?: string[], attachment?: table, replyTo?: number, forwarded?: boolean, kind?: string, silent?: boolean, trusted?: boolean }, toAddress?: string):PhoneMessage?
---@field send fun(self: Messenger, fromAddress: string, toAddress: string, data: { body?: string, media?: string[], attachment?: table, conversationId?: number, replyTo?: number, forwarded?: boolean, silent?: boolean }):PhoneMessage?
---@field deliver fun(self: Messenger, address: string, message: PhoneMessage)
---@field deliverUpdate fun(self: Messenger, message: PhoneMessage)
---@field deliverConversation fun(self: Messenger, conversationId: number, addresses: string[])
---@field getMessage fun(self: Messenger, messageId: number):PhoneMessage?
---@field setAttachment fun(self: Messenger, messageId: number, attachment: table):PhoneMessage?
---@field edit fun(self: Messenger, address: string, messageId: number, data: { body?: string, attachment?: table }):PhoneMessage?
---@field delete fun(self: Messenger, address: string, messageId: number):PhoneMessage?
---@field react fun(self: Messenger, address: string, messageId: number, emoji: string?):PhoneMessage?
---@field showsReads fun(self: Messenger, address: string):boolean
---@field markRead fun(self: Messenger, address: string, conversationId: number)
---@field setPrefs fun(self: Messenger, address: string, conversationId: number, prefs: { pinned?: boolean, archived?: boolean, mutedUntil?: number, clear?: boolean }):boolean
---@field setTtl fun(self: Messenger, address: string, conversationId: number, ttl: number):boolean
---@field hasAddress fun(self: Messenger, address: string):boolean
---@field peersOf fun(self: Messenger, address: string):string[]
---@field renameQueries fun(self: Messenger, old: string, new: string):{ query: string, values: any[] }[]
Messenger = Class("Messenger") --@as Messenger

Messenger.instances = {} --@as table<string, Messenger>

local PAGE_SIZE = 20
local CONVERSATION_PAGE_SIZE = 25
local MAX_BODY = 1000
local MAX_MEDIA_URL = 500
local MAX_MEDIA_COUNT = 20
local MAX_ATTACH_NAME = 80
local MAX_ATTACH_BODY = 10000
local MAX_EMOJI = 16

---source -> { app, conversationId } the open phone is looking at
---@type table<number, { app: string, conversationId: number }>
local activeBySource = {}

---`app`: unique app id, becomes the `app` column.
---`events`: client event names the deliveries use.
---@param app string
---@param hooks MessengerHooks
---@param events MessengerEvents
---@param owner string
function Messenger:constructor(app, hooks, events, owner)
    self.app = app
    self.hooks = hooks
    self.events = events
    self.owner = owner
    Messenger.instances[app] = self
end

---@param app string
---@return Messenger?
function Messenger.get(app)
    return Messenger.instances[app]
end

---@param source number
---@param app string?
---@param conversationId number?
function Messenger.setActive(source, app, conversationId)
    if type(app) == "string" and type(conversationId) == "number" then
        activeBySource[source] = { app = app, conversationId = conversationId }
    else
        activeBySource[source] = nil
    end
end

AddEventHandler("playerDropped", function()
    activeBySource[source] = nil
end)

AddEventHandler("onResourceStop", function(resource)
    for app, instance in pairs(Messenger.instances) do
        if instance.owner == resource then Messenger.instances[app] = nil end
    end
end)

---Stable 1-on-1 conversation key: both addresses sorted.
---@param a string
---@param b string
---@return string
local function convKey(a, b)
    if a > b then a, b = b, a end
    return ("%s:%s"):format(a, b)
end

---Returns `epoch` (ms).
---@return number
local function now()
    return os.time() * 1000
end

---@param value any
---@return boolean
local function bool(value)
    return value == true or value == 1
end

---Media column holds a JSON url list (older rows: one bare url).
---@param raw string?
---@return string[]?
local function decodeMedia(raw)
    if type(raw) ~= "string" or raw == "" then return nil end
    if raw:sub(1, 1) == "[" then
        local list = json.decode(raw)
        return type(list) == "table" and #list > 0 and list or nil
    end
    return { raw }
end

---Keeps only valid http(s) urls, capped in count and length.
---@param media any
---@return string[]?
local function sanitizeMedia(media)
    if type(media) == "string" then media = { media } end
    if type(media) ~= "table" then return nil end
    ---@type string[]
    local list = {}
    for _, url in ipairs(media --[=[@as any[]]=]) do
        if type(url) == "string" and #url <= MAX_MEDIA_URL and url:match("^https?://") then
            list[#list + 1] = url
            if #list >= MAX_MEDIA_COUNT then break end
        end
    end
    return #list > 0 and list or nil
end

local MAX_COORD = 20000
local MAX_LOCATION_LABEL = 60

---@param value any
---@return number?
local function mapCoord(value)
    value = tonumber(value)
    if not value or value ~= value or math.abs(value) >= MAX_COORD then return nil end
    return math.floor(value * 100 + 0.5) / 100
end

---Map point shared in a chat message or over TDrop: finite x/y inside the map, optional short label.
---@param data any
---@return { x: number, y: number, label?: string }?
function SanitizeMapLocation(data)
    if type(data) ~= "table" then return nil end
    local x, y = mapCoord(data.x), mapCoord(data.y)
    if not x or not y then return nil end
    local label = type(data.label) == "string" and CleanText((data.label:gsub("%c", "")), MAX_LOCATION_LABEL) or nil
    if label == "" then label = nil end
    return { x = x, y = y, label = label }
end

local MONEY_MODES = { send = true, request = true }
local MONEY_STATUS = { paid = true, pending = true, declined = true, cancelled = true }

---Money card (sent money / money request). Only the server writes these: a client sent card is dropped.
---@param data table<string, any>
---@return PhoneMessageAttachment?
local function sanitizeMoney(data)
    local amount = tonumber(data.amount)
    if not MONEY_MODES[data.mode] or not MONEY_STATUS[data.status] or not amount or amount < 1 then return nil end
    local note = type(data.note) == "string" and ClipText(data.note:gsub("%c", ""), MAX_ATTACH_NAME) or nil
    if note == "" then note = nil end
    return { type = "money", mode = data.mode, status = data.status, amount = math.floor(amount), note = note }
end

---Shared contact / note / voice / location / sticker / poll card carried by a message.
---`trusted`: written by server code (money cards are only accepted then).
---@param input any
---@param trusted? boolean
---@return PhoneMessageAttachment?
local function sanitizeAttachment(input, trusted)
    if type(input) ~= "table" then return nil end
    ---@type table<string, any>
    local data = input
    if data.type == "money" then return trusted and sanitizeMoney(data) or nil end
    if data.type == "location" or data.kind == "location" then
        local location = SanitizeMapLocation(data)
        if not location then return nil end
        return { type = "location", kind = "location", x = location.x, y = location.y, label = location.label }
    elseif data.type == "contact" then
        local number = type(data.number) == "string" and data.number:gsub("%D", "") or ""
        local name = type(data.name) == "string" and data.name:sub(1, MAX_ATTACH_NAME) or ""
        -- the phone decides its shortest number (admin panel), a card only has to carry 1 to 15 digits
        if number == "" or #number > 15 or name == "" then return nil end
        local photo = type(data.avatarUrl) == "string" and data.avatarUrl or ""
        -- the shared contact's photo can be a TGI Avatar code as well as a link
        local avatarUrl = ((#photo <= 120 and photo:match("^avatar:1:[%w%.%-]+$")) or photo:match("^https?://")) and photo:sub(1, 500) or nil
        return { type = "contact", name = name, number = number, avatarUrl = avatarUrl }
    elseif data.type == "note" then
        local title = type(data.title) == "string" and data.title:sub(1, MAX_ATTACH_NAME) or ""
        local body = type(data.body) == "string" and data.body:sub(1, MAX_ATTACH_BODY) or ""
        if title == "" and body == "" then return nil end
        return { type = "note", title = title, body = body }
    elseif data.type == "voice" then
        -- Absolute, or a voice-lib relative path served by this server
        local url = type(data.url) == "string" and (data.url:match("^https?://") or data.url:match("^/tgiann%-voice%-lib/")) and data.url:sub(1, 500) or nil
        local name = type(data.name) == "string" and data.name:sub(1, MAX_ATTACH_NAME) or ""
        if not url or name == "" then return nil end
        local duration = type(data.duration) == "number" and math.max(0, math.floor(data.duration)) or 0
        return { type = "voice", name = name, url = url, duration = duration }
    elseif data.type == "post" then
        -- A shared social post / story card: the app opens it by id
        local id = tonumber(data.id)
        if not id or id < 1 then return nil end
        local url = type(data.url) == "string" and data.url:match("^https?://") and data.url:sub(1, 500) or nil
        local title = type(data.title) == "string" and data.title:sub(1, MAX_ATTACH_NAME) or ""
        local body = type(data.body) == "string" and data.body:sub(1, MAX_ATTACH_BODY) or nil
        local avatarUrl = type(data.avatarUrl) == "string" and data.avatarUrl:match("^https?://") and data.avatarUrl:sub(1, 500) or nil
        -- Text stories have no picture: the card paints their background colour
        local color = type(data.color) == "string" and data.color:match("^#%x%x%x%x%x%x$") or nil
        return { type = "post", id = math.floor(id), url = url, title = title, body = body, avatarUrl = avatarUrl, story = data.story == true or nil, color = color }
    elseif data.type == "listing" then
        -- A classified ad card, optionally with a price offer on it (accepted / declined answers carry the status)
        local id, seller = tonumber(data.id), tonumber(data.seller)
        local price = tonumber(data.price)
        local title = type(data.title) == "string" and data.title:sub(1, MAX_ATTACH_NAME) or ""
        if not id or id < 1 or not seller or seller < 1 or not price or price < 0 or title == "" then return nil end
        local offer = tonumber(data.offer)
        offer = offer and offer >= 0 and math.floor(offer) or nil
        local status = (data.status == "accepted" or data.status == "declined") and offer and data.status or nil
        local url = type(data.url) == "string" and data.url:match("^https?://") and data.url:sub(1, 500) or nil
        return { type = "listing", id = math.floor(id), seller = math.floor(seller), title = title, price = math.floor(price), url = url, offer = offer, status = status }
    elseif data.type == "sticker" or data.type == "gif" then
        local raw = type(data.url) == "string" and data.url or ""
        -- a sticker can also be a TGI Avatar face code ("avatar:1:..."), drawn by the phone itself
        local tgiAvatar = data.type == "sticker" and #raw <= 120 and raw:match("^avatar:1:[%w%.%-]+$") ~= nil
        local url = (tgiAvatar or raw:match("^https?://")) and raw:sub(1, 500) or nil
        if not url then return nil end
        return { type = data.type, url = url }
    end
    return nil
end

---@param raw string?
---@return table?
local function decodeJson(raw)
    if type(raw) ~= "string" or raw == "" then return nil end
    local data = json.decode(raw)
    return type(data) == "table" and data or nil
end

---Short preview of a message for a reply quote.
---@param row table
---@return PhoneMessageReplyTo
local function replyPreview(row)
    local attachment = decodeJson(row.attachment)
    return {
        id = row.id,
        sender = row.sender,
        body = row.body and ClipText(row.body, 120) or nil,
        media = decodeMedia(row.media) and true or nil,
        attachment = attachment and attachment.type or nil,
        deleted = bool(row.deleted) or nil,
    }
end

---@param row table
---@param replyRows? table<number, table>
---@return PhoneMessage
local function toMessage(row, replyRows)
    local reply = row.reply_to and replyRows and replyRows[row.reply_to]
    return {
        id = row.id,
        conversationId = row.conversation_id,
        sender = row.sender,
        kind = row.kind == "system" and "system" or nil,
        body = row.body,
        media = decodeMedia(row.media),
        attachment = decodeJson(row.attachment),
        replyTo = reply and replyPreview(reply) or (row.reply_to and { id = row.reply_to, deleted = true }) or nil,
        forwarded = bool(row.forwarded) or nil,
        time = row.created_at,
        editedAt = row.edited_at,
        expiresAt = row.expires_at,
        deleted = bool(row.deleted) or nil,
    }
end

---@param count integer
---@return string
local function placeholders(count)
    return ("?, "):rep(count):sub(1, -3)
end

---Messages of a page of rows with their reply quotes and reactions.
---@param rows table[]
---@return PhoneMessage[]
local function buildMessages(rows)
    if #rows == 0 then return {} end
    local replyIds, ids = {}, {}
    for _, row in ipairs(rows) do
        ids[#ids + 1] = row.id
        if row.reply_to then replyIds[#replyIds + 1] = row.reply_to end
    end
    ---@type table<number, table>
    local replyRows = {}
    if #replyIds > 0 then
        local found = MySQL.query.await(("SELECT * FROM tgiann_phone_messages WHERE id IN (%s)"):format(placeholders(#replyIds)), replyIds) or {}
        for _, reply in ipairs(found) do replyRows[reply.id] = reply end
    end
    ---@type table<integer, { address: string, emoji: string }[]>
    local reactions = {}
    local reactionRows = MySQL.query.await(
        ("SELECT message_id, address, emoji FROM tgiann_phone_message_reactions WHERE message_id IN (%s) ORDER BY created_at"):format(placeholders(#ids)),
        ids
    ) or {}
    for _, reaction in ipairs(reactionRows) do
        local list = reactions[reaction.message_id] or {}
        list[#list + 1] = { address = reaction.address, emoji = reaction.emoji }
        reactions[reaction.message_id] = list
    end
    ---@type table<integer, PhoneMessage>
    local messages = {}
    for i, row in ipairs(rows) do
        local message = toMessage(row, replyRows)
        message.reactions = reactions[row.id]
        messages[i] = message
    end
    return messages
end

---@param id number
---@return PhoneMessage?
local function messageById(id)
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_messages WHERE id = ?", { id })
    return row and buildMessages({ row })[1] or nil
end

---@param conversationId number
---@return table?
function Messenger.conversationRow(conversationId)
    return MySQL.single.await("SELECT * FROM tgiann_phone_conversations WHERE id = ?", { conversationId })
end

---Address of the player inside this app (nil = the app is unavailable for them).
---@param source number
---@return string?
function Messenger:addressOf(source)
    return self.hooks.resolveAddress(source)
end

---@param address string
---@return number[]
function Messenger:sourcesOf(address)
    return self.hooks.sourcesOf and self.hooks.sourcesOf(address) or {}
end

---Finds or creates the 1-on-1 conversation between two addresses.
---Returns `conversationId`.
---@param a string
---@param b string
---@return number
function Messenger:getOrCreateConversation(a, b)
    local key = convKey(a, b)
    local id = MySQL.scalar.await("SELECT id FROM tgiann_phone_conversations WHERE app = ? AND conv_key = ?", { self.app, key })
    if id then return id end

    local at = now()
    id = MySQL.insert.await("INSERT INTO tgiann_phone_conversations (app, conv_key, kind, created_at) VALUES (?, ?, 'direct', ?)", { self.app, key, at })
    MySQL.query.await(
        "INSERT IGNORE INTO tgiann_phone_conversation_members (conversation_id, address, joined_at) VALUES (?, ?, ?), (?, ?, ?)",
        { id, a, at, id, b, at }
    )
    return id
end

---@param address string
---@param conversationId number
---@return boolean
function Messenger:isMember(address, conversationId)
    local found = MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_conversation_members WHERE conversation_id = ? AND address = ?",
        { conversationId, address }
    )
    return found ~= nil
end

---"owner", "admin" or "member"; nil when not a member.
---@param address string
---@param conversationId number
---@return string?
function Messenger:roleOf(address, conversationId)
    return MySQL.scalar.await(
        "SELECT role FROM tgiann_phone_conversation_members WHERE conversation_id = ? AND address = ?",
        { conversationId, address }
    )
end

---The other member of a 1-on-1 conversation.
---@param address string
---@param conversationId number
---@return string?
function Messenger:getOtherMember(address, conversationId)
    return MySQL.scalar.await(
        "SELECT address FROM tgiann_phone_conversation_members WHERE conversation_id = ? AND address != ? LIMIT 1",
        { conversationId, address }
    )
end

---@param conversationId number
---@return string[]
function Messenger:membersOf(conversationId)
    local rows = MySQL.query.await("SELECT address FROM tgiann_phone_conversation_members WHERE conversation_id = ?", { conversationId }) or {}
    local list = {}
    for i, row in ipairs(rows) do list[i] = row.address end
    return list
end

---Group member list with roles: owner, admins, then members by join time.
---@param conversationId number
---@return { address: string, role: string, joinedAt: number }[]
function Messenger:memberList(conversationId)
    local rows = MySQL.query.await(
        "SELECT address, role, joined_at FROM tgiann_phone_conversation_members WHERE conversation_id = ? ORDER BY FIELD(role, 'owner', 'admin', 'member'), joined_at",
        { conversationId }
    ) or {}
    local list = {}
    for i, row in ipairs(rows) do list[i] = { address = row.address, role = row.role or "member", joinedAt = row.joined_at or 0 } end
    return list
end

---`row`: conversation row joined with the caller's member row.
---@param row table
---@param address string
---@return PhoneConversation
local function conversationOf(row, address)
    local group = row.kind == "group"
    local mutedUntil = tonumber(row.muted_until) or 0
    return {
        id = row.conversation_id,
        kind = group and "group" or nil,
        address = not group and (row.other_address or address) or nil,
        title = row.title,
        avatarUrl = row.avatar_url,
        description = row.description,
        memberCount = group and row.member_count or nil,
        role = group and row.role or nil,
        unread = row.unread or 0,
        peerReadId = row.peer_read_id or 0,
        pinned = bool(row.pinned) or nil,
        archived = bool(row.archived) or nil,
        mutedUntil = mutedUntil ~= 0 and mutedUntil or nil,
        ttl = (tonumber(row.ttl) or 0) > 0 and row.ttl or nil,
    }
end

local CONVERSATION_SELECT = [[
    SELECT cm.conversation_id, cm.last_read_id, cm.role, cm.pinned, cm.archived, cm.muted_until, cm.cleared_id,
        c.kind, c.title, c.avatar_url, c.description, c.ttl,
        (SELECT cm2.address FROM tgiann_phone_conversation_members cm2
            WHERE cm2.conversation_id = cm.conversation_id AND cm2.address != ? LIMIT 1) AS other_address,
        (SELECT MIN(cm3.shown_read_id) FROM tgiann_phone_conversation_members cm3
            WHERE cm3.conversation_id = cm.conversation_id AND cm3.address != ?) AS peer_read_id,
        (SELECT COUNT(*) FROM tgiann_phone_conversation_members cm4 WHERE cm4.conversation_id = cm.conversation_id) AS member_count,
        IF(c.last_message_id > cm.cleared_id, c.last_message_id, NULL) AS last_id,
        (SELECT COUNT(*) FROM tgiann_phone_messages m WHERE m.conversation_id = cm.conversation_id
            AND m.id > cm.last_read_id AND m.id > cm.cleared_id AND m.sender != ? AND m.kind != 'system') AS unread
    FROM tgiann_phone_conversation_members cm
    JOIN tgiann_phone_conversations c ON c.id = cm.conversation_id
]]

---One page of conversation summaries for an address: pinned first, then newest activity. Groups show up
---even before their first message.
---Returns `conversations`, `hasMore`.
---@param address string
---@param offset number
---@return PhoneConversation[], boolean
function Messenger:getConversations(address, offset)
    -- The page is picked from stored columns first: the per-row counts below then run for one page only, not for
    -- every chat the address ever had (a job line collects one chat per caller)
    local page = MySQL.query.await([[
        SELECT cm.conversation_id FROM tgiann_phone_conversation_members cm
        JOIN tgiann_phone_conversations c ON c.id = cm.conversation_id
        WHERE cm.address = ? AND c.app = ? AND (c.kind = 'group' OR c.last_message_id > cm.cleared_id)
        ORDER BY cm.pinned DESC, IF(c.last_message_id > cm.cleared_id, c.last_message_id, 0) DESC, cm.conversation_id DESC
        LIMIT ? OFFSET ?
    ]], { address, self.app, CONVERSATION_PAGE_SIZE + 1, offset }) or {}

    local hasMore = #page > CONVERSATION_PAGE_SIZE
    if hasMore then page[#page] = nil end
    if #page == 0 then return {}, false end

    ---@type number[], table<number, integer>
    local ids, position = {}, {}
    for i, row in ipairs(page) do
        ids[i] = row.conversation_id
        position[row.conversation_id] = i
    end
    local rows = MySQL.query.await(CONVERSATION_SELECT .. " WHERE cm.address = ? AND cm.conversation_id IN (?)",
        { address, address, address, address, ids }) or {}
    table.sort(rows,
        ---@param a table
        ---@param b table
        ---@return boolean
        function(a, b) return position[a.conversation_id] < position[b.conversation_id] end)

    ---@type PhoneConversation[]
    local conversations = {}
    local hideReads = not self:showsReads(address)
    for _, row in ipairs(rows) do
        local conversation = conversationOf(row, address)
        if hideReads and not conversation.kind then conversation.peerReadId = 0 end
        local lastMessage = row.last_id and messageById(row.last_id) or nil
        conversation.lastMessage = lastMessage
        conversation.time = lastMessage and lastMessage.time or 0
        conversations[#conversations + 1] = conversation
    end
    return conversations, hasMore
end

---One conversation summary for an address (nil = not a member).
---@param address string
---@param conversationId number
---@return PhoneConversation?
function Messenger:getConversation(address, conversationId)
    local row = MySQL.single.await(CONVERSATION_SELECT .. " WHERE cm.address = ? AND cm.conversation_id = ? AND c.app = ?", {
        address, address, address, address, conversationId, self.app,
    })
    if not row then return nil end
    local conversation = conversationOf(row, address)
    if not conversation.kind and not self:showsReads(address) then conversation.peerReadId = 0 end
    local lastMessage = row.last_id and messageById(row.last_id) or nil
    conversation.lastMessage = lastMessage
    conversation.time = lastMessage and lastMessage.time or 0
    return conversation
end

---Paged messages of a conversation, oldest first within the page window (the caller's cleared history skipped).
---Returns `messages`, `hasMore`.
---@param address string
---@param conversationId number
---@param offset number
---@return PhoneMessage[]?, boolean
function Messenger:getMessages(address, conversationId, offset)
    local clearedId = MySQL.scalar.await(
        "SELECT cleared_id FROM tgiann_phone_conversation_members WHERE conversation_id = ? AND address = ?",
        { conversationId, address }
    )
    if clearedId == nil then return nil, false end

    local rows = MySQL.query.await(
        "SELECT * FROM tgiann_phone_messages WHERE conversation_id = ? AND id > ? AND (expires_at IS NULL OR expires_at > ?) ORDER BY id DESC LIMIT ? OFFSET ?",
        { conversationId, clearedId, now(), PAGE_SIZE + 1, offset }
    ) or {}

    local hasMore = #rows > PAGE_SIZE
    if hasMore then rows[#rows] = nil end

    ---@type table<string, any>[]
    local ordered = {}
    for i = #rows, 1, -1 do ordered[#ordered + 1] = rows[i] end
    return buildMessages(ordered), hasMore
end

---Is one of the address' open phones looking at this conversation right now?
---@param address string
---@param conversationId number
---@return boolean
function Messenger:isViewing(address, conversationId)
    for _, source in ipairs(self:sourcesOf(address)) do
        local active = activeBySource[source]
        if active and active.app == self.app and active.conversationId == conversationId then
            return true
        end
    end
    return false
end

---@param address string
---@param conversationId number
---@return boolean
local function isMuted(address, conversationId)
    local mutedUntil = tonumber(MySQL.scalar.await(
        "SELECT muted_until FROM tgiann_phone_conversation_members WHERE conversation_id = ? AND address = ?",
        { conversationId, address }
    )) or 0
    return mutedUntil == -1 or mutedUntil > now()
end

---Stores a message in a conversation, delivers it live to every other member and notifies the ones not
---looking at it (muted members and system lines never notify).
---`toAddress`: the direct peer (for hooks).
---@param fromAddress string
---@param conversationId number
---@param data { body?: string, media?: string[], attachment?: table, replyTo?: number, forwarded?: boolean, kind?: string, silent?: boolean, trusted?: boolean }
---@param toAddress? string
---@return PhoneMessage?
function Messenger:post(fromAddress, conversationId, data, toAddress)
    local system = data.kind == "system"
    local body = type(data.body) == "string" and data.body:sub(1, MAX_BODY) or nil
    if body == "" then body = nil end
    local media = not system and sanitizeMedia(data.media) or nil
    local attachment = not system and sanitizeAttachment(data.attachment, data.trusted == true) or nil
    if not body and not media and not attachment then return nil end

    local conversation = Messenger.conversationRow(conversationId)
    if not conversation then return nil end
    local replyTo = tonumber(data.replyTo)
    if replyTo and not MySQL.scalar.await("SELECT 1 FROM tgiann_phone_messages WHERE id = ? AND conversation_id = ?", { replyTo, conversationId }) then
        replyTo = nil
    end

    local at = now()
    local ttl = tonumber(conversation.ttl) or 0
    local expiresAt = ttl > 0 and not system and at + ttl * 1000 or nil
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_messages (conversation_id, sender, kind, body, media, attachment, reply_to, forwarded, created_at, expires_at) VALUES (?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), ?, ?, ?, ?)",
        { conversationId, fromAddress, system and "system" or "text", body or "", media and json.encode(media) or "", attachment and json.encode(attachment) or "", replyTo, data.forwarded and 1 or 0, at, expiresAt }
    )
    if not id then return nil end
    -- two posts in one chat may finish out of order: the column never goes back
    MySQL.update.await("UPDATE tgiann_phone_conversations SET last_message_id = GREATEST(COALESCE(last_message_id, 0), ?) WHERE id = ?", { id, conversationId })

    if not system then
        -- The sender has obviously read their own message, and writing brings an archived chat back
        local shown = conversation.kind == "group" or self:showsReads(fromAddress)
        MySQL.update.await(
            "UPDATE tgiann_phone_conversation_members SET last_read_id = ?, shown_read_id = IF(?, ?, shown_read_id), archived = 0 WHERE conversation_id = ? AND address = ?",
            { id, shown, id, conversationId, fromAddress }
        )
    end

    local message = messageById(id)
    if not message then return nil end

    if self.hooks.onSent and not system then
        local earlier = MySQL.scalar.await("SELECT 1 FROM tgiann_phone_messages WHERE conversation_id = ? AND id < ? LIMIT 1", { conversationId, id })
        self.hooks.onSent(fromAddress, toAddress or "", message, earlier == nil)
    end

    local group = conversation.kind == "group" and { title = conversation.title, avatarUrl = conversation.avatar_url } or nil
    for _, member in ipairs(self:membersOf(conversationId)) do
        if member ~= fromAddress then
            self:deliver(member, message)
            if not data.silent and not system and self.hooks.notify and not self:isViewing(member, conversationId) and not isMuted(member, conversationId) then
                self.hooks.notify(member, message, group)
            end
        end
    end
    TriggerEvent("tgiann-phone:hook:messageSent", self.app, fromAddress, toAddress or conversationId, message)
    return message
end

---Sends a message from one address to another (creates the direct conversation on first contact).
---Returns `message` (nil when the payload is empty/invalid).
---@param fromAddress string
---@param toAddress string
---@param data { body?: string, media?: string[], attachment?: table, conversationId?: number, replyTo?: number, forwarded?: boolean, silent?: boolean }
---@return PhoneMessage?
function Messenger:send(fromAddress, toAddress, data)
    local conversationId = data.conversationId
    if conversationId then
        if not self:isMember(fromAddress, conversationId) then return nil end
    else
        conversationId = self:getOrCreateConversation(fromAddress, toAddress)
    end
    return self:post(fromAddress, conversationId, data, toAddress)
end

---Pushes a live message to every open phone answering to the address.
---@param address string
---@param message PhoneMessage
function Messenger:deliver(address, message)
    for _, source in ipairs(self:sourcesOf(address)) do
        TriggerClientEvent(self.events.message, source, self.app, message)
    end
end

---Pushes a changed message (edit / delete / reaction) to every member's open phones.
---@param message PhoneMessage
function Messenger:deliverUpdate(message)
    local members = self:membersOf(message.conversationId)
    for _, member in ipairs(members) do
        for _, source in ipairs(self:sourcesOf(member)) do
            TriggerClientEvent(self.events.updated, source, self.app, message)
        end
    end
    if self.hooks.onUpdated then self.hooks.onUpdated(message, members) end
end

---Pushes a changed conversation (group info, members, removal) to the given addresses' open phones.
---@param conversationId number
---@param addresses string[]
function Messenger:deliverConversation(conversationId, addresses)
    if not self.events.conversation then return end
    for _, address in ipairs(addresses) do
        local conversation = self:getConversation(address, conversationId)
        for _, source in ipairs(self:sourcesOf(address)) do
            TriggerClientEvent(self.events.conversation, source, self.app, conversation or { id = conversationId, removed = true })
        end
    end
end

---One message as members see it (nil when missing or deleted).
---@param messageId number
---@return PhoneMessage?
function Messenger:getMessage(messageId)
    local message = messageById(tonumber(messageId) or 0)
    if not message or message.deleted then return nil end
    return message
end

---Server side card update (a money request getting paid...): replaces the card and pushes it to every member.
---@param messageId number
---@param attachment table
---@return PhoneMessage?
function Messenger:setAttachment(messageId, attachment)
    local clean = sanitizeAttachment(attachment, true)
    if not clean then return nil end
    MySQL.update.await("UPDATE tgiann_phone_messages SET attachment = ? WHERE id = ? AND deleted = 0", { json.encode(clean), messageId })
    local message = messageById(messageId)
    if message then self:deliverUpdate(message) end
    return message
end

---Sender rewrites the text or swaps the card of their own message.
---@param address string
---@param messageId number
---@param data { body?: string, attachment?: table }
---@return PhoneMessage?
function Messenger:edit(address, messageId, data)
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_messages WHERE id = ?", { messageId })
    if not row or row.sender ~= address or bool(row.deleted) or row.kind == "system" then return nil end
    local body = type(data.body) == "string" and data.body:sub(1, MAX_BODY) or nil
    if body == "" then body = nil end
    local attachment = sanitizeAttachment(data.attachment)
    -- Text edits keep the card, card swaps keep the text
    if not body and not attachment then return nil end
    local newBody = body or row.body
    local newAttachment = attachment and json.encode(attachment) or row.attachment
    MySQL.update.await(
        "UPDATE tgiann_phone_messages SET body = NULLIF(?, ''), attachment = NULLIF(?, ''), edited_at = ? WHERE id = ?",
        { newBody or "", newAttachment or "", now(), messageId }
    )
    local message = messageById(messageId)
    if message then self:deliverUpdate(message) end
    return message
end

---Sender (or a group owner/admin) removes a message for everyone; a placeholder stays in the thread.
---@param address string
---@param messageId number
---@return PhoneMessage?
function Messenger:delete(address, messageId)
    local row = MySQL.single.await("SELECT * FROM tgiann_phone_messages WHERE id = ?", { messageId })
    if not row or row.kind == "system" then return nil end
    if row.sender ~= address then
        local role = self:roleOf(address, row.conversation_id)
        if role ~= "owner" and role ~= "admin" then return nil end
    end
    MySQL.update.await(
        "UPDATE tgiann_phone_messages SET body = NULL, media = NULL, attachment = NULL, deleted = 1, edited_at = ? WHERE id = ?",
        { now(), messageId }
    )
    MySQL.update.await("DELETE FROM tgiann_phone_message_reactions WHERE message_id = ?", { messageId })
    local message = messageById(messageId)
    if message then self:deliverUpdate(message) end
    return message
end

---Sets, swaps or (same emoji again / empty) removes the address' reaction on a message.
---@param address string
---@param messageId number
---@param emoji string?
---@return PhoneMessage?
function Messenger:react(address, messageId, emoji)
    local row = MySQL.single.await("SELECT conversation_id, deleted, kind FROM tgiann_phone_messages WHERE id = ?", { messageId })
    if not row or bool(row.deleted) or row.kind == "system" or not self:isMember(address, row.conversation_id) then return nil end
    local current = MySQL.scalar.await("SELECT emoji FROM tgiann_phone_message_reactions WHERE message_id = ? AND address = ?", { messageId, address })
    emoji = type(emoji) == "string" and ClipText(emoji, MAX_EMOJI) or ""
    if emoji == "" or emoji == current then
        MySQL.update.await("DELETE FROM tgiann_phone_message_reactions WHERE message_id = ? AND address = ?", { messageId, address })
    else
        MySQL.update.await(
            "INSERT INTO tgiann_phone_message_reactions (message_id, address, emoji, created_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE emoji = VALUES(emoji), created_at = VALUES(created_at)",
            { messageId, address, emoji, now() }
        )
    end
    local message = messageById(messageId)
    if message then self:deliverUpdate(message) end
    return message
end

---Read receipts setting of an address (MessengerHooks.readReceipts, on when the app has no such setting).
---@param address string
---@return boolean
function Messenger:showsReads(address)
    if not self.hooks.readReceipts then return true end
    return self.hooks.readReceipts(address) ~= false
end

---Marks every message of a conversation as read for an address. The read point other members see
---(shown_read_id) only moves when the reader shares read receipts; groups always share them.
---@param address string
---@param conversationId number
function Messenger:markRead(address, conversationId)
    local group = MySQL.scalar.await("SELECT kind FROM tgiann_phone_conversations WHERE id = ?", { conversationId }) == "group"
    local shown = group or self:showsReads(address)
    MySQL.update.await([[
        UPDATE tgiann_phone_conversation_members
        SET last_read_id = COALESCE((SELECT MAX(id) FROM tgiann_phone_messages WHERE conversation_id = ?), 0),
            shown_read_id = IF(?, last_read_id, shown_read_id)
        WHERE conversation_id = ? AND address = ?
    ]], { conversationId, shown, conversationId, address })
    if not shown then return end
    for _, member in ipairs(self:membersOf(conversationId)) do
        if member ~= address and (group or self:showsReads(member)) then
            local readId = MySQL.scalar.await(
                "SELECT MIN(shown_read_id) FROM tgiann_phone_conversation_members WHERE conversation_id = ? AND address != ?",
                { conversationId, member }
            ) or 0
            for _, source in ipairs(self:sourcesOf(member)) do
                TriggerClientEvent(self.events.read, source, self.app, { conversationId = conversationId, readId = readId, reader = address })
            end
        end
    end
end

---Per-member chat list preferences: pin, archive, mute (-1 = always, epoch ms = until, 0 = off), clear history.
---@param address string
---@param conversationId number
---@param prefs { pinned?: boolean, archived?: boolean, mutedUntil?: number, clear?: boolean }
---@return boolean
function Messenger:setPrefs(address, conversationId, prefs)
    if not self:isMember(address, conversationId) then return false end
    if prefs.pinned ~= nil then
        MySQL.update.await("UPDATE tgiann_phone_conversation_members SET pinned = ? WHERE conversation_id = ? AND address = ?", { prefs.pinned and 1 or 0, conversationId, address })
    end
    if prefs.archived ~= nil then
        MySQL.update.await("UPDATE tgiann_phone_conversation_members SET archived = ? WHERE conversation_id = ? AND address = ?", { prefs.archived and 1 or 0, conversationId, address })
    end
    if prefs.mutedUntil ~= nil then
        local mutedUntil = math.floor(tonumber(prefs.mutedUntil) or 0)
        if mutedUntil ~= -1 and mutedUntil < 0 then mutedUntil = 0 end
        MySQL.update.await("UPDATE tgiann_phone_conversation_members SET muted_until = ? WHERE conversation_id = ? AND address = ?", { mutedUntil, conversationId, address })
    end
    if prefs.clear then
        MySQL.update.await([[
            UPDATE tgiann_phone_conversation_members
            SET cleared_id = COALESCE((SELECT MAX(id) FROM tgiann_phone_messages WHERE conversation_id = ?), 0)
            WHERE conversation_id = ? AND address = ?
        ]], { conversationId, conversationId, address })
    end
    return true
end

---Disappearing messages: new messages of the conversation expire after `ttl` seconds (0 = off).
---Group: owner/admins only.
---@param address string
---@param conversationId number
---@param ttl number
---@return boolean
function Messenger:setTtl(address, conversationId, ttl)
    local conversation = Messenger.conversationRow(conversationId)
    if not conversation or conversation.app ~= self.app then return false end
    local role = self:roleOf(address, conversationId)
    if not role or (conversation.kind == "group" and role == "member") then return false end
    ttl = math.max(0, math.min(math.floor(tonumber(ttl) or 0), 90 * 86400))
    MySQL.update.await("UPDATE tgiann_phone_conversations SET ttl = ? WHERE id = ?", { ttl, conversationId })
    self:post(address, conversationId, { kind = "system", body = json.encode({ key = "ttl", by = address, ttl = ttl }) })
    self:deliverConversation(conversationId, self:membersOf(conversationId))
    return true
end

---Any conversation of this app has the address as a member (an address taken before it is given to someone).
---@param address string
---@return boolean
function Messenger:hasAddress(address)
    return MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_conversation_members m JOIN tgiann_phone_conversations c ON c.id = m.conversation_id WHERE c.app = ? AND m.address = ? LIMIT 1",
        { self.app, address }
    ) ~= nil
end

---Addresses that share a chat of the app with this one: the phones whose chat lists show it.
---@param address string
---@return string[]
function Messenger:peersOf(address)
    local rows = MySQL.query.await([[SELECT DISTINCT o.address FROM tgiann_phone_conversation_members m
        JOIN tgiann_phone_conversations c ON c.id = m.conversation_id AND c.app = ?
        JOIN tgiann_phone_conversation_members o ON o.conversation_id = m.conversation_id AND o.address <> m.address
        WHERE m.address = ?]], { self.app, address }) or {}
    local list = {}
    for i, row in ipairs(rows) do list[i] = row.address end
    return list
end

-- the other address of a direct chat's key ("a:b", sorted), read in SQL; addresses are numbers, they hold no ":"
local KEY_OTHER = "IF(SUBSTRING_INDEX(c.conv_key, ':', 1) = ?, SUBSTRING_INDEX(c.conv_key, ':', -1), SUBSTRING_INDEX(c.conv_key, ':', 1))"

---The queries that move everything of an address to a new one (a phone number changed): the keys of its 1-on-1
---chats, the messages and reactions it sent, groups it made and its memberships. They are run by the caller in one
---transaction with the rest of the number's data. Only chats it is still in are reached (their indexed member
---rows); the new address must not be in a chat of this app yet (hasAddress).
---@param old string
---@param new string
---@return { query: string, values: any[] }[]
function Messenger:renameQueries(old, new)
    return {
        -- a chat with itself keeps both sides
        {
            query = "UPDATE tgiann_phone_conversations SET conv_key = ? WHERE app = ? AND kind = 'direct' AND conv_key = ?",
            values = { convKey(new, new), self.app, convKey(old, old) },
        },
        -- the key is rebuilt like convKey: the smaller address first (byte order, as Lua compares them)
        {
            query = ([[UPDATE tgiann_phone_conversations c
                JOIN tgiann_phone_conversation_members m ON m.conversation_id = c.id AND m.address = ?
                SET c.conv_key = IF(CAST(? AS BINARY) <= CAST(%s AS BINARY), CONCAT(?, ':', %s), CONCAT(%s, ':', ?))
                WHERE c.app = ? AND c.kind = 'direct']]):format(KEY_OTHER, KEY_OTHER, KEY_OTHER),
            values = { old, new, old, new, old, old, new, self.app },
        },
        {
            query = [[UPDATE tgiann_phone_messages ms
                JOIN tgiann_phone_conversation_members m ON m.conversation_id = ms.conversation_id AND m.address = ?
                JOIN tgiann_phone_conversations c ON c.id = ms.conversation_id AND c.app = ?
                SET ms.sender = ? WHERE ms.sender = ?]],
            values = { old, self.app, new, old },
        },
        {
            query = [[UPDATE tgiann_phone_message_reactions r
                JOIN tgiann_phone_messages ms ON ms.id = r.message_id
                JOIN tgiann_phone_conversation_members m ON m.conversation_id = ms.conversation_id AND m.address = ?
                JOIN tgiann_phone_conversations c ON c.id = ms.conversation_id AND c.app = ?
                SET r.address = ? WHERE r.address = ?]],
            values = { old, self.app, new, old },
        },
        {
            query = [[UPDATE tgiann_phone_conversations c
                JOIN tgiann_phone_conversation_members m ON m.conversation_id = c.id AND m.address = ?
                SET c.created_by = ? WHERE c.app = ? AND c.created_by = ?]],
            values = { old, new, self.app, old },
        },
        -- last: the queries above find the chats by this membership
        {
            query = "UPDATE tgiann_phone_conversation_members m JOIN tgiann_phone_conversations c ON c.id = m.conversation_id SET m.address = ? WHERE c.app = ? AND m.address = ?",
            values = { new, self.app, old },
        },
    }
end

-- Expired disappearing messages leave the database
MySQL.ready(function()
    CreateThread(function()
        while true do
            Wait(60000)
            local cutoff = now()
            -- the chats losing messages, read first: ttl may have been turned off since the messages were sent
            local touched = MySQL.query.await("SELECT DISTINCT conversation_id FROM tgiann_phone_messages WHERE expires_at IS NOT NULL AND expires_at < ?", { cutoff }) or {}
            MySQL.update.await("DELETE FROM tgiann_phone_messages WHERE expires_at IS NOT NULL AND expires_at < ?", { cutoff })
            if #touched > 0 then
                local ids = {}
                for i, row in ipairs(touched) do ids[i] = row.conversation_id end
                MySQL.update.await([[
                    UPDATE tgiann_phone_conversations c
                    SET c.last_message_id = (SELECT MAX(m.id) FROM tgiann_phone_messages m WHERE m.conversation_id = c.id)
                    WHERE c.id IN (?)
                ]], { ids })
            end
        end
    end)
end)
