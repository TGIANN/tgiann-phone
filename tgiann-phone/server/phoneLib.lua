---Shared services from tgiann-phone-lib: the social core, the messaging core and money helpers run inside
---the lib, this phone reaches them through the same global names it always used.
PhoneLib = exports["tgiann-phone-lib"]
---@export tgiann-phone-lib.Social fun():PhoneLibSocialApi
---@export tgiann-phone-lib.AuthFlow fun():SocialAuthFlow
---@export tgiann-phone-lib.Money fun():MoneyUtility
---@export tgiann-phone-lib.Utils fun():PhoneLibUtilsApi

local social = PhoneLib:Social()
---@type PhoneLibSocialAppApi
SocialApp = social.app
---@type SocialProfiles
SocialProfiles = social.profiles
---@type SocialFollows
SocialFollows = social.follows
---@type SocialPosts
SocialPosts = social.posts
---@type SocialReactions
SocialReactions = social.reactions
---@type SocialPolls
SocialPolls = social.polls
---@type SocialNotifications
SocialNotifications = social.notifications
---@type SocialBlocks
SocialBlocks = social.blocks
---@type SocialReports
SocialReports = social.reports
---@type SocialDiscovery
SocialDiscovery = social.discovery
---@type SocialPlans
SocialPlans = social.plans
---@type SocialBans
SocialBans = social.bans
---@type SocialLogins
SocialLogins = social.logins
---@type SocialAuthCodes
SocialAuthCodes = social.authCodes
---@type SocialAuthFlow
SocialAuthFlow = PhoneLib:AuthFlow()

---@type MoneyUtility
MoneyUtility = PhoneLib:Money()

local utils = PhoneLib:Utils()
---@type PhoneLibUtilsApi["clipText"]
ClipText = utils.clipText
---@type PhoneLibUtilsApi["trimText"]
TrimText = utils.trimText
---@type PhoneLibUtilsApi["cleanText"]
CleanText = utils.cleanText
---@type PhoneLibUtilsApi["sanitizeMapLocation"]
SanitizeMapLocation = utils.sanitizeMapLocation
---@type PhoneLibUtilsApi["searchCharacters"]
SearchCharacters = utils.searchCharacters
---@type PhoneLibUtilsApi["getCharacterNames"]
GetCharacterNames = utils.getCharacterNames
---@type PhoneLibUtilsApi["getJobList"]
GetJobList = utils.getJobList
---@type PhoneLibUtilsApi["ownableBusinesses"]
OwnableBusinesses = utils.ownableBusinesses
---@type PhoneLibUtilsApi["ownableRuleMatches"]
OwnableRuleMatches = utils.ownableRuleMatches

---Client events every Messenger of this phone pushes to (client/chat.lua forwards them to the NUI).
PHONE_CHAT_EVENTS = {
    message = "tgiann-phone:chatMessage",
    updated = "tgiann-phone:chatMessageUpdated",
    read = "tgiann-phone:chatRead",
    conversation = "tgiann-phone:chatConversation",
}

---Messaging apps of this phone by app id (the shared chat callbacks route on it).
---@type table<string, PhoneLibMessengerApi>
PhoneMessengers = {}

---Bound Messenger functions (call with a dot, no self).
---@param app string
---@param hooks MessengerHooks
---@return PhoneLibMessengerApi
function CreatePhoneMessenger(app, hooks)
    local api = PhoneLib:CreateMessenger(app, hooks, PHONE_CHAT_EVENTS)
    PhoneMessengers[app] = api
    return api
end
