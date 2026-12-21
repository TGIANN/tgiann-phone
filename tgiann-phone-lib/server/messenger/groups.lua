---Group conversations of a Messenger instance: owner / admin / member roles, system lines for every change.

local MAX_TITLE = 60
local MAX_DESCRIPTION = 200
local DEFAULT_MAX_MEMBERS = 64

---@param value any
---@param max number
---@return string?
local function cleanText(value, max)
    if type(value) ~= "string" then return nil end
    local text = CleanText((value:gsub("%c", "")), max)
    if text == "" then return nil end
    return text
end

---@param value any
---@return string?
local function cleanUrl(value)
    return type(value) == "string" and value:match("^https?://") and value:sub(1, 255) or nil
end

---@return number
local function now()
    return os.time() * 1000
end

---@param self Messenger
---@return number
local function maxMembers(self)
    return self.hooks.maxGroupMembers and tonumber(self.hooks.maxGroupMembers()) or DEFAULT_MAX_MEMBERS
end

---System line in a group ("X added Y"): the UI renders it from the key and the addresses.
---@param conversationId number
---@param by string
---@param key string
---@param extra? table
function Messenger:systemLine(conversationId, by, key, extra)
    local payload = extra or {}
    payload.key = key
    payload.by = by
    self:post(by, conversationId, { kind = "system", body = json.encode(payload) })
end

---Creates a group with the creator as owner.
---Returns `conversationId`, `error`.
---@param ownerAddress string
---@param data { title: string, avatarUrl?: string, description?: string, members?: string[] }
---@return number?, string?
function Messenger:createGroup(ownerAddress, data)
    local title = cleanText(data.title, MAX_TITLE)
    if not title then return nil, "UI_CHAT_ERR_GROUP_TITLE" end
    ---@type string[]
    local members = {}
    local seen = { [ownerAddress] = true }
    ---@type any[]
    local wanted = type(data.members) == "table" and data.members or {}
    for _, target in ipairs(wanted) do
        local address = type(target) == "string" and self.hooks.resolveTarget(ownerAddress, target) or nil
        if address and not seen[address] then
            seen[address] = true
            members[#members + 1] = address
        end
    end
    if #members + 1 > maxMembers(self) then return nil, "UI_CHAT_ERR_GROUP_FULL" end

    local at = now()
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_conversations (app, conv_key, kind, title, avatar_url, description, created_by, created_at) VALUES (?, ?, 'group', ?, ?, ?, ?, ?)",
        { self.app, ("g:%s:%d:%d"):format(ownerAddress, at, math.random(1000, 9999)), title, cleanUrl(data.avatarUrl), cleanText(data.description, MAX_DESCRIPTION), ownerAddress, at }
    )
    if not id then return nil, "UI_CHAT_ERR_FAILED" end
    MySQL.insert.await(
        "INSERT INTO tgiann_phone_conversation_members (conversation_id, address, role, joined_at) VALUES (?, ?, 'owner', ?)",
        { id, ownerAddress, at }
    )
    for _, address in ipairs(members) do
        MySQL.insert.await(
            "INSERT IGNORE INTO tgiann_phone_conversation_members (conversation_id, address, role, joined_at) VALUES (?, ?, 'member', ?)",
            { id, address, at }
        )
    end
    self:systemLine(id, ownerAddress, "created", { title = title })
    self:deliverConversation(id, self:membersOf(id))
    return id
end

---@param self Messenger
---@param address string
---@param conversationId number
---@return boolean
local function isGroupAdmin(self, address, conversationId)
    local conversation = Messenger.conversationRow(conversationId)
    if not conversation or conversation.app ~= self.app or conversation.kind ~= "group" then return false end
    local role = self:roleOf(address, conversationId)
    return role == "owner" or role == "admin"
end

---Group name / picture / description change (owner and admins).
---@param address string
---@param conversationId number
---@param data { title?: string, avatarUrl?: string, description?: string }
---@return boolean
function Messenger:updateGroup(address, conversationId, data)
    if not isGroupAdmin(self, address, conversationId) then return false end
    local title = data.title ~= nil and cleanText(data.title, MAX_TITLE) or nil
    if data.title ~= nil and not title then return false end
    if title then
        MySQL.update.await("UPDATE tgiann_phone_conversations SET title = ? WHERE id = ?", { title, conversationId })
        self:systemLine(conversationId, address, "title", { title = title })
    end
    if data.avatarUrl ~= nil then
        MySQL.update.await("UPDATE tgiann_phone_conversations SET avatar_url = ? WHERE id = ?", { cleanUrl(data.avatarUrl), conversationId })
        self:systemLine(conversationId, address, "avatar")
    end
    if data.description ~= nil then
        MySQL.update.await("UPDATE tgiann_phone_conversations SET description = ? WHERE id = ?", { cleanText(data.description, MAX_DESCRIPTION), conversationId })
        self:systemLine(conversationId, address, "description")
    end
    self:deliverConversation(conversationId, self:membersOf(conversationId))
    return true
