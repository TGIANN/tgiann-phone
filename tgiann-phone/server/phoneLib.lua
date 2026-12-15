local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/phoneLib'] = __tlua_m; ---Shared services from tgiann-phone-lib: the social core, the messaging core and money helpers run inside
---the lib, this phone reaches them through the same global names it always used.
PhoneLib = exports["tgiann-phone-lib"]

local social = PhoneLib:Social()
SocialApp = social.app
SocialProfiles = social.profiles
SocialFollows = social.follows
SocialPosts = social.posts
SocialReactions = social.reactions
SocialPolls = social.polls
SocialNotifications = social.notifications
SocialBlocks = social.blocks
SocialReports = social.reports
SocialDiscovery = social.discovery
SocialPlans = social.plans
SocialBans = social.bans
SocialLogins = social.logins
SocialAuthCodes = social.authCodes
SocialAuthFlow = PhoneLib:AuthFlow()

MoneyUtility = PhoneLib:Money()

local utils = PhoneLib:Utils()
ClipText = utils.clipText
SanitizeMapLocation = utils.sanitizeMapLocation
SearchCharacters = utils.searchCharacters
GetCharacterNames = utils.getCharacterNames
GetJobList = utils.getJobList
OwnableBusinesses = utils.ownableBusinesses
OwnableRuleMatches = utils.ownableRuleMatches

---Client events every Messenger of this phone pushes to (client/chat.lua forwards them to the NUI).
local PHONE_CHAT_EVENTS = {
    message = "tgiann-phone:chatMessage",
    updated = "tgiann-phone:chatMessageUpdated",
    read = "tgiann-phone:chatRead",
    conversation = "tgiann-phone:chatConversation",
} __tlua_m.PHONE_CHAT_EVENTS = PHONE_CHAT_EVENTS;

---Messaging apps of this phone by app id (the shared chat callbacks route on it).
---@type table<string, table>
local PhoneMessengers = {} __tlua_m.PhoneMessengers = PhoneMessengers;

---@return table api bound Messenger functions (call with a dot, no self)
local function CreatePhoneMessenger(app, hooks)
    local api = PhoneLib:CreateMessenger(app, hooks, PHONE_CHAT_EVENTS)
    PhoneMessengers[app] = api
    return api
end __tlua_m.CreatePhoneMessenger = CreatePhoneMessenger;
-- built from phoneLib.tlua by cfx-lua-ls
