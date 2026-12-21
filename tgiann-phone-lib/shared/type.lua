---A message inside a conversation (Messenger core, app-agnostic).
---@class (exact) PhoneMessage
---@field id number
---@field conversationId number
---@field sender string address of the sender (sms: raw phone number)
---@field body? string
---@field media? string[] image urls (one message can carry several)
---@field attachment? PhoneMessageAttachment shared contact, note, voice memo or map point
---@field time number epoch ms
---@field editedAt? number epoch ms of the last edit
---@field deleted? boolean content removed by the sender (placeholder stays in the thread)
---@field kind? "system" group change line, `body` is JSON { key, by, ... }
---@field replyTo? PhoneMessageReplyTo quoted message
---@field forwarded? boolean
---@field expiresAt? number epoch ms a disappearing message leaves the thread
---@field reactions? { address: string, emoji: string }[]

---@class (exact) PhoneMessageReplyTo
---@field id number
---@field sender? string
---@field body? string first 120 characters
---@field media? boolean the quoted message carries pictures
---@field attachment? string attachment type of the quoted message
---@field deleted? boolean the quoted message is gone

---@class (exact) PhoneMessageAttachment
---@field mode? "send"|"request" money cards
---@field note? string money cards: the line written under the amount
---@field color? string shared post: its story background (#rrggbb)
---@field amount? number money cards
---@field type "contact"|"note"|"voice"|"location"|"sticker"|"gif"|"post"|"listing"|"money"
---@field kind? "location"
---@field id? number shared social post / story id (type "post"), classified ad id (type "listing")
---@field story? boolean the shared post is a story
---@field name? string contact display name, voice memo name
---@field number? string contact phone number
---@field avatarUrl? string contact picture
---@field title? string note title, post author handle
---@field body? string note text, post caption
---@field url? string voice memo file, post thumbnail
---@field duration? number voice memo length in ms
---@field x? number location attachment world x
---@field y? number location attachment world y
---@field label? string location attachment place name
---@field seller? number profile id that owns the ad (type "listing")
---@field price? number asking price of the ad
---@field offer? number price offered on the ad
---@field status? "accepted"|"declined"|"paid"|"pending"|"cancelled" listing offer: the seller's answer; money card: its state

---A conversation summary row (Messenger core).
---@class (exact) PhoneConversation
---@field id number
---@field kind? "group" nil = direct chat
---@field address? string the other member's address (direct chats)
---@field title? string group name
---@field avatarUrl? string group picture
---@field description? string group description
---@field memberCount? number groups
---@field role? "owner"|"admin"|"member" caller's role in a group
---@field pinned? boolean
---@field archived? boolean
---@field mutedUntil? number -1 = muted for good, epoch ms = muted until
---@field ttl? number disappearing messages in seconds
---@field lastMessage? PhoneMessage
---@field unread number
---@field peerReadId? number highest message id the other member has read
---@field time? number epoch ms of the last activity
---@field request? boolean kiwitter: pending DM request the caller has not accepted yet
---@field declined? boolean kiwitter: the caller declined this DM request

---Hooks a messaging app plugs into the Messenger core.
---@class (exact) MessengerHooks
---@field resolveAddress fun(source: number):string? the player's address inside the app (nil = app unavailable)
---@field resolveTarget fun(fromAddress: string, target: string):string? validates/normalizes a new-chat target typed in the UI
---@field sourcesOf? fun(address: string):number[] open phones answering to the address (live delivery)
---@field notify? fun(address: string, message: PhoneMessage, group?: { title: string, avatarUrl?: string }) phone notification for the receiving address
---@field canMessage? fun(fromAddress: string, toAddress: string, source: number):boolean, string? checked on every send after the target is resolved (source = the sending player); false + lang key refuses it
---@field decorateConversation? fun(address: string, conversation: PhoneConversation):PhoneConversation? returns the row with app fields added (arguments cross resources as copies)
---@field canMessageGroup? fun(fromAddress: string, conversationId: number):boolean, string? checked on every group send
---@field canCreateGroup? fun(address: string):boolean, string?
---@field maxGroupMembers? fun():number
---@field onSent? fun(fromAddress: string, toAddress: string, message: PhoneMessage, isFirst: boolean) runs after a message is stored, before delivery and notify
---@field onUpdated? fun(message: PhoneMessage, members: string[]) runs after an edited / deleted / reacted message reached the members' phones
---@field readReceipts? fun(address: string):boolean false = the address neither shares nor sees read ticks in 1-on-1 chats (groups always do)

---Client event names a Messenger instance pushes to (consumer resource events).
---@class (exact) MessengerEvents
---@field message string (app, message) new message
---@field updated string (app, message) edited / deleted / reacted message
---@field read string (app, { conversationId, readId, reader }) read receipt
---@field conversation? string (app, conversation | { id, removed = true }) group info / membership change

---@class (exact) ChatConversationsResult
---@field ok boolean
---@field address? string caller's own address inside the app
---@field conversations? PhoneConversation[]
---@field hasMore? boolean

---@class (exact) ChatMessagesResult
---@field ok boolean
---@field messages? PhoneMessage[]
---@field hasMore? boolean

---@class (exact) ChatSendResult
---@field ok boolean
---@field error? string lang key from MessengerHooks.canMessage
---@field message? PhoneMessage

---@class (exact) SocialLimits
---@field bodyMax number post characters without a badge that raises it
---@field mediaMax number images per post without a badge that raises it
---@field bioMax number
---@field handleMin number
---@field handleMax number
---@field postCooldown? number seconds between two posts (server only, not sent to the NUI)
---@field replyCooldown? number seconds between two comments (server only, default 3)
---@field editMinutes? number edit window every profile gets, plans can raise it (0/nil = only plans)
---@field pollMaxOptions? number
---@field pollMaxDays? number

---Hooks a social app plugs into the social core.
---@class (exact) SocialHooks
---@field payerOf? fun(accountId: number):string? citizen who pays an auto renewal when the profile row has none
---@field onRevenue? fun(amount: number, plan: SocialPlan) money a plan sale brought in (treasury / billing ledger)
---@field imageAllowed? fun(url: any):string? image link check (url, "" = clear, nil = refused); default http(s) only
---@field authSettings? fun():table code rules overriding config.socialAuth (codeTtlMinutes, maxTries, resendSeconds, maxPerHour)
---@field limits fun():SocialLimits
---@field badgeFeatures? fun(badge: SocialBadge):SocialBadgeFeatures? what holding a badge unlocks (nil = nothing)
---@field notify? fun(receiverId: number, kind: SocialNotificationKind, actor: SocialProfileRow, post?: { id: number }) stores + pushes a social notification
---@field reportReasons? fun():string[] reasons a report may carry
---@field plan? fun(plan: SocialPlan):SocialPlanSettings? settings of a paid plan (nil = the plan is not sold)
---@field onPlan? fun(plan: SocialPlan, profileId: number, event: SocialPlanEvent, amount?: number) renewal loop state change

---@alias SocialPlan "premium"|"verified"
---once = bought for good, timed = one period without renewal, subscription = renews every period.
---@alias SocialPlanMode "once"|"timed"|"subscription"

---@class (exact) SocialPlanSettings
---@field plan SocialPlan
---@field active boolean
---@field price number
---@field mode SocialPlanMode
---@field periodDays number
---@field graceDays number
---@field moneyType "bank"|"cash"|"custom"
---@field customAccount string framework money account for moneyType "custom"
---@field features SocialBadgeFeatures what holding the plan unlocks
---@field reason string bank history text of a charge
---@field app? string app the settings belong to, set by SocialPlans.settingsOf

---Plan offer the phone shows (snapshot + "config" delta).
---@class (exact) SocialPlanConfig
---@field active boolean
---@field price number
---@field mode SocialPlanMode
---@field periodDays number
---@field features SocialBadgeFeatures what holding the plan unlocks
---@field currencySymbol? string custom currency sign, nil = the default money format

---@alias SocialPlanEvent "renewed"|"failed"|"expired"|"ended"
---@alias SocialPlanLogKind "buy"|"renew"|"fail"|"cancel"|"grant"|"revoke"|"expire"

---@class (exact) SocialPlanStatus
---@field on boolean held right now (grace included)
---@field admin boolean granted by an admin, never charged
---@field lifetime boolean bought for good (mode "once")
---@field auto boolean renews automatically
---@field until? number epoch ms the paid period ends
---@field since? number epoch ms of the first purchase or grant
---@field inGrace boolean renewal failed, still held while it retries

---tgiann_phone_social_profiles row.
---@class (exact) SocialProfileRow
---@field id number
---@field app string
---@field account_id number
---@field handle string lowercase
---@field display_name string
---@field bio? string
---@field avatar_url? string
---@field banner_url? string
---@field location? string
---@field verified boolean|number
---@field premium_until? number epoch ms
---@field premium_admin boolean|number
---@field premium_since? number epoch ms of the first premium
---@field premium_auto? boolean|number renews automatically
---@field premium_citizenid? string payer
---@field premium_lifetime? boolean|number bought for good
---@field verified_admin? boolean|number verified badge set by an admin
---@field verified_until? number epoch ms
---@field verified_since? number epoch ms of the first verified plan
---@field verified_auto? boolean|number renews automatically
---@field verified_citizenid? string payer
---@field verified_lifetime? boolean|number bought for good
---@field badge_government? boolean|number
---@field badge_business? boolean|number
---@field badge_pref? SocialBadge badge shown next to the name while held
---@field signed_out? boolean|number seeds the owner's login row as inactive
---@field password? string plaintext; anyone who knows it can log in from another phone
---@field email? string login / recovery mail address (lowercase), unique per app
---@field posts_count number
---@field followers_count number
---@field following_count number
---@field created_at number epoch ms

---tgiann_phone_social_posts row, joined with the author's profile columns.
---@class (exact) SocialPostRow
---@field id number
---@field app string
---@field profile_id number
---@field kind SocialPostKind
---@field parent_id? number
---@field quote_id? number
---@field body? string
---@field media? string JSON string[]
---@field created_at number epoch ms
---@field edited_at? number epoch ms
---@field deleted boolean|number
---@field like_count number
---@field reply_count number
---@field repost_count number
---@field quote_count number
---@field view_count number
---@field bookmark_count number
---@field edit_count? number
---@field poll? string JSON SocialPollStored
---@field parent_handle? string handle of the live parent post author (replies)
---@field author_handle? string
---@field author_display_name? string
---@field author_avatar_url? string
---@field author_verified? boolean|number
---@field author_premium_until? number
---@field author_premium_admin? boolean|number
---@field author_premium_auto? boolean|number
---@field author_premium_lifetime? boolean|number
---@field author_badge_government? boolean|number
---@field author_badge_business? boolean|number
---@field author_badge_pref? SocialBadge

---@alias SocialPostKind "post"|"reply"|"quote"|"repost"

---@alias SocialBadge "government"|"business"|"verified"|"premium"

---@class (exact) SocialProfileSummary
---@field id number
---@field handle string
---@field displayName string
---@field avatarUrl? string
---@field verified boolean
---@field premium boolean
---@field badges SocialBadge[] held badges, government > business > verified > premium
---@field badge? SocialBadge shown next to the name

---@class (exact) SocialProfile : SocialProfileSummary
---@field bio? string
---@field bannerUrl? string
---@field location? string
---@field createdAt number epoch ms
---@field postsCount number
---@field followersCount number
---@field followingCount number
---@field viewer? SocialProfileViewer
---@field mine? boolean the caller's own profile
---@field premiumUntil? number own profile: epoch ms the paid period ends
---@field premiumAdmin? boolean own profile: granted by an admin
---@field premiumAuto? boolean own profile: renews automatically
---@field premiumSince? number own profile: epoch ms of the first premium
---@field premiumLifetime? boolean own profile: premium bought for good
---@field verifiedAdmin? boolean own profile: verified badge granted by an admin
---@field verifiedLifetime? boolean own profile: verified badge bought for good
---@field verifiedUntil? number own profile: epoch ms the verified plan ends
---@field badgePref? SocialBadge|false own profile: chosen badge, false for automatic
---@field hasPassword? boolean own profile: a login password is set
---@field hasEmail? boolean own profile: an e-mail is set
---@field email? string own profile: full address for the owner's phone, masked (j***@domain) for others

---Remembered profile of a phone account (switcher / signed-out list).
---@class (exact) SocialLoginAccount : SocialProfileSummary
---@field owned boolean created by this phone account
---@field active boolean the phone is signed into it

---@alias SocialAuthPurpose "signup"|"reset"|"email"

---Per-app side of the shared e-mail account flow (server/social/authFlow.lua).
---@class (exact) SocialAuthAdapter
---@field name string brand shown as the mail sender and inside the mail texts
---@field mail SocialAuthMailer the phone's own mail system
---@field context fun(source: number):SocialAuthContext?, string? phone state, or nil + error key when the app is unavailable
---@field canSignup fun(accountId: number):string? error key that blocks a new profile (limit, ban)
---@field signedUp fun(source: number, accountId: number, row: SocialProfileRow):table signs the new profile in, answers with the app snapshot
---@field setPassword fun(row: SocialProfileRow, password: string) stores the password and signs the other phones out
---@field emailChanged fun(row: SocialProfileRow) pushes the new e-mail to the phones signed into the profile
---@field signIn fun(source: number, accountId: number, row: SocialProfileRow):table "Log in with Mail" into an existing profile, answers with the app snapshot
---@field suggestName? fun(source: number):string? display name offered for a new profile (character / phone owner name)

---Mail system of the phone an app runs on; every text is built by the app (its language file).
---@class (exact) SocialAuthMailer
---@field enabled fun():boolean mails can be sent right now
---@field normalize fun(value: any):string? lower-case address, nil when it is not an address
---@field exists fun(address: string):boolean the address is a real mailbox of this phone system
---@field addressesOf fun(ctx: SocialAuthContext, source: number):string[] addresses the player can pick
---@field sendCode fun(purpose: SocialAuthPurpose, to: string, code: string, vars: { displayName?: string, handle?: string }, minutes: number):boolean
---@field sendNotice fun(kind: "welcome"|"mailWelcome"|"password"|"emailChanged", to: string, vars: { displayName?: string, handle?: string, maskedEmail?: string })

---@class (exact) SocialAuthContext
---@field accountId number phone account
---@field profile? SocialProfileRow profile the phone is signed into
---@field owner boolean the phone account created that profile
---@field banned boolean that profile is banned

---tgiann_phone_social_codes row (payload decoded).
---@class (exact) SocialAuthCodeRow
---@field id number
---@field app string
---@field purpose SocialAuthPurpose
---@field address string
---@field profile_id? number
---@field code string 6 digits
---@field tries number tries spent
---@field payload? table pending sign up data { accountId, handle, displayName, avatarUrl?, password }
---@field created_at number epoch ms
---@field expires_at number epoch ms, 0 = used or replaced

---E-mail codes of the social apps (config.socialAuth: this lib's admin panel tab "Social rules", tgiann-phone's "App settings").
---@class (exact) SocialAuthConfig
---@field codeTtlMinutes number
---@field maxTries number
---@field resendSeconds number
---@field maxPerHour number

---@class (exact) SocialPostCounts
---@field likes number
---@field replies number
---@field reposts number
---@field quotes number
---@field views number
---@field bookmarks number

---@class (exact) SocialPost
---@field id number
---@field kind SocialPostKind
---@field author SocialProfileSummary
---@field body? string
---@field media string[]
---@field createdAt number epoch ms
---@field editedAt? number epoch ms
---@field editCount number
---@field parentId? number
---@field replyTo? SocialReplyTo kind "reply" only
---@field quote? SocialPost original post for kind "quote" / "repost" (one level)
---@field poll? SocialPoll
---@field counts SocialPostCounts
---@field viewer SocialViewerFlags
---@field mentions SocialProfileSummary[]
---@field deleted? boolean admin report view of a removed post
---@field location? string set by the app that owns the post
---@field pinned? boolean
---@field commentsOff? boolean
---@field followingAuthor? boolean
---@field reel? boolean
---@field hideLikes? boolean
---@field archived? boolean
---@field tagged? SocialProfileSummary[]
---@field visibility? string
---@field sound? string

---@class (exact) SocialDelta
---@field type "post"|"postRemoved"|"profile"|"counts"|"poll"|"feedHint"|"notif"|"banned"|"unbanned"|"profileDeleted"|"presence"|"config"|"signedOut"
---@field reason? "password" type "signedOut": the owner changed the password
---@field post? SocialPost type "post"
---@field id? number type "postRemoved" / "counts" / "poll" / "feedHint" / "profileDeleted" / "presence"
---@field profile? SocialProfile type "profile"
---@field counts? table<string, number> type "counts" (partial)
---@field poll? SocialPoll type "poll" (without myVote)
---@field item? SocialNotification type "notif"
---@field unread? number type "notif"
---@field ban? SocialBan type "banned"
---@field online? boolean type "presence": DM partner `id` came online / went offline
---@field limits? SocialLimits type "config"
---@field plans? table<SocialPlan, SocialPlanConfig> type "config"
---@field features? table<SocialBadge, SocialBadgeFeatures> type "config"

---@class (exact) SocialReplyTo
---@field id number parent post id
---@field handle string parent author handle, "" when the parent is deleted

---Poll as stored in tgiann_phone_social_posts.poll.
---@class (exact) SocialPollStored
---@field options string[]
---@field endsAt number epoch ms

---@class (exact) SocialPollOption
---@field text string
---@field votes number

---@class (exact) SocialPoll
---@field options SocialPollOption[]
---@field total number
---@field endsAt number epoch ms
---@field ended boolean
---@field myVote? number zero-based choice of the viewer

---@class (exact) SocialViewerFlags
---@field liked boolean
---@field reposted boolean
---@field bookmarked boolean

---Batch-loaded data shared by every payload of a page.
---@class (exact) SocialPostContext
---@field mentions table<number, SocialProfileSummary[]>
---@field flags table<number, SocialViewerFlags>
---@field polls table<number, SocialPoll>

---@alias SocialReactionKind "like"|"bookmark"
---@alias SocialNotificationKind "like"|"reply"|"repost"|"quote"|"mention"|"follow"

---@class (exact) SocialNotification
---@field id number
---@field kind SocialNotificationKind
---@field actor SocialProfileSummary
---@field post? SocialPost
---@field createdAt number epoch ms
---@field seen boolean

---@class (exact) SocialPollDraft
---@field options string[]
---@field durationMinutes number

---@class (exact) SocialCreateInput
---@field body? string
---@field media? string[]
---@field kind? SocialPostKind
---@field parentId? number
---@field quoteId? number
---@field poll? SocialPollDraft

---@class (exact) SocialProfileViewer
---@field following boolean
---@field followedBy boolean
---@field blocked? boolean the viewer blocked this profile
---@field blockedBy? boolean this profile blocked the viewer (payload carries the summary fields only)

---@class (exact) SocialFollowItem : SocialProfileSummary
---@field following boolean the viewer follows this profile

---@class (exact) SocialTrend
---@field tag string
---@field count number

---@alias SocialReportKind "post"|"profile"|"message"
---@alias SocialDmStatus "pending"|"accepted"|"declined"

---@class (exact) SocialReport
---@field id number
---@field kind SocialReportKind
---@field targetId number post id, profile id or message id
---@field reason string
---@field note? string
---@field status "open"|"dismissed"|"removed"|"banned"
---@field createdAt number epoch ms
---@field resolvedAt? number epoch ms, closed reports only
---@field resolvedBy? string admin name, closed reports only
---@field reporter SocialProfileSummary

---What holding a badge unlocks; a profile holding several badges gets the widest of each.
---@class (exact) SocialBadgeFeatures
---@field edit boolean own posts can be edited
---@field editMinutes number edit window after posting
---@field longPosts boolean posts up to bodyMax characters
---@field bodyMax number
---@field moreMedia boolean up to mediaMax images per post
---@field mediaMax number
---@field highlight boolean replies are shown first and highlighted

---@class (exact) SocialPerks
---@field edit? number edit window in minutes, nil = no editing
---@field bodyMax? number raised post length, nil = the normal limit
---@field mediaMax? number raised images per post, nil = the normal limit
---@field highlight boolean

---@class (exact) SocialBanRow
---@field reason? string
---@field banned_by string
---@field banned_at number epoch ms
---@field until_at? number epoch ms, nil = permanent

---@class (exact) SocialBan
---@field reason? string shown to the player
---@field bannedAt number epoch ms
---@field until? number epoch ms, nil = permanent
---@field permanent boolean

---@class (exact) PhoneSocialAdminHooks
---@field citizenOf? fun(row: SocialProfileRow):string? citizen id shown on the account card
---@field profileChanged? fun(profileId: number) verified, password or purge changed the profile: push it to the app
---@field verifiedChanged? fun(profileId: number, handle: string, verified: boolean)
---@field banned? fun(profileId: number, ban: table) tell the open apps of the profile
---@field unbanned? fun(profileId: number)
---@field presence? fun(profileId: number) refresh online state after a ban, unban or password change
---@field postRemoved? fun(row: SocialPostRow) a moderator removed the post (counters, live feeds)
---@field purgePosts? fun(profileId: number) takes over the purge of a banned profile's posts
---@field loginsDropped? fun(profileId: number, accountIds: number[]) a new password signed these accounts out

---@class (exact) PhoneSocialAdminModule
---@field app? string social app id, the module name by default
---@field label string lang key of the shown name, or plain text
---@field description? string
---@field icon? string Font Awesome icon name
---@field order? number
---@field lang? table<string, table<string, string>> texts per language code
---@field enabled? fun():boolean false hides the pending count
---@field hooks? PhoneSocialAdminHooks
---@field snapshot? fun():table the app's own config sections (limits, premium, verified, badges), merged with the report count and stats
---@field applyPatch? fun(patch: { module: string, section: string, value: any }, source: number, by: string):boolean, string?, (string|table)? sections the lib does not handle (by = the admin's character name); an answer { profileId = id } is sent back as that fresh account
---@field request? fun(name: string, data: table, source: number):table reads other than "password"
---@field actions? table<string, fun(value: table, by: string):boolean, string?, table?> the app's own account buttons in the phone admin panel (by = the admin's character name); an answer { profileId = id } refreshes that account

---@class (exact) PhoneLibCameraLensConfig
---@field front { lift: number, pull: number, side: number, aimHeight: number, fallback: { bone: number, offset: { x: number, y: number, z: number } } }
---@field back { forward: number, height: number, side: number, aimDistance: number, turnSpeed: number, hideSelf: boolean }

---@class (exact) PhoneLibCameraConfig
---@field dragSensitivity number drag speed multiplier
---@field invertX boolean dragging right turns the camera left
---@field invertY boolean dragging up tilts the camera down
---@field lens PhoneLibCameraLensConfig
---@field tripod { active: boolean, maxDistance: number, prop: string|false, propBack: number, propHeading: number }
---@field selfieStick { active: boolean }

---The global `config`: tgiann-lib's config table (getConfig) with configs/*.lua and the admin panel sections
---(data/*.json, shared/admin/settings.lua) on top. Typed in configs/config.lua.
---@class (exact) PhoneLibConfig : TgiannLibConfig
---@field langs table<string, table<string, string>>
---@field admin { command: string, noticeDelay: number }
---@field videoRelay PhoneLibVideoRelayConfig
---@field liveKit { url: string, apiKey: string, apiSecret: string }
---@field camera PhoneLibCameraConfig
---@field weather { temperatureUnit: "C"|"F" }
---@field socialAuth SocialAuthConfig
---@field reportModeration PhoneLibReportModerationConfig

---@alias PhoneLibVideoRelayType "none"|"cloudflare"|"coturn"|"custom"

---@class (exact) PhoneLibVideoRelayConfig
---@field type PhoneLibVideoRelayType
---@field stun string[]
---@field credentialTtl number
---@field cloudflare { turnKeyId: string, apiToken: string }
---@field coturn { secret: string, urls: string[] }
---@field custom { iceServers: PhoneLibIceServer[] }

---An RTCPeerConnection ICE server.
---@class (exact) PhoneLibIceServer
---@field urls string|string[]
---@field username? string
---@field credential? string

---The ICE servers a player in a video session may use.
---@class (exact) PhoneLibIceResult
---@field ok boolean
---@field iceServers? PhoneLibIceServer[]

---@class (exact) PhoneLibReportRule
---@field enabled boolean
---@field reports number

---@class (exact) PhoneLibBanRule : PhoneLibReportRule
---@field permanent boolean
---@field days number
---@field purgePosts boolean
---@field reason string

---@class (exact) PhoneLibReportModerationConfig
---@field by string
---@field deletePost PhoneLibReportRule
---@field banAccount PhoneLibBanRule
---@field apps { app: string, deletePost: PhoneLibReportRule, banAccount: PhoneLibBanRule }[] an app's own rules instead of the general ones

-- tgiann-lib admin panel hooks (its adminPanel files are loaded at run time, so their docs do not reach here)

--- What a list tab asks `AdminPanel.OnQuery` for.
---@class (exact) AdminPanelQuery
---@field search string
---@field filter string
---@field cursor any

--- One edit of a panel record, as `AdminPanel.Rule` and `AdminPanel.OnApplied` get it.
---@class (exact) AdminPanelPatch
---@field file string
---@field key string
---@field action "set"|"create"|"delete"
---@field section? string
---@field value? any

--- A report was filed (`opened`) or reports were closed: the moderation panel badge follows.
---@class (exact) SocialReportsChange
---@field opened? integer
---@field closed? integer[]

---@event tgiann-phone-lib:social:reports fun(app: string, change: SocialReportsChange)

--- WebRTC signalling between two members of a video session: the sender's client names `to`, the server relays it
--- to that member with `from`.
---@class (exact) VideoSignal
---@field scope string
---@field type "offer"|"answer"|"ice"
---@field payload any
---@field to? string
---@field from? string

---@event tgiann-phone-lib:videoSignal fun(data: VideoSignal)
---@event tgiann-phone-lib:admin:playerLoaded fun()
--- the phone camera opened, closed or changed lens; `stick` = selfie-stick length step (0 = none)
---@event tgiann-phone-lib:cameraState fun(active: boolean, front: boolean, tripod: boolean, stick: number)
---@event tgiann-phone-lib:cameraStickTilt fun(degrees: number)
---@event tgiann-phone-lib:cameraZoomStep fun(dir: integer)

---A report of the social moderation panel: flat values only (the export and the latent event to the panel carry
---it). The panel adds the texts (appText ... banText) before it shows the row.
---@class (exact) PhoneSocialAdminReport
---@field app string
---@field id number
---@field kind string
---@field reason string
---@field reasonKey string
---@field note string
---@field status string
---@field open boolean
---@field isPost boolean
---@field createdAt number
---@field resolvedAt? number
---@field resolvedBy string
---@field reporter string
---@field subject string
---@field subjectId? number
---@field targetId? number
---@field targetText string
---@field targetGone boolean
---@field media? string
---@field banUntil? number
---@field banPermanent boolean
---@field appText? string
---@field kindText? string
---@field reasonText? string
---@field statusText? string
---@field canRemove? boolean
---@field banText? string

---An account of the social moderation panel. The list rows carry app ... banned only; the panel adds the texts.
---@class (exact) PhoneSocialAdminAccount
---@field app string
---@field id number
---@field handle string
---@field name string
---@field email string
---@field verified boolean
---@field premium boolean
---@field banned boolean
---@field citizenid? string
---@field premiumUntil? number
---@field premiumLifetime? boolean
---@field premiumAdmin? boolean
---@field government? boolean
---@field business? boolean
---@field banUntil? number
---@field banPermanent? boolean
---@field banReason? string
---@field postsCount? number
---@field followersCount? number
---@field createdAt? number
---@field hasPassword? boolean
---@field otherLogins? number
---@field appText? string
---@field premiumText? string
---@field banText? string
---@field passwordText? string

---Overview numbers of a social app.
---@class (exact) PhoneSocialAdminStats
---@field profiles number
---@field premiumActive number
---@field postsToday number

---What a report points at, added by the moderation core (withTargets).
---@alias PhoneSocialAdminTarget { kind: "post", post: SocialPost }|{ kind: "profile", profile: SocialProfileSummary }|{ kind: "message", body?: string, sender?: SocialProfileSummary }

---A report with what it points at.
---@class (exact) PhoneSocialAdminReportItem : SocialReport
---@field target? PhoneSocialAdminTarget
---@field subjectId? number
---@field ban? SocialBan

---The account card of the moderation core: a profile summary with the admin's fields added.
---@class (exact) PhoneSocialAdminProfile : SocialProfileSummary
---@field premiumUntil? number
---@field premiumAdmin? boolean
---@field premiumAuto? boolean
---@field premiumLifetime? boolean
---@field verifiedLifetime? boolean
---@field verifiedUntil? number
---@field verifiedAdmin? boolean
---@field badgeGovernment? boolean
---@field badgeBusiness? boolean
---@field postsCount? number
---@field followersCount? number
---@field createdAt? number
---@field accountId? number
---@field citizenid? string
---@field hasPassword? boolean
---@field email? string
---@field otherLogins? number
---@field ban? SocialBan

---What a moderation button answers.
---@class (exact) PhoneSocialAdminResult
---@field ok? boolean
---@field errKey? string
---@field ids? number[]
---@field profileId? number
---@field password? string|false
