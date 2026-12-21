---The non-plan Kiwitter settings of the admin panel (data/kiwitter.json, GetKiwitterSettings()); plans and limits
---have their own getters.
---@class (exact) KiwitterSettings
---@field posting { reportReasons: string[], notifyAllPosts: boolean } report reasons (UI_SOCIAL_REPORT_<REASON> lang keys) and the default of the player setting "posts from everyone" (followed profiles always notify)
---@field extraPerks table<SocialPlan, { text: table<string, string> }[]> extra perk lines per plan, text per language code
---@field discordFeed KiwitterDiscordFeedConfig public Discord showcase feed look (the webhook is config.webhooks.kiwitterFeed)

---@class (exact) KiwitterDiscordFeedConfig
---@field username? string webhook display name
---@field avatarUrl? string https picture of the webhook, "" keeps the one set in Discord
---@field footerText? string footer text under every post
---@field iconUrl? string https footer icon, "" for none
---@field color? string embed side colour, "#RRGGBB"
---@field premiumColorActive? boolean premium authors get premiumColor
---@field premiumColor? string embed side colour for premium authors, "#RRGGBB"
---@field includeReplies? boolean replies are mirrored too
---@field includeQuotes? boolean quotes are mirrored too
---@field deleteOnPostDelete? boolean a deleted or admin-removed post loses its Discord message (default true)
---@field deleteOnAccountDelete? boolean a deleted profile loses all its Discord messages (default true)
---@field deleteOnBan? boolean a banned profile loses all its Discord messages (default true)

---@alias KiwitterFeedJobKind "create"|"edit"|"delete"

---@class (exact) KiwitterFeedJob
---@field kind KiwitterFeedJobKind
---@field postId number
---@field authorId? number
---@field post? SocialPost create / edit payload
---@field tries number transient failures so far

---@class (exact) KiwitterFeedResponse
---@field status number
---@field body? string
---@field headers table
---@field error? string

---@class (exact) PhoneAdminKiwitterData : KiwitterSettings
---@field limits PhoneAdminKiwitterLimits
---@field premium PhoneAdminKiwitterPlan
---@field verified PhoneAdminKiwitterPlan
---@field government SocialBadgeFeatures
---@field business SocialBadgeFeatures

---@class (exact) PhoneAdminKiwitterPlan
---@field active boolean
---@field price number
---@field mode SocialPlanMode
---@field periodDays number
---@field graceDays number
---@field moneyType "bank"|"cash"|"custom"
---@field customAccount string
---@field currencySymbol string
---@field features SocialBadgeFeatures

---@class (exact) PhoneAdminKiwitterLimits
---@field bodyMax number
---@field mediaMax number
---@field bioMax number
---@field postCooldown number seconds between two posts of a profile
---@field pollMaxOptions number
---@field pollMaxDays number
---@field dmRequests boolean first DMs from people the receiver does not follow land in Requests
---@field trendDays number days the trending hashtags look back
---@field searchMax number max characters in a post search
---@field maxProfilesPerAccount number most Kiwitter profiles one phone account can create

---@class (exact) AdminKiwitterBanInput
---@field days? number 1-365, nil = permanent
---@field reason? string
---@field purgePosts? boolean also soft delete every live post of the profile

---@class (exact) AdminKiwitterProfile : SocialProfileSummary
---@field premiumUntil? number
---@field premiumAdmin boolean
---@field premiumAuto boolean
---@field premiumLifetime boolean
---@field verifiedAdmin boolean
---@field verifiedLifetime boolean
---@field verifiedUntil? number
---@field badgeGovernment boolean
---@field badgeBusiness boolean
---@field postsCount number
---@field followersCount number
---@field createdAt number
---@field accountId number
---@field citizenid? string payer, else a character that used the account
---@field hasPassword boolean
---@field otherLogins number phone accounts other than the owner's that remember the profile
---@field email? string login / recovery mail address
---@field ban? SocialBan nil when not banned

---@class (exact) AdminKiwitterReportTarget
---@field kind SocialReportKind
---@field post? SocialPost kind "post"
---@field profile? SocialProfileSummary kind "profile"
---@field body? string kind "message"
---@field sender? SocialProfileSummary kind "message"

---@class (exact) AdminKiwitterReport : SocialReport
---@field target? AdminKiwitterReportTarget nil when the content no longer exists
---@field subjectId? number account the report is about
---@field ban? SocialBan banned rows only, nil once the ban is gone
