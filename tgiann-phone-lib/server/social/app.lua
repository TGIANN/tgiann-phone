local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone-lib/server/social/app'] = __tlua_m; ---App-agnostic social core (profiles, follows, posts). Every social app (kiwitter, instaframe...) registers
---its hooks: all rows share the same tables, separated by the `app` column.
;

---@class SocialApp : OxClass
---@field app string
---@field hooks SocialHooks
---@field owner string resource that registered the app
local SocialApp = Class("SocialApp") __tlua_m.SocialApp = SocialApp;

---@type table<string, SocialApp>
SocialApp.instances = {}

---@param app string unique app id, becomes the `app` column
function SocialApp:constructor(app, hooks, owner)
    self.app = app
    self.hooks = hooks
    self.owner = owner
    SocialApp.instances[app] = self
end

AddEventHandler("onResourceStop", function(resource)
    for app, instance in pairs(SocialApp.instances) do
        if instance.owner == resource then SocialApp.instances[app] = nil end
    end
end)

function SocialApp.get(app)
    return SocialApp.instances[app]
end

function SocialApp.limitsOf(app)
    return SocialApp.instances[app].hooks.limits()
end

---Hands a social notification to the app (in its own thread, the caller does not wait). Self actions and blocked pairs are skipped.
---@param receiverId number receiver profile id
---@param post? { id: number } the post the notification points at
function SocialApp:notify(receiverId, kind, actor, post)
    if not self.hooks.notify or not receiverId or receiverId == actor.id then return end
    CreateThread(function()
        if __tlua['tgiann-phone-lib/server/social/blocks'].SocialBlocks.eitherBlocked(self.app, receiverId, actor.id) then return end
        self.hooks.notify(receiverId, kind, actor, post)
    end)
end

---Static entry of `notify` for other resources.
function SocialApp.notifyProfile(app, receiverId, kind, actor, post)
    local instance = SocialApp.instances[app]
    if instance then instance:notify(receiverId, kind, actor, post) end
end

---Image link check of the app (`imageAllowed` hook): http(s) or a tgiann-phone TGI Avatar code by default.
---@return string? url "" clears, nil means refused
function SocialApp.imageAllowed(app, url)
    local instance = SocialApp.instances[app]
    if instance and instance.hooks.imageAllowed then return instance.hooks.imageAllowed(url) end
    if type(url) ~= "string" then return nil end
    if url == "" then return "" end
    url = url:sub(1, 255)
    if #url <= 120 and url:match("^avatar:1:[%w%.%-]+$") then return url end
    return url:match("^https?://") and url or nil
end

---@return number epoch ms
function SocialApp.now()
    return os.time() * 1000
end

function SocialApp.bool(value)
    return value == true or value == 1
end

---Trimmed string, nil when not a string.
function SocialApp.trim(value)
    if type(value) ~= "string" then return nil end
    return (value:gsub("^%s+", ""):gsub("%s+$", ""))
end

---Character count (utf8), nil for invalid utf8.
function SocialApp.length(value)
    return utf8.len(value)
end

---"?, ?, ?" for an IN list.
function SocialApp.placeholders(count)
    return ("?, "):rep(count):sub(1, -3)
end
-- built from app.tlua by cfx-lua-ls
