---NUI entries of a Messenger instance: the consumer's callbacks hand the player source and the raw NUI data,
---the instance resolves the caller's address through its hooks and answers in one result shape.

---@param self Messenger
---@param source number
---@return string?
local function callerOf(self, source)
    return self:addressOf(source)
end

---@param source number
---@param data { offset?: number }
---@return ChatConversationsResult
function Messenger:handleConversations(source, data)
    local address = callerOf(self, source)
    if not address then return { ok = false } end
    local conversations, hasMore = self:getConversations(address, tonumber(data.offset) or 0)
    if self.hooks.decorateConversation then
        for i, conversation in ipairs(conversations) do
            conversations[i] = self.hooks.decorateConversation(address, conversation) or conversation
        end
    end
    return { ok = true, address = address, conversations = conversations, hasMore = hasMore }
end

---@param source number
---@param data { conversationId: number, offset?: number }
---@return ChatMessagesResult
function Messenger:handleMessages(source, data)
    local address = callerOf(self, source)
    if not address or type(data.conversationId) ~= "number" then return { ok = false } end
    local messages, hasMore = self:getMessages(address, data.conversationId, tonumber(data.offset) or 0)
    if not messages then return { ok = false } end
    return { ok = true, messages = messages, hasMore = hasMore }
end

---Send into an existing conversation (direct or group) or start a direct one with `to`.
---@param source number
---@param data { conversationId?: number, to?: string, body?: string, media?: string[], attachment?: table, replyTo?: number, forwarded?: boolean }
---@return ChatSendResult
function Messenger:handleSend(source, data)
    local address = callerOf(self, source)
    if not address then return { ok = false } end

    local payload = {
        body = data.body,
        media = data.media,
        attachment = data.attachment,
        replyTo = data.replyTo,
        forwarded = data.forwarded == true,
    }

    if type(data.conversationId) == "number" then
        local conversation = Messenger.conversationRow(data.conversationId)
        if not conversation or conversation.app ~= self.app or not self:isMember(address, data.conversationId) then return { ok = false } end
        if conversation.kind == "group" then
            if self.hooks.canMessageGroup then
                local allowed, err = self.hooks.canMessageGroup(address, data.conversationId)
                if not allowed then return { ok = false, error = err } end
            end
            local message = self:post(address, data.conversationId, payload)
            if not message then return { ok = false } end
            return { ok = true, message = message }
        end
        local toAddress = self:getOtherMember(address, data.conversationId)
        if not toAddress then return { ok = false } end
        if self.hooks.canMessage then
            local allowed, err = self.hooks.canMessage(address, toAddress, source)
            if not allowed then return { ok = false, error = err } end
        end
        local message = self:post(address, data.conversationId, payload, toAddress)
        if not message then return { ok = false } end
        return { ok = true, message = message }
    end

    if type(data.to) ~= "string" then return { ok = false } end
    local toAddress = self.hooks.resolveTarget(address, data.to)
    if not toAddress then return { ok = false } end
    if self.hooks.canMessage then
        local allowed, err = self.hooks.canMessage(address, toAddress, source)
        if not allowed then return { ok = false, error = err } end
    end
    local message = self:send(address, toAddress, payload)
    if not message then return { ok = false } end
    return { ok = true, message = message }
end

---@param source number
---@param data { messageId: number, body?: string, attachment?: table }
---@return ChatSendResult
function Messenger:handleEdit(source, data)
    local address = callerOf(self, source)
    if not address or type(data.messageId) ~= "number" then return { ok = false } end
    local message = self:edit(address, data.messageId, data)
    if not message then return { ok = false } end
    return { ok = true, message = message }
end

---@param source number
---@param data { messageId: number }
---@return ChatSendResult
function Messenger:handleDelete(source, data)
    local address = callerOf(self, source)
    if not address or type(data.messageId) ~= "number" then return { ok = false } end
    local message = self:delete(address, data.messageId)
    if not message then return { ok = false } end
    return { ok = true, message = message }
end

---@param source number
---@param data { messageId: number, emoji?: string }
---@return ChatSendResult
function Messenger:handleReact(source, data)
    local address = callerOf(self, source)
    if not address or type(data.messageId) ~= "number" then return { ok = false } end
    local message = self:react(address, data.messageId, data.emoji)
    if not message then return { ok = false } end
    return { ok = true, message = message }
end

---@param source number
---@param data { conversationId: number }
---@return boolean
function Messenger:handleMarkRead(source, data)
    local address = callerOf(self, source)
    if not address or type(data.conversationId) ~= "number" then return false end
    self:markRead(address, data.conversationId)
    return true
end

---@param source number
---@param data { conversationId: number, pinned?: boolean, archived?: boolean, mutedUntil?: number, clear?: boolean }
---@return { ok: boolean }
function Messenger:handlePrefs(source, data)
    local address = callerOf(self, source)
    if not address or type(data.conversationId) ~= "number" then return { ok = false } end
    return { ok = self:setPrefs(address, data.conversationId, data) }
end

---@param source number
---@param data { conversationId: number, ttl: number }
---@return { ok: boolean }
function Messenger:handleTtl(source, data)
    local address = callerOf(self, source)
    if not address or type(data.conversationId) ~= "number" then return { ok = false } end
    return { ok = self:setTtl(address, data.conversationId, data.ttl) }
end

---@param source number
---@param data { title: string, avatarUrl?: string, description?: string, members: string[] }
---@return { ok: boolean, conversation?: PhoneConversation, error?: string }
function Messenger:handleCreateGroup(source, data)
    local address = callerOf(self, source)
    if not address then return { ok = false } end
    if self.hooks.canCreateGroup then
        local allowed, err = self.hooks.canCreateGroup(address)
        if not allowed then return { ok = false, error = err } end
    end
    local id, err = self:createGroup(address, data)
    if not id then return { ok = false, error = err } end
    return { ok = true, conversation = self:getConversation(address, id) }
end

---Group admin actions in one entry: update, add, remove, leave, admin, members.
---@param source number
---@param data { conversationId: number, action: string, title?: string, avatarUrl?: string, description?: string, members?: string[], member?: string, admin?: boolean }
---@return { ok: boolean, error?: string, members?: table[] }
function Messenger:handleGroup(source, data)
    local address = callerOf(self, source)
    if not address or type(data.conversationId) ~= "number" then return { ok = false } end
    local id = data.conversationId
    if data.action == "members" then
        if not self:isMember(address, id) then return { ok = false } end
        return { ok = true, members = self:memberList(id) }
    elseif data.action == "update" then
        return { ok = self:updateGroup(address, id, data) }
    elseif data.action == "add" then
        local ok, err = self:addMembers(address, id, data.members)
        return { ok = ok, error = err }
    elseif data.action == "remove" and type(data.member) == "string" then
        return { ok = self:removeMember(address, id, data.member) }
    elseif data.action == "leave" then
        return { ok = self:removeMember(address, id, nil) }
    elseif data.action == "admin" and type(data.member) == "string" then
        return { ok = self:setAdmin(address, id, data.member, data.admin == true) }
    end
    return { ok = false }
end
