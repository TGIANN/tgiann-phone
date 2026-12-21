tgiLib.VersionCheck('tgiann-lib', '5.0.0')

---Service API of the lib. Consumers (tgiann-phone, tgiann-phone-apps) never load lib files: they fetch
---function tables through these exports and hand their hooks over as functions (funcrefs).
---Returned tables are copies: everything is call-based, no live data fields.

---A messaging app of the lib for another resource (CreateMessenger / GetMessenger).
---@class (exact) PhoneLibMessengerApi
---@field app string
---@field addressOf fun(source: number):string?
---@field hasAddress fun(address: string):boolean
---@field peersOf fun(address: string):string[]
---@field renameQueries fun(old: string, new: string):{ query: string, values: any[] }[]
---@field sourcesOf fun(address: string):number[]
---@field getOrCreateConversation fun(a: string, b: string):number
---@field isMember fun(address: string, conversationId: number):boolean
---@field roleOf fun(address: string, conversationId: number):string?
---@field getOtherMember fun(address: string, conversationId: number):string?
---@field membersOf fun(conversationId: number):string[]
---@field memberList fun(conversationId: number):{ address: string, role: string, joinedAt: number }[]
---@field getConversations fun(address: string, offset: number):PhoneConversation[], boolean
---@field getConversation fun(address: string, conversationId: number):PhoneConversation?
---@field getMessages fun(address: string, conversationId: number, offset: number):PhoneMessage[]?, boolean
---@field isViewing fun(address: string, conversationId: number):boolean
---@field post fun(fromAddress: string, conversationId: number, data: { body?: string, media?: string[], attachment?: table, replyTo?: number, forwarded?: boolean, kind?: string, silent?: boolean, trusted?: boolean }, toAddress?: string):PhoneMessage?
---@field send fun(fromAddress: string, toAddress: string, data: { body?: string, media?: string[], attachment?: table, conversationId?: number, replyTo?: number, forwarded?: boolean, silent?: boolean }):PhoneMessage?
---@field deliver fun(address: string, message: PhoneMessage)
---@field deliverUpdate fun(message: PhoneMessage)
---@field deliverConversation fun(conversationId: number, addresses: string[])
---@field edit fun(address: string, messageId: number, data: { body?: string, attachment?: table }):PhoneMessage?
---@field delete fun(address: string, messageId: number):PhoneMessage?
---@field react fun(address: string, messageId: number, emoji: string?):PhoneMessage?
---@field getMessage fun(messageId: number):PhoneMessage?
---@field setAttachment fun(messageId: number, attachment: table):PhoneMessage?
---@field markRead fun(address: string, conversationId: number)
---@field setPrefs fun(address: string, conversationId: number, prefs: { pinned?: boolean, archived?: boolean, mutedUntil?: number, clear?: boolean }):boolean
---@field setTtl fun(address: string, conversationId: number, ttl: number):boolean
---@field systemLine fun(conversationId: number, by: string, key: string, extra?: table)
---@field createGroup fun(ownerAddress: string, data: { title: string, avatarUrl?: string, description?: string, members?: string[] }):number?, string?
---@field updateGroup fun(address: string, conversationId: number, data: { title?: string, avatarUrl?: string, description?: string }):boolean
---@field addMembers fun(address: string, conversationId: number, targets: string[]):boolean, string?
---@field join fun(address: string, conversationId: number):boolean, string?
---@field removeMember fun(address: string, conversationId: number, target?: string):boolean
---@field setAdmin fun(address: string, conversationId: number, target: string, admin: boolean):boolean
---@field handleConversations fun(source: number, data: { offset?: number }):ChatConversationsResult
---@field handleMessages fun(source: number, data: { conversationId: number, offset?: number }):ChatMessagesResult
---@field handleSend fun(source: number, data: { conversationId?: number, to?: string, body?: string, media?: string[], attachment?: table, replyTo?: number, forwarded?: boolean }):ChatSendResult
---@field handleEdit fun(source: number, data: { messageId: number, body?: string, attachment?: table }):ChatSendResult
---@field handleDelete fun(source: number, data: { messageId: number }):ChatSendResult
---@field handleReact fun(source: number, data: { messageId: number, emoji?: string }):ChatSendResult
---@field handleMarkRead fun(source: number, data: { conversationId: number }):boolean
---@field handlePrefs fun(source: number, data: { conversationId: number, pinned?: boolean, archived?: boolean, mutedUntil?: number, clear?: boolean }):{ ok: boolean }
---@field handleTtl fun(source: number, data: { conversationId: number, ttl: number }):{ ok: boolean }
---@field handleCreateGroup fun(source: number, data: { title: string, avatarUrl?: string, description?: string, members: string[] }):{ ok: boolean, conversation?: PhoneConversation, error?: string }
---@field handleGroup fun(source: number, data: { conversationId: number, action: string, title?: string, avatarUrl?: string, description?: string, members?: string[], member?: string, admin?: boolean }):{ ok: boolean, error?: string, members?: table[] }
---@field setActive fun(source: number, conversationId: integer?)

