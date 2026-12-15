local ClipText, SanitizeMapLocation = __tlua['tgiann-phone-lib/server/messenger/messenger'].ClipText, __tlua['tgiann-phone-lib/server/messenger/messenger'].SanitizeMapLocation;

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

local MESSENGER_METHODS = {
    "addressOf",
    "hasAddress",
    "peersOf",
    "renameQueries",
    "sourcesOf",
    "getOrCreateConversation",
    "isMember",
    "roleOf",
    "getOtherMember",
    "membersOf",
    "memberList",
    "getConversations",
    "getConversation",
    "getMessages",
    "isViewing",
    "post",
    "send",
    "deliver",
    "deliverUpdate",
    "deliverConversation",
    "edit",
    "delete",
    "react",
    "getMessage",
    "setAttachment",
    "markRead",
    "setPrefs",
    "setTtl",
    "systemLine",
    "createGroup",
    "updateGroup",
    "addMembers",
    "join",
    "removeMember",
    "setAdmin",
    "handleConversations",
    "handleMessages",
    "handleSend",
    "handleEdit",
    "handleDelete",
    "handleReact",
    "handleMarkRead",
    "handlePrefs",
    "handleTtl",
    "handleCreateGroup",
    "handleGroup",
}

---Methods bound to one instance, callable without `self` from another resource.
local function bindMessenger(instance)
    local api = { app = instance.app }
    for _, name in ipairs(MESSENGER_METHODS) do
        local method = instance[name]
        api[name] = function(...)
            return method(instance, ...)
        end
    end
    api.setActive = function(source, conversationId)
        Messenger.setActive(source, conversationId and instance.app or nil, conversationId)
    end
    return api
end

---Creates (or replaces after a consumer restart) a messaging app.
---@param app string
---@param hooks MessengerHooks
---@param events MessengerEvents
---@return table api
exports("CreateMessenger", function(app, hooks, events)
    assert(type(app) == "string" and app ~= "", "CreateMessenger: app id required")
    assert(type(events) == "table" and events.message and events.updated and events.read, "CreateMessenger: message/updated/read event names required")
    local instance = Messenger:new(app, hooks or {}, events, GetInvokingResource() or cache.resource)
    return bindMessenger(instance)
end)

---Bound API of an existing messaging app (another resource reading or sending into it).
---@param app string
---@return table?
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