end

---Adds people to a group (owner and admins).
---Returns `error`.
---@param address string
---@param conversationId number
---@param targets string[]
---@return boolean, string?
function Messenger:addMembers(address, conversationId, targets)
    if not isGroupAdmin(self, address, conversationId) then return false, "UI_CHAT_ERR_NOT_ADMIN" end
    local count = #self:membersOf(conversationId)
    ---@type string[]
    local added = {}
    ---@type any[]
    local wanted = type(targets) == "table" and targets or {}
    for _, target in ipairs(wanted) do
        local member = type(target) == "string" and self.hooks.resolveTarget(address, target) or nil
        if member and not self:isMember(member, conversationId) then
            if count + 1 > maxMembers(self) then break end
            MySQL.insert.await(
                "INSERT IGNORE INTO tgiann_phone_conversation_members (conversation_id, address, role, joined_at) VALUES (?, ?, 'member', ?)",
                { conversationId, member, now() }
            )
            count = count + 1
            added[#added + 1] = member
        end
    end
    if #added == 0 then return false, "UI_CHAT_ERR_GROUP_FULL" end
    self:systemLine(conversationId, address, "added", { members = added })
    self:deliverConversation(conversationId, self:membersOf(conversationId))
    return true
end

---Someone joins a group on their own (the consumer checked the right to: a community, a password...).
---Returns `error`.
---@param address string
---@param conversationId number
---@return boolean, string?
function Messenger:join(address, conversationId)
    local conversation = Messenger.conversationRow(conversationId)
    if not conversation or conversation.app ~= self.app or conversation.kind ~= "group" then return false, "UI_CHAT_ERR_FAILED" end
    if self:isMember(address, conversationId) then return true end
    if #self:membersOf(conversationId) + 1 > maxMembers(self) then return false, "UI_CHAT_ERR_GROUP_FULL" end
    MySQL.insert.await(
        "INSERT IGNORE INTO tgiann_phone_conversation_members (conversation_id, address, role, joined_at) VALUES (?, ?, 'member', ?)",
        { conversationId, address, now() }
    )
    self:systemLine(conversationId, address, "joined")
    self:deliverConversation(conversationId, self:membersOf(conversationId))
    return true
end

---Owner hands the group to the oldest admin, else the oldest member, when leaving.
---@param conversationId number
local function promoteNextOwner(conversationId)
    local nextOwner = MySQL.scalar.await(
        "SELECT address FROM tgiann_phone_conversation_members WHERE conversation_id = ? ORDER BY FIELD(role, 'admin', 'member'), joined_at LIMIT 1",
        { conversationId }
    )
    if nextOwner then
        MySQL.update.await("UPDATE tgiann_phone_conversation_members SET role = 'owner' WHERE conversation_id = ? AND address = ?", { conversationId, nextOwner })
    end
end

---Removes a member (owner and admins; admins cannot remove the owner or other admins), or the caller leaves.
---`target`: nil = leave.
---@param address string
---@param conversationId number
---@param target string?
---@return boolean
function Messenger:removeMember(address, conversationId, target)
    local conversation = Messenger.conversationRow(conversationId)
    if not conversation or conversation.app ~= self.app or conversation.kind ~= "group" then return false end
    local role = self:roleOf(address, conversationId)
    if not role then return false end
    local member = target or address
    if member ~= address then
        local targetRole = self:roleOf(member, conversationId)
        if not targetRole or role == "member" or targetRole == "owner" or (role == "admin" and targetRole == "admin") then return false end
    end
    local leaving = self:membersOf(conversationId)
    MySQL.update.await("DELETE FROM tgiann_phone_conversation_members WHERE conversation_id = ? AND address = ?", { conversationId, member })
    if member == address and role == "owner" then promoteNextOwner(conversationId) end
    if #self:membersOf(conversationId) == 0 then
        MySQL.update.await("DELETE FROM tgiann_phone_messages WHERE conversation_id = ?", { conversationId })
        MySQL.update.await("DELETE FROM tgiann_phone_conversations WHERE id = ?", { conversationId })
        return true
    end
    self:systemLine(conversationId, address, member == address and "left" or "removed", member ~= address and { member = member } or nil)
    self:deliverConversation(conversationId, leaving)
    return true
end

---Owner promotes a member to admin or takes it back.
---@param address string
---@param conversationId number
---@param target string
---@param admin boolean
---@return boolean
function Messenger:setAdmin(address, conversationId, target, admin)
    if self:roleOf(address, conversationId) ~= "owner" or target == address then return false end
    local targetRole = self:roleOf(target, conversationId)
    if not targetRole or targetRole == "owner" then return false end
    MySQL.update.await(
        "UPDATE tgiann_phone_conversation_members SET role = ? WHERE conversation_id = ? AND address = ?",
        { admin and "admin" or "member", conversationId, target }
    )
    self:systemLine(conversationId, address, admin and "promoted" or "demoted", { member = target })
    self:deliverConversation(conversationId, self:membersOf(conversationId))
    return true
end