---Methods bound to one instance, callable without `self` from another resource: each passes its arguments on, so its
---types are the method's own.
---@param instance Messenger
---@return PhoneLibMessengerApi
local function bindMessenger(instance)
    ---@type PhoneLibMessengerApi
    local api = {
        app = instance.app,
        addressOf = function(source) return instance:addressOf(source) end,
        hasAddress = function(address) return instance:hasAddress(address) end,
        peersOf = function(address) return instance:peersOf(address) end,
        renameQueries = function(old, new) return instance:renameQueries(old, new) end,
        sourcesOf = function(address) return instance:sourcesOf(address) end,
        getOrCreateConversation = function(a, b) return instance:getOrCreateConversation(a, b) end,
        isMember = function(address, conversationId) return instance:isMember(address, conversationId) end,
        roleOf = function(address, conversationId) return instance:roleOf(address, conversationId) end,
        getOtherMember = function(address, conversationId) return instance:getOtherMember(address, conversationId) end,
        membersOf = function(conversationId) return instance:membersOf(conversationId) end,
        memberList = function(conversationId) return instance:memberList(conversationId) end,
        getConversations = function(address, offset) return instance:getConversations(address, offset) end,
        getConversation = function(address, conversationId) return instance:getConversation(address, conversationId) end,
        getMessages = function(address, conversationId, offset) return instance:getMessages(address, conversationId, offset) end,
        isViewing = function(address, conversationId) return instance:isViewing(address, conversationId) end,
        post = function(fromAddress, conversationId, data, toAddress) return instance:post(fromAddress, conversationId, data, toAddress) end,
        send = function(fromAddress, toAddress, data) return instance:send(fromAddress, toAddress, data) end,
        deliver = function(address, message) instance:deliver(address, message) end,
        deliverUpdate = function(message) instance:deliverUpdate(message) end,
        deliverConversation = function(conversationId, addresses) instance:deliverConversation(conversationId, addresses) end,
        edit = function(address, messageId, data) return instance:edit(address, messageId, data) end,
        delete = function(address, messageId) return instance:delete(address, messageId) end,
        react = function(address, messageId, emoji) return instance:react(address, messageId, emoji) end,
        getMessage = function(messageId) return instance:getMessage(messageId) end,
        setAttachment = function(messageId, attachment) return instance:setAttachment(messageId, attachment) end,
        markRead = function(address, conversationId) instance:markRead(address, conversationId) end,
        setPrefs = function(address, conversationId, prefs) return instance:setPrefs(address, conversationId, prefs) end,
        setTtl = function(address, conversationId, ttl) return instance:setTtl(address, conversationId, ttl) end,
        systemLine = function(conversationId, by, key, extra) instance:systemLine(conversationId, by, key, extra) end,
        createGroup = function(ownerAddress, data) return instance:createGroup(ownerAddress, data) end,
        updateGroup = function(address, conversationId, data) return instance:updateGroup(address, conversationId, data) end,
        addMembers = function(address, conversationId, targets) return instance:addMembers(address, conversationId, targets) end,
        join = function(address, conversationId) return instance:join(address, conversationId) end,
        removeMember = function(address, conversationId, target) return instance:removeMember(address, conversationId, target) end,
        setAdmin = function(address, conversationId, target, admin) return instance:setAdmin(address, conversationId, target, admin) end,
        handleConversations = function(source, data) return instance:handleConversations(source, data) end,
        handleMessages = function(source, data) return instance:handleMessages(source, data) end,
        handleSend = function(source, data) return instance:handleSend(source, data) end,
        handleEdit = function(source, data) return instance:handleEdit(source, data) end,
        handleDelete = function(source, data) return instance:handleDelete(source, data) end,
        handleReact = function(source, data) return instance:handleReact(source, data) end,
        handleMarkRead = function(source, data) return instance:handleMarkRead(source, data) end,
        handlePrefs = function(source, data) return instance:handlePrefs(source, data) end,
        handleTtl = function(source, data) return instance:handleTtl(source, data) end,
        handleCreateGroup = function(source, data) return instance:handleCreateGroup(source, data) end,
        handleGroup = function(source, data) return instance:handleGroup(source, data) end,
        setActive = function(source, conversationId)
            Messenger.setActive(source, conversationId and instance.app or nil, conversationId)
        end,
    }
    return api
