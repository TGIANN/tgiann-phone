---Kiwitter app: NUI callbacks are thin proxies to the server, deltas are forwarded to the UI.
local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local CALLBACKS = {
    "kiwitterData", "kiwitterUpdateProfile", "kiwitterProfile", "kiwitterProfilePosts",
    "kiwitterFeed", "kiwitterCreatePost", "kiwitterDeletePost", "kiwitterFollow", "kiwitterSearchProfiles",
    "kiwitterPost", "kiwitterReplies", "kiwitterRepost", "kiwitterLike", "kiwitterBookmark", "kiwitterBookmarks",
    "kiwitterVote", "kiwitterViewed", "kiwitterNotifications", "kiwitterNotificationsSeen",
    "kiwitterSearchPosts", "kiwitterHashtag", "kiwitterExplore", "kiwitterFollowers", "kiwitterFollowing", "kiwitterProfiles",
    "kiwitterBlock", "kiwitterBlocked", "kiwitterReport", "kiwitterDmRequest",
    "kiwitterPlanInfo", "kiwitterPlanBuy", "kiwitterPlanCancel", "kiwitterPlanResume", "kiwitterEditPost",
    "kiwitterSetBadgePref", "kiwitterSignOut", "kiwitterDeleteAccount",
    "kiwitterLogin", "kiwitterSwitchAccount", "kiwitterForgetAccount", "kiwitterSetPassword",
    "kiwitterNotifySettings", "kiwitterSetNotifySettings",
}

for _, name in ipairs(CALLBACKS) do
    RegisterNuiCallback(name, function(data, cb)
        cb(lib.callback.await("tgiann-phone:" .. name, false, data) or { ok = false })
    end)
end

RegisterNetEvent("tgiann-phone:kiwitterDelta")
AddEventHandler("tgiann-phone:kiwitterDelta", function(delta)
    UiUtility.sendNuiMessage("kiwitterDelta", delta)
end)
-- built from kiwitter.tlua by cfx-lua-ls
