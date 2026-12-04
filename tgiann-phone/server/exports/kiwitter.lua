---Kiwitter profile by id or handle ("@name" or "name").
---@param profile number|string profile id or handle
---@return KiwitterProfileInfo?
local function getKiwitterProfile(profile)
    local row = KiwitterService.getProfile(profile)
    if not row then return nil end
    local summary = SocialProfiles.toSummary(row)
    return {
        id = row.id,
        handle = row.handle,
        displayName = row.display_name,
        avatarUrl = row.avatar_url,
        verified = summary.verified,
        premium = summary.premium,
        badges = summary.badges,
        badge = summary.badge,
    }
end
PhoneExports.getKiwitterProfile = getKiwitterProfile
Export("GetKiwitterProfile", getKiwitterProfile)

---Posts (or replies, with parentId) as a Kiwitter profile with the same rules as the app.
---@param profile number|string profile id or handle
---@param data { body?: string, media?: string[], parentId?: number, quoteId?: number }
---@return boolean ok, number|string postIdOrError
local function createKiwitterPost(profile, data)
    if type(data) ~= "table" then return false, "UI_SOCIAL_MSG_FAILED" end
    local parentId = tonumber(data.parentId)
    local quoteId = tonumber(data.quoteId)
    local kind = "post"
    if parentId then
        kind = "reply"
    elseif quoteId then
        kind = "quote"
    end
    return KiwitterService.createPost(profile, {
        body = data.body ~= nil and tostring(data.body) or "",
        media = type(data.media) == "table" and data.media or nil,
        kind = kind,
        parentId = parentId,
        quoteId = quoteId,
    })
end
PhoneExports.createKiwitterPost = createKiwitterPost
Export("CreateKiwitterPost", createKiwitterPost)

---Kiwitter post by id.
---@param postId number|string
---@return SocialPost?
local function getKiwitterPost(postId)
    return SocialPosts.get("kiwitter", tonumber(postId) or 0, nil)
end
PhoneExports.getKiwitterPost = getKiwitterPost
Export("GetKiwitterPost", getKiwitterPost)

---Deletes a Kiwitter profile like the in-app "Delete account".
---@param profile number|string profile id or handle
---@return boolean ok, string? error
local function deleteKiwitterProfile(profile)
    return KiwitterService.deleteProfile(profile)
end
PhoneExports.deleteKiwitterProfile = deleteKiwitterProfile
Export("DeleteKiwitterProfile", deleteKiwitterProfile)

---Sets or clears the verified badge of a Kiwitter profile.
---@param profile number|string profile id or handle
---@param verified boolean
---@return boolean ok, string? error
local function setKiwitterVerified(profile, verified)
    return KiwitterService.setVerified(profile, verified == true)
end
PhoneExports.setKiwitterVerified = setKiwitterVerified
Export("SetKiwitterVerified", setKiwitterVerified)

---Whether a Kiwitter profile has the verified badge.
---@param profile number|string profile id or handle
---@return boolean
local function isKiwitterVerified(profile)
    local row = KiwitterService.getProfile(profile)
    return row ~= nil and SocialApp.bool(row.verified)
end
PhoneExports.isKiwitterVerified = isKiwitterVerified
Export("IsKiwitterVerified", isKiwitterVerified)

---Grants a Kiwitter plan for good or for extra days, or takes it back (a bought plan included). Never charged.
---@param profile number|string profile id or handle
---@param plan "premium"|"verified"
---@param mode "permanent"|"days"|"revoke"
---@param days? number extra days for mode "days" (1-3650), added on top of a running period
---@return boolean ok, string? error
local function setKiwitterPlan(profile, plan, mode, days)
    return KiwitterService.setPlan(profile, plan, mode, days)
end
PhoneExports.setKiwitterPlan = setKiwitterPlan
Export("SetKiwitterPlan", setKiwitterPlan)

---State of a Kiwitter plan: held, granted by an admin, bought for good, renewing, end date, grace. nil = unknown profile or plan.
---@param profile number|string profile id or handle
---@param plan "premium"|"verified"
---@return SocialPlanStatus?
local function getKiwitterPlan(profile, plan)
    return KiwitterService.getPlan(profile, plan)
end
PhoneExports.getKiwitterPlan = getKiwitterPlan
Export("GetKiwitterPlan", getKiwitterPlan)

