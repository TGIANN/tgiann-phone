local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/phoneLib'] = __tlua_m; ---Shared services from tgiann-phone-lib: the social core, the messaging core and money helpers run inside
---the lib, this phone reaches them through the same global names it always used.
local PhoneLib = exports["tgiann-phone-lib"] __tlua_m.PhoneLib = PhoneLib;





local social = PhoneLib:Social()
local SocialApp = social.app __tlua_m.SocialApp = SocialApp;
local SocialProfiles = social.profiles __tlua_m.SocialProfiles = SocialProfiles;
local SocialFollows = social.follows __tlua_m.SocialFollows = SocialFollows;
local SocialPosts = social.posts __tlua_m.SocialPosts = SocialPosts;
local SocialReactions = social.reactions __tlua_m.SocialReactions = SocialReactions;
local SocialPolls = social.polls __tlua_m.SocialPolls = SocialPolls;
local SocialNotifications = social.notifications __tlua_m.SocialNotifications = SocialNotifications;
local SocialBlocks = social.blocks __tlua_m.SocialBlocks = SocialBlocks;
local SocialReports = social.reports __tlua_m.SocialReports = SocialReports;
local SocialDiscovery = social.discovery __tlua_m.SocialDiscovery = SocialDiscovery;
local SocialPlans = social.plans __tlua_m.SocialPlans = SocialPlans;
local SocialBans = social.bans __tlua_m.SocialBans = SocialBans;
local SocialLogins = social.logins __tlua_m.SocialLogins = SocialLogins;
local SocialAuthCodes = social.authCodes __tlua_m.SocialAuthCodes = SocialAuthCodes;
local SocialAuthFlow = PhoneLib:AuthFlow() __tlua_m.SocialAuthFlow = SocialAuthFlow;

local MoneyUtility = PhoneLib:Money() __tlua_m.MoneyUtility = MoneyUtility;

local utils = PhoneLib:Utils()
local ClipText = utils.clipText __tlua_m.ClipText = ClipText;
local TrimText = utils.trimText __tlua_m.TrimText = TrimText;
local CleanText = utils.cleanText __tlua_m.CleanText = CleanText;
local SanitizeMapLocation = utils.sanitizeMapLocation __tlua_m.SanitizeMapLocation = SanitizeMapLocation;
local SearchCharacters = utils.searchCharacters __tlua_m.SearchCharacters = SearchCharacters;
local GetCharacterNames = utils.getCharacterNames __tlua_m.GetCharacterNames = GetCharacterNames;
local GetJobList = utils.getJobList __tlua_m.GetJobList = GetJobList;
local OwnableBusinesses = utils.ownableBusinesses __tlua_m.OwnableBusinesses = OwnableBusinesses;
local OwnableRuleMatches = utils.ownableRuleMatches __tlua_m.OwnableRuleMatches = OwnableRuleMatches;

---Client events every Messenger of this phone pushes to (client/chat.lua forwards them to the NUI).
local PHONE_CHAT_EVENTS = {
    message = "tgiann-phone:chatMessage",
    updated = "tgiann-phone:chatMessageUpdated",
    read = "tgiann-phone:chatRead",
    conversation = "tgiann-phone:chatConversation",
} __tlua_m.PHONE_CHAT_EVENTS = PHONE_CHAT_EVENTS;

---Messaging apps of this phone by app id (the shared chat callbacks route on it).
---@type table<string, PhoneLibMessengerApi>
local PhoneMessengers = {} __tlua_m.PhoneMessengers = PhoneMessengers;

---Bound Messenger functions (call with a dot, no self).
local function CreatePhoneMessenger(app, hooks)
    local api = PhoneLib:CreateMessenger(app, hooks, PHONE_CHAT_EVENTS)
    PhoneMessengers[app] = api
    return api
end __tlua_m.CreatePhoneMessenger = CreatePhoneMessenger;
-- built from phoneLib.tlua by cfx-lua-ls
