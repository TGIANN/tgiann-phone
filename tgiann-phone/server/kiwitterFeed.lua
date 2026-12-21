---Kiwitter showcase feed: public posts mirrored to a Discord channel through a webhook, kept in sync on edit and delete.
---One request at a time, Discord rate limits respected.

local APP = "kiwitter"
local DEFAULT_COLOR = 0x1D9BF0
local DEFAULT_NAME = "Kiwitter"
local MAX_RETRIES = 3
local RETRY_BASE = 2000
local RATE_MARGIN = 250
local QUEUE_MAX = 500
local DESCRIPTION_MAX = 4000
local EXCERPT_MAX = 200
local AUTHOR_MAX = 256
local FIELD_NAME_MAX = 256
local GALLERY_MAX = 4
local GALLERY_URL = "https://example.com/kiwitter/posts/%d"
local VIDEO_EXTENSIONS = { webm = true, mp4 = true, mov = true, m4v = true }
local ZWSP = "\u{200B}"
local KEYCAPS = { "1\u{FE0F}\u{20E3}", "2\u{FE0F}\u{20E3}", "3\u{FE0F}\u{20E3}", "4\u{FE0F}\u{20E3}", "5\u{FE0F}\u{20E3}", "6\u{FE0F}\u{20E3}", "7\u{FE0F}\u{20E3}", "8\u{FE0F}\u{20E3}", "9\u{FE0F}\u{20E3}", "\u{1F51F}" }
local TEXT = {
    verified = " \u{2714}",
    video = "\u{1F3AC} ",
    poll = "\u{1F4CA} " .. t("KIWITTER_FEED_POLL"),
    pollEnds = t("KIWITTER_FEED_POLL_ENDS"),
    pollClosed = t("KIWITTER_FEED_POLL_CLOSED"),
    quoting = "\u{21AA} " .. t("KIWITTER_FEED_QUOTING"),
    quoteGone = "\u{21AA} " .. t("KIWITTER_FEED_QUOTE_GONE"),
    quoteGoneText = "*" .. t("KIWITTER_FEED_QUOTE_GONE_TEXT") .. "*",
    photo = "\u{1F5BC} " .. t("KIWITTER_FEED_PHOTO"),
    replying = "\u{21A9} " .. t("KIWITTER_FEED_REPLYING"),
    edited = " \u{00B7} " .. t("KIWITTER_FEED_EDITED"),
}

---@type KiwitterFeedJob[]
local queue = {}
local pumping = false
local fullWarned = false

---@return KiwitterDiscordFeedConfig
local function settings()
    return GetKiwitterSettings().discordFeed
end

---"#1D9BF0" -> 0x1D9BF0
---@param value any
---@return number?
local function hexColor(value)
    local hex = type(value) == "string" and value:match("^#(%x%x%x%x%x%x)$")
    return hex and tonumber(hex, 16) or nil
end

---@return string?
local function webhookUrl()
    local url = config.webhooks and config.webhooks.kiwitterFeed
    if type(url) ~= "string" or not url:match("^https://") then return nil end
    return url
end

---POST url (with wait=true) or the url of one sent message; the webhook's own query (thread_id) is kept.
---@param messageId? string
---@return string?
local function endpoint(messageId)
    local url = webhookUrl()
    if not url then return nil end
    ---@type string
    local path = url:match("^[^?#]+")
    local base = path:gsub("/+$", "")
    local query = url:match("%?([^#]*)") or ""
    if messageId then return base .. "/messages/" .. messageId .. (query ~= "" and "?" .. query or "") end
    return base .. "?wait=true" .. (query ~= "" and "&" .. query or "")
end

---@param value any
---@return string?
local function httpsOf(value)
    if type(value) ~= "string" or not value:match("^https://") then return nil end
    return value
end

---Cuts to `max` characters with an ellipsis, never leaving a lone escape backslash at the end.
---@param text string
---@param max number
---@return string
local function clip(text, max)
    local length = utf8.len(text)
    if not length then return text:sub(1, max) end
    if length <= max then return text end
    local cut = text:sub(1, utf8.offset(text, max) - 1)
    if #cut:match("\\*$") % 2 == 1 then cut = cut:sub(1, -2) end
    return cut .. "\u{2026}"
end

---@param text string
---@return string
local function escapePlain(text)
    text = text:gsub("[\\%*_~`|<>%[%]]", "\\%0")
    text = text:gsub("@(everyone)%f[^%w_]", "@" .. ZWSP .. "%1")
    text = text:gsub("@(here)%f[^%w_]", "@" .. ZWSP .. "%1")
    return text
end

