-- lb-phone compatibility (server): social media. Birdy is this phone's Kiwitter app, "mail" goes to the Mail app.
-- InstaPic, Trendy and DarkChat are tgiann-phone-apps apps (InstaFrame, Tiktak, Shade): LbServer.apps forwards them.
local LbPhoneCompat = __tlua['tgiann-phone/compat/lb-phone/shared'].LbPhoneCompat;

local LbServer = __tlua['tgiann-phone/compat/lb-phone/server'].LbServer;
local PhoneApps = __tlua['tgiann-phone/shared/apps'].PhoneApps;
local KiwitterExports = __tlua['tgiann-phone/server/exports/kiwitter'].KiwitterExports;
local MailExports = __tlua['tgiann-phone/server/exports/mail'].MailExports;

local KIWITTER = "kiwitter"

---This phone's Kiwitter post as an lb-phone Birdy post.
local function toBirdyPost(post)
    local media = post.media
    return {
        id = tostring(post.id),
        username = post.author.handle,
        content = post.body or "",
        attachments = media and #media > 0 and json.encode(media) or nil,
        reply_to = post.parentId and tostring(post.parentId) or nil,
        timestamp = post.createdAt,
        replyToAuthor = post.replyTo and post.replyTo.handle or nil,
        display_name = post.author.displayName,
        profile_image = post.author.avatarUrl,
        verified = post.author.verified == true,
        like_count = post.counts and post.counts.likes or 0,
        reply_count = post.counts and post.counts.replies or 0,
        retweet_count = post.counts and post.counts.reposts or 0,
    }
end

---@param username any "@name" or "name"
local function handleOf(username)
    return type(username) == "string" and username or nil
end

LbServer.export("PostBirdy", function(username, content, attachments, replyTo, hashtags, source)
    if not PhoneApps.isEnabled("kiwitter") then return false end
    local profile = handleOf(username) and KiwitterExports.getKiwitterProfile(username)
    if not profile then return false end
    source = tonumber(source)
    if source and not LbServer.runChecks("postBirdy", source, profile.handle, content, attachments) then return false end

    local body = content ~= nil and tostring(content) or ""
    if type(hashtags) == "table" then
        for _, tag in ipairs(hashtags) do
            if type(tag) == "string" and tag ~= "" then
                local text = "#" .. tag:gsub("^#", "")
                if not body:find(text, 1, true) then body = body == "" and text or (body .. " " .. text) end
            end
        end
    end

    local ok, postId = KiwitterExports.createKiwitterPost(profile.id, {
        body = body,
        media = attachments,
        parentId = replyTo,
    })
    if not ok then return false end
    return true, tostring(postId)
end)

LbServer.export("GetBirdyPost", function(id)
    local post = KiwitterExports.getKiwitterPost(id)
    return post and toBirdyPost(post) or nil
end)

LbServer.export("DeleteBirdyAccount", function(username)
    if not handleOf(username) then return false end
    return (KiwitterExports.deleteKiwitterProfile(username)) == true
end)

---Result of tgiann-phone-apps for a non-Birdy app, `fallback` without it.
local function appsResult(name, fallback, ...)
    local handled, result = LbServer.apps(name, ...)
    if handled then return result end
    LbServer.warnOnce(name .. ":" .. tostring((...)), "needs tgiann-phone-apps for this app")
    return fallback
end

LbServer.export("ToggleVerified", function(app, username, verified)
    if LbPhoneCompat.toSocialApp(app) ~= KIWITTER then return appsResult("ToggleVerified", false, app, username, verified) == true end
    if not handleOf(username) then return false end
    return (KiwitterExports.setKiwitterVerified(username, verified == true)) == true
end)

LbServer.export("IsVerified", function(app, username)
    if LbPhoneCompat.toSocialApp(app) ~= KIWITTER then return appsResult("IsVerified", false, app, username) == true end
    if not handleOf(username) then return false end
    return KiwitterExports.isKiwitterVerified(username)
end)

LbServer.export("GetSocialMediaUsername", function(phoneNumber, app)
    if type(app) == "string" and app:lower() == "mail" then return MailExports.getMailAddress(phoneNumber) end
    if LbPhoneCompat.toSocialApp(app) ~= KIWITTER then return appsResult("GetSocialMediaUsername", false, phoneNumber, app) end
    return KiwitterExports.getKiwitterHandle(phoneNumber) or false
end)

LbServer.export("ChangePassword", function(app, username, password, dontLogOut)
    if type(app) == "string" and app:lower() == "mail" then
        return MailExports.changeMailPassword(username, password, dontLogOut)
    end
    if LbPhoneCompat.toSocialApp(app) == KIWITTER then
        return (KiwitterExports.setKiwitterPassword(handleOf(username) or "", password)) == true
    end
    return appsResult("ChangePassword", false, app, username, password, dontLogOut) == true
end)

AddEventHandler("tgiann-phone:hook:socialPostCreated", function(app, post)
    if app ~= KIWITTER or post.kind == "repost" then return end
    local payload = toBirdyPost(post)
    LbServer.event("kiwitter:newPost", "birdy:newPost", payload)
    LbServer.clientEvent(-1, "kiwitter:newPost", "birdy:newPost", payload)
end)

-- Script posts (playerId 0) skip this: PostBirdy runs the checks itself with the source it was given.
AddEventHandler("tgiann-phone:hook:socialPostCheck", function(app, playerId, handle, body, media)
    if app ~= KIWITTER or playerId == 0 then return end
    if not LbServer.runChecks("postBirdy", playerId, handle, body, media) then CancelEvent() end
end)

AddEventHandler("tgiann-phone:hook:socialVerified", function(app, handle, verified)
    if app ~= KIWITTER then return end
    TriggerEvent("tgiann-phone:toggleVerified", "kiwitter", handle, verified == true)
    if LbPhoneCompat.active then TriggerEvent("lb-phone:toggleVerified", "twitter", handle, verified == true) end
end)
-- built from server_social.tlua by cfx-lua-ls