end

---Creates (or replaces after a consumer restart) a messaging app.
---Returns `api`.
exports("CreateMessenger",
    ---@param app string
    ---@param hooks MessengerHooks
    ---@param events MessengerEvents
    ---@return PhoneLibMessengerApi
    function(app, hooks, events)
        assert(type(app) == "string" and app ~= "", "CreateMessenger: app id required")
        assert(type(events) == "table" and events.message and events.updated and events.read, "CreateMessenger: message/updated/read event names required")
        local instance = Messenger:new(app, hooks or {}, events, GetInvokingResource() or cache.resource)
        return bindMessenger(instance)
    end)

---Bound API of an existing messaging app (another resource reading or sending into it).
exports("GetMessenger",
    ---@param app string
    ---@return PhoneLibMessengerApi?
    function(app)
        local instance = Messenger.get(app)
        return instance and bindMessenger(instance) or nil
    end)

---Registers a social app's hooks (limits, notify, plans, report reasons...).
exports("RegisterSocialApp",
    ---@param app string
    ---@param hooks SocialHooks
    ---@return boolean
    function(app, hooks)
        assert(type(app) == "string" and app ~= "", "RegisterSocialApp: app id required")
        SocialApp:new(app, hooks or {}, GetInvokingResource() or cache.resource)
        return true
    end)

---The `app` part of Social(): SocialApp's static helpers.
local socialAppApi = {
    now = SocialApp.now,
    bool = SocialApp.bool,
    trim = SocialApp.trim,
    length = SocialApp.length,
    placeholders = SocialApp.placeholders,
    limitsOf = SocialApp.limitsOf,
    notify = SocialApp.notifyProfile,
}
---@alias PhoneLibSocialAppApi typeof socialAppApi

---What Social() returns: every social core module (all take the app id first).
---@class (exact) PhoneLibSocialApi
---@field app PhoneLibSocialAppApi
---@field profiles SocialProfiles
---@field follows SocialFollows
---@field posts SocialPosts
---@field reactions SocialReactions
---@field polls SocialPolls
---@field notifications SocialNotifications
---@field blocks SocialBlocks
---@field reports SocialReports
---@field discovery SocialDiscovery
---@field plans SocialPlans
---@field bans SocialBans
---@field logins SocialLogins
---@field authCodes SocialAuthCodes
---@field accounts SocialAccounts

---What Utils() returns.
local utilsApi = {
    clipText = ClipText,
    trimText = TrimText,
    cleanText = CleanText,
    sanitizeMapLocation = SanitizeMapLocation,
    searchCharacters = Editable.searchCharacters,
    getCharacterNames = Editable.getCharacterNames,
    getJobList = Editable.getJobList,
    ownableBusinesses = PhoneLibAdmin.ownableBusinesses,
    ownableRuleMatches = PhoneLibAdmin.ownableRuleMatches,
    adminTexts = PhoneLibAdmin.texts,
}
---@alias PhoneLibUtilsApi typeof utilsApi

---@type PhoneLibSocialApi
local socialApi = {
    app = socialAppApi,
    profiles = SocialProfiles,
    follows = SocialFollows,
    posts = SocialPosts,
    reactions = SocialReactions,
    polls = SocialPolls,
    notifications = SocialNotifications,
    blocks = SocialBlocks,
    reports = SocialReports,
    discovery = SocialDiscovery,
    plans = SocialPlans,
    bans = SocialBans,
    logins = SocialLogins,
    authCodes = SocialAuthCodes,
    accounts = SocialAccounts,
}

---Every social core module as a function table (all take the app id first).
exports("Social",
    ---@return PhoneLibSocialApi
    function()
        return socialApi
    end)

---Shared e-mail account flow (sign up code, reset, e-mail change); the app registers its adapter first.
exports("AuthFlow",
    ---@return SocialAuthFlow
    function()
        return SocialAuthFlow
    end)

exports("Money",
    ---@return MoneyUtility
    function()
        return MoneyUtility
    end)

exports("Utils",
    ---@return PhoneLibUtilsApi
    function()
        return utilsApi
    end)
