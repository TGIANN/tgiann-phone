local SanitizeMapLocation = __tlua['tgiann-phone-lib/server/messenger/messenger'].SanitizeMapLocation;
local CleanText, ClipText, TrimText = __tlua['tgiann-phone-lib/server/utilty/text'].CleanText, __tlua['tgiann-phone-lib/server/utilty/text'].ClipText, __tlua['tgiann-phone-lib/server/utilty/text'].TrimText;

local Messenger = __tlua['tgiann-phone-lib/server/messenger/messenger'].Messenger;
local SocialProfiles = __tlua['tgiann-phone-lib/server/social/profiles'].SocialProfiles;

local SocialBans = __tlua['tgiann-phone-lib/server/social/bans'].SocialBans;
local SocialBlocks = __tlua['tgiann-phone-lib/server/social/blocks'].SocialBlocks;
local SocialPlans = __tlua['tgiann-phone-lib/server/social/plans'].SocialPlans;
local SocialPolls = __tlua['tgiann-phone-lib/server/social/polls'].SocialPolls;

local PhoneLibAdmin = __tlua['tgiann-phone-lib/server/admin/main'].PhoneLibAdmin;
local SocialAccounts = __tlua['tgiann-phone-lib/server/social/accounts'].SocialAccounts;
local SocialApp = __tlua['tgiann-phone-lib/server/social/app'].SocialApp;
local SocialAuthCodes = __tlua['tgiann-phone-lib/server/social/authCodes'].SocialAuthCodes;
local SocialAuthFlow = __tlua['tgiann-phone-lib/server/social/authFlow'].SocialAuthFlow;
local SocialDiscovery = __tlua['tgiann-phone-lib/server/social/discovery'].SocialDiscovery;
local SocialFollows = __tlua['tgiann-phone-lib/server/social/follows'].SocialFollows;
local SocialLogins = __tlua['tgiann-phone-lib/server/social/logins'].SocialLogins;
local SocialNotifications = __tlua['tgiann-phone-lib/server/social/notifications'].SocialNotifications;
local SocialPosts = __tlua['tgiann-phone-lib/server/social/posts'].SocialPosts;
local SocialReactions = __tlua['tgiann-phone-lib/server/social/reactions'].SocialReactions;
local SocialReports = __tlua['tgiann-phone-lib/server/social/reports'].SocialReports;
local MoneyUtility = __tlua['tgiann-phone-lib/server/utilty/money'].MoneyUtility;

tgiLib.VersionCheck('tgiann-lib', '5.0.0')

---Service API of the lib. Consumers (tgiann-phone, tgiann-phone-apps) never load lib files: they fetch
---function tables through these exports and hand their hooks over as functions (funcrefs).
---Returned tables are copies: everything is call-based, no live data fields.

---Methods bound to one instance, callable without `self` from another resource: each passes its arguments on, so its
---types are the method's own.
local function bindMessenger(instance)
    ---A messaging app of the lib for another resource (CreateMessenger / GetMessenger).
    ---@class PhoneLibMessengerApi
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
---@param app string
---@param hooks MessengerHooks
---@param events MessengerEvents
---@return PhoneLibMessengerApi api
exports("CreateMessenger", function(app, hooks, events)
    assert(type(app) == "string" and app ~= "", "CreateMessenger: app id required")
    assert(type(events) == "table" and events.message and events.updated and events.read, "CreateMessenger: message/updated/read event names required")
    local instance = Messenger:new(app, hooks or {}, events, GetInvokingResource() or cache.resource)
    return bindMessenger(instance)
end)

---Bound API of an existing messaging app (another resource reading or sending into it).
---@param app string
---@return PhoneLibMessengerApi?
exports("GetMessenger", function(app)
    local instance = Messenger.get(app)
    return instance and bindMessenger(instance) or nil
end)

---Registers a social app's hooks (limits, notify, plans, report reasons...).
---@param app string
---@param hooks SocialHooks
exports("RegisterSocialApp", function(app, hooks)
    assert(type(app) == "string" and app ~= "", "RegisterSocialApp: app id required")
    SocialApp:new(app, hooks or {}, GetInvokingResource() or cache.resource)
    return true
end)

---The `app` part of Social(): SocialApp's static helpers. A class on the table, so each member's type is
---the function's own (a written interface of `fun` types is not checked against the functions given to it).
---@class PhoneLibSocialAppApi
local socialAppApi = {
    now = SocialApp.now,
    bool = SocialApp.bool,
    trim = SocialApp.trim,
    length = SocialApp.length,
    placeholders = SocialApp.placeholders,
    limitsOf = SocialApp.limitsOf,
    notify = SocialApp.notifyProfile,
}

---What Social() returns: every social core module (all take the app id first).


















---What Utils() returns (a class on the table, as `PhoneLibSocialAppApi`).
---@class PhoneLibUtilsApi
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
exports("Social", function()
    return socialApi
end)

---Shared e-mail account flow (sign up code, reset, e-mail change); the app registers its adapter first.
exports("AuthFlow", function()
    return SocialAuthFlow
end)

exports("Money", function()
    return MoneyUtility
end)

exports("Utils", function()
    return utilsApi
end)
-- built from exports.tlua by cfx-lua-ls