---Headings, subtext, lists and numbered lists at line starts stay plain text.
---@param text string
---@return string
local function escapeLineStarts(text)
    text = ("\n" .. text):gsub("\n([ \t]*)([#%-]+[ \t])", "\n%1\\%2")
    text = text:gsub("\n([ \t]*%d+)%.([ \t])", "\n%1\\.%2")
    return text:sub(2)
end

---Discord markdown escaped; links, @handles and #hashtags stay readable.
---@param text string
---@return string
local function escapeMarkdown(text)
    ---@type string[]
    local parts, last = {}, 1
    while true do
        local start, finish = text:find("https?://[^%s<>]+", last)
        if not start then break end
        parts[#parts + 1] = escapePlain(text:sub(last, start - 1))
        parts[#parts + 1] = text:sub(start, finish)
        last = finish + 1
    end
    parts[#parts + 1] = escapePlain(text:sub(last))
    return escapeLineStarts(table.concat(parts))
end

---@param url string
---@return boolean
local function isVideo(url)
    ---@type string
    local path = url:match("^[^?#]*")
    ---@type string?
    local extension = path:match("%.(%w+)$")
    return extension ~= nil and VIDEO_EXTENSIONS[extension:lower()] == true
end

---@param author SocialProfileSummary
---@return string
local function nameOf(author)
    local name = ("%s (@%s)"):format(author.displayName or "", author.handle or "")
    if author.verified then name = name .. TEXT.verified end
    return name
end

---@param author SocialProfileSummary
---@return table
local function authorOf(author)
    local icon = type(author.avatarUrl) == "string" and IsImageUrlAllowed(author.avatarUrl) or nil
    return { name = clip(nameOf(author), AUTHOR_MAX), icon_url = httpsOf(icon) }
end

---`ms`: epoch ms.
---@param ms number?
---@return string?
local function isoOf(ms)
    local seconds = tonumber(ms)
    if not seconds then return nil end
    return os.date("!%Y-%m-%dT%H:%M:%S.000Z", math.floor(seconds / 1000)) --@as string
end

---@param poll SocialPoll
---@return table
local function pollField(poll)
    local lines = {}
    for i, option in ipairs(poll.options or {}) do
        lines[i] = (KEYCAPS[i] or "\u{2022}") .. " " .. escapeMarkdown(tostring(option.text or ""))
    end
    local endsAt = tonumber(poll.endsAt) or 0
    local ended = poll.ended or endsAt <= SocialApp.now()
    lines[#lines + 1] = ""
    lines[#lines + 1] = ended and ("*" .. TEXT.pollClosed .. "*") or TEXT.pollEnds:format(math.floor(endsAt / 1000))
    return { name = TEXT.poll, value = table.concat(lines, "\n") }
end

---@param quote SocialPost?
---@return table
local function quoteField(quote)
    if not quote or not quote.author then return { name = TEXT.quoteGone, value = TEXT.quoteGoneText } end
    local text = ""
    if type(quote.body) == "string" and quote.body ~= "" then
        text = clip(escapeMarkdown(quote.body), EXCERPT_MAX)
    elseif quote.media and #quote.media > 0 then
        text = TEXT.photo
    elseif quote.poll then
        text = TEXT.poll
    end
    return {
        name = clip(TEXT.quoting:format(nameOf(quote.author)), FIELD_NAME_MAX),
        value = "> " .. (text:gsub("\n", "\n> ")),
    }
end

---Webhook body for a post. `withIdentity` adds the webhook name and picture (not allowed on edits).
---@param post SocialPost
---@param withIdentity boolean
---@return table
local function messageOf(post, withIdentity)
    local feed = settings()
    local link = GALLERY_URL:format(post.id)

    ---@type string[], string[]
    local images, videos = {}, {}
    for _, media in ipairs(post.media or {}) do
        local url = httpsOf(media)
        if url and isVideo(url) then
            videos[#videos + 1] = TEXT.video .. url
        elseif url and #images < GALLERY_MAX then
            images[#images + 1] = url
        end
    end

    local extra = table.concat(videos, "\n")
    local room = DESCRIPTION_MAX - (extra ~= "" and (utf8.len(extra) or #extra) + 2 or 0)
    local body = type(post.body) == "string" and post.body ~= "" and clip(escapeMarkdown(post.body), room) or ""
    local description = body
    if extra ~= "" then description = body ~= "" and body .. "\n\n" .. extra or extra end

    local fields = {}
    if post.kind == "reply" and post.replyTo and post.replyTo.handle ~= "" then
        fields[#fields + 1] = { name = TEXT.replying, value = "@" .. escapePlain(post.replyTo.handle), inline = true }
    end
    if post.kind == "quote" then fields[#fields + 1] = quoteField(post.quote) end
    if post.poll then fields[#fields + 1] = pollField(post.poll) end

    local footerText = type(feed.footerText) == "string" and feed.footerText or DEFAULT_NAME
    if (tonumber(post.editCount) or 0) > 0 then footerText = footerText .. TEXT.edited end
    local footerIcon = httpsOf(feed.iconUrl)
    local footer = nil
    if footerText ~= "" then footer = { text = footerText, icon_url = footerIcon } end

    local color = hexColor(feed.color) or DEFAULT_COLOR
    if post.author.premium and feed.premiumColorActive then color = hexColor(feed.premiumColor) or color end

    local embeds = {
        {
            url = link,
            color = color,
            author = authorOf(post.author),
            description = description ~= "" and description or nil,
            fields = #fields > 0 and fields or nil,
            image = images[1] and { url = images[1] } or nil,
            footer = footer,
            timestamp = isoOf(post.createdAt),
        },
    }
    for i = 2, #images do
        embeds[i] = { url = link, image = { url = images[i] } }
    end

    local message = { embeds = embeds, allowed_mentions = { parse = {} }, username = nil --[[@as string?]], avatar_url = nil --[[@as string?]] }
    if withIdentity then
        local username = type(feed.username) == "string" and feed.username ~= "" and feed.username or DEFAULT_NAME
        message.username = clip(username, 80)
        message.avatar_url = httpsOf(feed.avatarUrl)
    end
    return message
end

---@param post SocialPost
---@return boolean
local function wanted(post)
    local feed = settings()
    if post.kind == "post" then return true end
    if post.kind == "quote" then return feed.includeQuotes ~= false end
    if post.kind == "reply" then return feed.includeReplies == true end
    return false
end

---@param postId number
---@return string?
local function messageIdOf(postId)
    return MySQL.scalar.await("SELECT message_id FROM tgiann_phone_kiwitter_feed WHERE post_id = ?", { postId })
end

---@param postId number
local function forget(postId)
    MySQL.update.await("DELETE FROM tgiann_phone_kiwitter_feed WHERE post_id = ?", { postId })
end

---`name`: lowercase header name.
---@param headers table<any, any>
---@param name string
---@return number?
local function headerOf(headers, name)
    for key, value in pairs(headers) do
        if type(key) == "string" and key:lower() == name then return tonumber(value) end
    end
    return nil
end

---@param method string
---@param url string
---@param payload? table
---@return KiwitterFeedResponse
local function request(method, url, payload)
    local p = promise.new()
    PerformHttpRequest(url, function(status, body, headers, errorData)
        p:resolve({ status = tonumber(status) or 0, body = body, headers = type(headers) == "table" and headers or {}, error = errorData })
    end, method, payload and (json.encode(payload):gsub('"parse":{}', '"parse":[]')) or "", { ["Content-Type"] = "application/json" })
    return Citizen.Await(p)
end

---Milliseconds to wait after a 429.
---@param response KiwitterFeedResponse
---@return number
local function retryAfterOf(response)
    local text = tostring(response.body or "") .. tostring(response.error or "")
    local seconds = tonumber(text:match('"retry_after"%s*:%s*([%d%.]+)')) or headerOf(response.headers, "retry-after") or 1
    return math.ceil(seconds * 1000) + RATE_MARGIN
end

---Milliseconds to wait before the next request when the bucket is empty.
---@param response KiwitterFeedResponse
---@return number
local function bucketWaitOf(response)
    if headerOf(response.headers, "x-ratelimit-remaining") ~= 0 then return 0 end
    local reset = headerOf(response.headers, "x-ratelimit-reset-after")
    return reset and math.ceil(reset * 1000) + RATE_MARGIN or 0
end

---@param job KiwitterFeedJob
---@param status number
local function warn(job, status)
    print(("^3[tgiann-phone] Kiwitter feed: Discord refused the %s of post #%d (HTTP %d), check config.webhooks.kiwitterFeed^7"):format(job.kind, job.postId, status))
end

---Sends one job and returns how long the queue waits before the next request.
---@param job KiwitterFeedJob
---@return number
local function run(job)
    local method, url, payload
    if job.kind == "create" then
        method, url, payload = "POST", endpoint(nil), messageOf(job.post, true)
    else
        local messageId = messageIdOf(job.postId)
        if not messageId then return 0 end
        url = endpoint(messageId)
        if job.kind == "edit" then
            method, payload = "PATCH", messageOf(job.post, false)
        else
            method = "DELETE"
        end
    end
    if not url then return 0 end

    local response = request(method, url, payload)
    local status = response.status
    if status == 429 then
        table.insert(queue, 1, job)
        return retryAfterOf(response)
    end
    if status >= 200 and status < 300 then
        if job.kind == "create" then
            local message = type(response.body) == "string" and json.decode(response.body) or nil
            local messageId = type(message) == "table" and message.id and tostring(message.id) or nil
            if messageId then
                MySQL.insert.await(
                    "INSERT INTO tgiann_phone_kiwitter_feed (post_id, message_id, created_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE message_id = VALUES(message_id)",
                    { job.postId, messageId, SocialApp.now() }
                )
            end
        elseif job.kind == "delete" then
            forget(job.postId)
        end
        return bucketWaitOf(response)
    end
    if status == 0 or status >= 500 then
        job.tries = job.tries + 1
        if job.tries <= MAX_RETRIES then
            table.insert(queue, 1, job)
            return RETRY_BASE * (1 << (job.tries - 1))
        end
        warn(job, status)
        return 0
    end
    if status == 404 and job.kind ~= "create" then
        forget(job.postId)
        return bucketWaitOf(response)
    end
    warn(job, status)
    return bucketWaitOf(response)
end

local function pump()
    while #queue > 0 do
        local job = table.remove(queue, 1)
        local wait = run(job)
        if wait > 0 then Wait(wait) end
    end
    pumping = false
end

---@param job KiwitterFeedJob
local function push(job)
    if #queue >= QUEUE_MAX then
        if not fullWarned then
            fullWarned = true
            print("^3[tgiann-phone] Kiwitter feed: the Discord queue is full, new posts are skipped until it drains^7")
        end
        return
    end
    fullWarned = false
    queue[#queue + 1] = job
    if pumping then return end
    pumping = true
    CreateThread(pump)
end

---Removes the waiting jobs that match.
---@param match fun(job: KiwitterFeedJob):boolean
local function dropJobs(match)
    for i = #queue, 1, -1 do
        if match(queue[i]) then table.remove(queue, i) end
    end
end

---@param postId number
---@param kind KiwitterFeedJobKind
---@return KiwitterFeedJob?
local function waiting(postId, kind)
    for _, job in ipairs(queue) do
        if job.postId == postId and job.kind == kind then return job end
    end
    return nil
end

AddEventHandler("tgiann-phone:hook:socialPostCreated", function(app, post)
    if app ~= APP or type(post) ~= "table" or not post.author or not webhookUrl() or not wanted(post) then return end
    if SocialBans.isBanned(APP, post.author.id) then return end
    push({ kind = "create", postId = post.id, authorId = post.author.id, post = post, tries = 0 })
end)

AddEventHandler("tgiann-phone:hook:socialPostUpdated", function(app, post)
    if app ~= APP or type(post) ~= "table" or not post.author or not webhookUrl() or not wanted(post) then return end
    local pending = waiting(post.id, "create") or waiting(post.id, "edit")
    if pending then
        pending.post = post
        return
    end
    push({ kind = "edit", postId = post.id, authorId = post.author.id, post = post, tries = 0 })
end)

---A delete toggle of the Discord feed settings (admin panel, Kiwitter), on unless set to false.
---@param name "deleteOnPostDelete"|"deleteOnAccountDelete"|"deleteOnBan"
---@return boolean
local function deletes(name)
    return settings()[name] ~= false
end

---@param postId number
local function pushDelete(postId)
    if waiting(postId, "delete") then return end
    push({ kind = "delete", postId = postId, tries = 0 })
end

AddEventHandler("tgiann-phone:hook:socialPostDeleted", function(app, postId)
    if app ~= APP or type(postId) ~= "number" or not webhookUrl() then return end
    dropJobs(function(job) return job.postId == postId and job.kind ~= "delete" end)
    if deletes("deleteOnPostDelete") then pushDelete(postId) end
end)

---Takes a profile off the channel: its waiting sends are dropped, its sent cards deleted when `toggle` is on.
---@param profileId number
---@param toggle "deleteOnAccountDelete"|"deleteOnBan"
local function removeAuthor(profileId, toggle)
    dropJobs(function(job) return job.authorId == profileId end)
    if not deletes(toggle) then return end
    CreateThread(function()
        local rows = MySQL.query.await(
            "SELECT f.post_id FROM tgiann_phone_kiwitter_feed f JOIN tgiann_phone_social_posts p ON p.id = f.post_id AND p.app = ? WHERE p.profile_id = ?",
            { APP, profileId }
        ) or {}
        for _, row in ipairs(rows) do pushDelete(row.post_id) end
    end)
end

AddEventHandler("tgiann-phone:hook:socialProfileRemoved", function(app, profileId)
    if app ~= APP or type(profileId) ~= "number" or not webhookUrl() then return end
    removeAuthor(profileId, "deleteOnAccountDelete")
end)

AddEventHandler("tgiann-phone:hook:socialProfileBanned", function(app, profileId)
    if app ~= APP or type(profileId) ~= "number" or not webhookUrl() then return end
    removeAuthor(profileId, "deleteOnBan")
end)
