---Polls attached to posts: the options live in posts.poll (JSON), one vote per profile in poll_votes.

---@class (exact) SocialPolls
---@field decode fun(raw: string?):SocialPollStored?
---@field clean fun(app: string, raw: any):SocialPollStored?, string?
---@field payloadsOf fun(app: string, rows: SocialPostRow[], viewerId: number?):table<number, SocialPoll>
---@field payload fun(app: string, row: SocialPostRow, viewerId: number?):SocialPoll?
---@field vote fun(app: string, profileId: number, postId: number, choice: any):SocialPoll?, string?, boolean?
SocialPolls = {} --@as SocialPolls

local OPTION_MAX = 25
local MIN_MINUTES = 5

---@param raw string?
---@return SocialPollStored?
function SocialPolls.decode(raw)
    if type(raw) ~= "string" or raw == "" then return nil end
    local poll = json.decode(raw)
    if type(poll) ~= "table" or type(poll.options) ~= "table" then return nil end
    return poll
end

---Validated poll ready to store.
---`raw`: { options: string[], durationMinutes: number }.
---Returns `poll`, `error`.
---@param app string
---@param raw any
---@return SocialPollStored?, string?
function SocialPolls.clean(app, raw)
    if type(raw) ~= "table" or type(raw.options) ~= "table" then return nil, "UI_SOCIAL_MSG_POLL_INVALID" end
    local limits = SocialApp.limitsOf(app)
    local maxOptions = limits.pollMaxOptions or 4
    if #raw.options < 2 or #raw.options > maxOptions then return nil, "UI_SOCIAL_MSG_POLL_INVALID" end
    ---@type table<integer, string>
    local options = {}
    for i, value in ipairs(raw.options --[=[@as any[]]=]) do
        local text = SocialApp.trim(value)
        local length = text and SocialApp.length(text)
        if not length or length < 1 or length > OPTION_MAX then return nil, "UI_SOCIAL_MSG_POLL_INVALID" end
        options[i] = text
    end
    local minutes = math.floor(tonumber(raw.durationMinutes) or 0)
    if minutes < MIN_MINUTES or minutes > (limits.pollMaxDays or 7) * 1440 then return nil, "UI_SOCIAL_MSG_POLL_INVALID" end
    return { options = options, endsAt = SocialApp.now() + minutes * 60000 }
end

---Vote tallies and the viewer's choice keyed by post id, one query for every post.
---@param app string
---@param postIds number[]
---@param viewerId number?
---@return table<number, { votes: table<integer, integer>, mine?: integer }>
local function talliesOf(app, postIds, viewerId)
    ---@type table<number, { votes: table<integer, integer>, mine?: integer }>
    local map = {}
    if #postIds == 0 then return map end
    local params = { viewerId or 0, app }
    for _, id in ipairs(postIds) do params[#params + 1] = id end
    local rows = MySQL.query.await(
        ([[
            SELECT post_id, choice, COUNT(*) AS votes, MAX(profile_id = ?) AS mine
            FROM tgiann_phone_social_poll_votes WHERE app = ? AND post_id IN (%s) GROUP BY post_id, choice
        ]]):format(SocialApp.placeholders(#postIds)),
        params
    ) or {}
    for _, row in ipairs(rows) do
        local tally = map[row.post_id] or { votes = {} }
        tally.votes[row.choice] = row.votes
        if SocialApp.bool(row.mine) then tally.mine = row.choice end
        map[row.post_id] = tally
    end
    return map
end

---@param stored SocialPollStored
---@param tally? { votes: table<integer, integer>, mine?: integer }
---@return SocialPoll
local function build(stored, tally)
    local options, total = {}, 0
    for i, text in ipairs(stored.options) do
        local votes = tally and tally.votes[i - 1] or 0
        options[i] = { text = text, votes = votes }
        total = total + votes
    end
    local endsAt = tonumber(stored.endsAt) or 0
    return {
        options = options,
        total = total,
        endsAt = endsAt,
        ended = SocialApp.now() >= endsAt,
        myVote = tally and tally.mine or nil,
    }
end

---Poll payloads keyed by post id for the rows that carry a poll.
---@param app string
---@param rows SocialPostRow[]
---@param viewerId number?
---@return table<number, SocialPoll>
function SocialPolls.payloadsOf(app, rows, viewerId)
    ---@type table<number, SocialPoll>, table<number, SocialPollStored>, number[]
    local map, stored, ids = {}, {}, {}
    for _, row in ipairs(rows) do
        local poll = SocialPolls.decode(row.poll)
        if poll and not stored[row.id] then
            stored[row.id] = poll
            ids[#ids + 1] = row.id
        end
    end
    if #ids == 0 then return map end
    local tallies = talliesOf(app, ids, viewerId)
    for id, poll in pairs(stored) do map[id] = build(poll, tallies[id]) end
    return map
end

---@param app string
---@param row SocialPostRow
---@param viewerId number?
---@return SocialPoll?
function SocialPolls.payload(app, row, viewerId)
    return SocialPolls.payloadsOf(app, { row }, viewerId)[row.id]
end

---One vote per profile, no change afterwards.
---`choice`: zero-based option index.
---Returns `poll` (with myVote), `error`, `counted` (false when the profile had already voted).
---@param app string
---@param profileId number
---@param postId number
---@param choice any
---@return SocialPoll?, string?, boolean?
function SocialPolls.vote(app, profileId, postId, choice)
    local row = SocialPosts.getRow(app, postId)
    local stored = row and SocialPolls.decode(row.poll)
    if not row or not stored then return nil, "UI_SOCIAL_MSG_NOT_FOUND" end
    local index = tonumber(choice)
    if not index or index % 1 ~= 0 or index < 0 or index >= #stored.options then return nil, "UI_SOCIAL_MSG_FAILED" end
    if SocialApp.now() >= (tonumber(stored.endsAt) or 0) then return nil, "UI_SOCIAL_MSG_POLL_ENDED" end
    local affected = MySQL.update.await(
        "INSERT IGNORE INTO tgiann_phone_social_poll_votes (app, post_id, profile_id, choice, created_at) VALUES (?, ?, ?, ?, ?)",
        { app, row.id, profileId, index, SocialApp.now() }
    )
    return SocialPolls.payload(app, row, profileId), nil, affected ~= nil and affected > 0
end
