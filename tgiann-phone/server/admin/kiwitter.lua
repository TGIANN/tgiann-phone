local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/admin/kiwitter'] = __tlua_m; ---Kiwitter in the phone admin panel (shared/admin/kiwitter.lua): app limits, the Premium and verified badge sale and
---what every badge unlocks from data/kiwitter.json, Premium grants and badges on accounts. Reports and account
---moderation come from tgiann-phone-lib (adminPanel/social).
local SocialPosts, SocialProfiles = __tlua['tgiann-phone/server/phoneLib'].SocialPosts, __tlua['tgiann-phone/server/phoneLib'].SocialProfiles;

local AdminTexts, RegisterPhoneSocialAdminModule = __tlua['tgiann-phone/server/adminPanel/main'].AdminTexts, __tlua['tgiann-phone/server/adminPanel/main'].RegisterPhoneSocialAdminModule;

local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

local KiwitterService = __tlua['tgiann-phone/server/kiwitter'].KiwitterService;

local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;

local KiwitterPresence = __tlua['tgiann-phone/server/kiwitterPresence'].KiwitterPresence;

local APP = "kiwitter"
local GRANT_MODES = { permanent = true, revoke = true, days = true }

---The settings record once the panel loaded data/kiwitter.json.
local data

local function settings()
    return data or PhoneAdmin.files.kiwitter.defaults
end

---Every Kiwitter setting of the admin panel (posting, extra perk lines, Discord feed...).
local function GetKiwitterSettings()
    return settings()
end __tlua_m.GetKiwitterSettings = GetKiwitterSettings;

---Live settings of a plan (premium, verified) from the admin panel.
local function GetKiwitterPlanSettings(plan)
    local all = settings()
    local plans = { premium = all.premium, verified = all.verified }
    return plans[plan]
end __tlua_m.GetKiwitterPlanSettings = GetKiwitterPlanSettings;

---Live app limits (post length, images, cooldown, polls, search...) from the admin panel.
local function GetKiwitterLimits()
    return settings().limits
end __tlua_m.GetKiwitterLimits = GetKiwitterLimits;

---What holding a badge unlocks: the plan features for premium / verified, the badge's own for government / business.
local function GetKiwitterBadgeFeatures(badge)
    local all = settings()
    if badge == "premium" then return all.premium.features end
    if badge == "verified" then return all.verified.features end
    if badge == "government" then return all.government end
    if badge == "business" then return all.business end
    return nil
end __tlua_m.GetKiwitterBadgeFeatures = GetKiwitterBadgeFeatures;

AdminPanel.OnApply("kiwitter", function(_, record)
    if record then data = record end
end)

-- open Kiwitter apps get the new limits and prices right away
AdminPanel.OnApplied("kiwitter", function()
    KiwitterService.pushAppConfig()
end)

local function isInt(value, min, max)
    return type(value) == "number" and value == math.floor(value) and value >= min and value <= max
end

local function profileRow(id)
    id = SocialPosts.cursor(id)
    return id and SocialProfiles.getById(APP, id) or nil
end

---Kiwitter's own account buttons (tgiann-phone-lib SocialAdminAction); the panel refreshes the account after them.
local actions = {
    setPremium = function(value, by)
        local row = profileRow(value.id)
        if not row or not GRANT_MODES[value.mode] then return false, "UI_ADMIN_ERR_INVALID" end
        if value.mode == "days" and not isInt(value.days, 1, 365) then return false, "UI_ADMIN_ERR_INVALID" end
        local ok, errKey = KiwitterService.setPlan(row.id, "premium", value.mode, value.mode == "days" and value.days or nil, by)
        if not ok then return false, errKey or "UI_ADMIN_ERR_INVALID" end
        return true
    end,
    setBadges = function(value)
        local row = profileRow(value.id)
        if not row then return false, "UI_ADMIN_ERR_INVALID" end
        if not KiwitterService.setBadges(row.id, { government = value.government, business = value.business }) then return false, "UI_ADMIN_ERR_INVALID" end
        return true
    end,
}

RegisterPhoneSocialAdminModule("kiwitter", function()
    return {
        label = "UI_ADMIN_MODULE_KIWITTER",
        lang = AdminTexts("UI_ADMIN_MODULE_KIWITTER"),
        enabled = function()
            return PhoneApps.isEnabled("kiwitter")
        end,
        hooks = {
            citizenOf = function(row)
                if type(row.premium_citizenid) == "string" and row.premium_citizenid ~= "" then return row.premium_citizenid end
                return MySQL.scalar.await("SELECT citizenid FROM tgiann_phone_citizen_devices WHERE account_id = ? LIMIT 1", { row.account_id })
            end,
            profileChanged = KiwitterService.badgeChanged,
            verifiedChanged = function(_, handle, verified)
                TriggerEvent("tgiann-phone:hook:socialVerified", APP, handle, verified)
            end,
            banned = KiwitterService.pushBanned,
            unbanned = KiwitterService.pushUnbanned,
            presence = KiwitterPresence.refresh,
            postRemoved = KiwitterService.postRemoved,
            purgePosts = KiwitterService.purgePosts,
            loginsDropped = function(_, accountIds)
                KiwitterService.pushSignedOut(accountIds)
            end,
        },
        actions = actions,
    }
end)
-- built from kiwitter.tlua by cfx-lua-ls