---Whether a Kiwitter profile holds a plan right now (grace days included).
---@param profile number|string profile id or handle
---@param plan "premium"|"verified"
---@return boolean
local function hasKiwitterPlan(profile, plan)
    local status = KiwitterService.getPlan(profile, plan)
    return status ~= nil and status.on
end
PhoneExports.hasKiwitterPlan = hasKiwitterPlan
Export("HasKiwitterPlan", hasKiwitterPlan)

---Grants Kiwitter Premium for good or for extra days, or takes it back. Same as SetKiwitterPlan(profile, "premium", ...).
---@param profile number|string profile id or handle
---@param mode "permanent"|"days"|"revoke"
---@param days? number
---@return boolean ok, string? error
local function setKiwitterPremium(profile, mode, days)
    return KiwitterService.setPlan(profile, "premium", mode, days)
end
PhoneExports.setKiwitterPremium = setKiwitterPremium
Export("SetKiwitterPremium", setKiwitterPremium)

---Whether a Kiwitter profile has Premium right now.
---@param profile number|string profile id or handle
---@return boolean
local function isKiwitterPremium(profile)
    return hasKiwitterPlan(profile, "premium")
end
PhoneExports.isKiwitterPremium = isKiwitterPremium
Export("IsKiwitterPremium", isKiwitterPremium)

---Turns one badge on or off: "government" and "business" are plain badges, "verified" and "premium" grant or revoke that plan for good.
---@param profile number|string profile id or handle
---@param badge "government"|"business"|"verified"|"premium"
---@param on boolean
---@return boolean ok, string? error
local function setKiwitterBadge(profile, badge, on)
    on = on == true
    if badge == "government" or badge == "business" then return KiwitterService.setBadges(profile, { [badge] = on }) end
    if badge == "verified" or badge == "premium" then return KiwitterService.setPlan(profile, badge, on and "permanent" or "revoke") end
    return false, "UI_SOCIAL_MSG_FAILED"
end
PhoneExports.setKiwitterBadge = setKiwitterBadge
Export("SetKiwitterBadge", setKiwitterBadge)

---Badges a Kiwitter profile holds (government > business > verified > premium) and the one shown next to its name.
---@param profile number|string profile id or handle
---@return { badges: SocialBadge[], badge?: SocialBadge }?
local function getKiwitterBadges(profile)
    local row = KiwitterService.getProfile(profile)
    if not row then return nil end
    local summary = SocialProfiles.toSummary(row)
    return { badges = summary.badges, badge = summary.badge }
end
PhoneExports.getKiwitterBadges = getKiwitterBadges
Export("GetKiwitterBadges", getKiwitterBadges)

---Whether a Kiwitter profile holds one badge.
---@param profile number|string profile id or handle
---@param badge "government"|"business"|"verified"|"premium"
---@return boolean
local function hasKiwitterBadge(profile, badge)
    local info = getKiwitterBadges(profile)
    if not info then return false end
    for _, held in ipairs(info.badges) do
        if held == badge then return true end
    end
    return false
end
PhoneExports.hasKiwitterBadge = hasKiwitterBadge
Export("HasKiwitterBadge", hasKiwitterBadge)

---What the profile's badges unlock right now: edit window (minutes), post length and images per post (nil = the
---normal limit), highlighted replies.
---@param profile number|string profile id or handle
---@return SocialPerks?
local function getKiwitterPerks(profile)
    local row = KiwitterService.getProfile(profile)
    if not row then return nil end
    return SocialProfiles.perksOf(row)
end
PhoneExports.getKiwitterPerks = getKiwitterPerks
Export("GetKiwitterPerks", getKiwitterPerks)

---Handle of the Kiwitter profile the phone behind a number is signed into.
---@param phoneNumber string|number
---@return string? handle
local function getKiwitterHandle(phoneNumber)
    local number = PhoneExports.digits(phoneNumber)
    if not number then return nil end
    return KiwitterService.getHandleByNumber(number)
end
PhoneExports.getKiwitterHandle = getKiwitterHandle
Export("GetKiwitterHandle", getKiwitterHandle)

---Sets or clears (nil or "") a Kiwitter profile password; every other phone is signed out of it.
---@param profile number|string profile id or handle
---@param password? string
---@return boolean ok, string? error
local function setKiwitterPassword(profile, password)
    return KiwitterService.setPassword(profile, password)
end
PhoneExports.setKiwitterPassword = setKiwitterPassword
Export("SetKiwitterPassword", setKiwitterPassword)
