---Persistent notification storage per phone account, plus live push to the
---account's open sessions.

Notifications = {}

local MAX_STORED = 50

---@param row table
---@return PhoneNotificationData
local function fromRow(row)
    return {
        id = row.id,
        app = row.app,
        title = row.title,
        message = row.message,
        clickData = type(row.click_data) == "string" and json.decode(row.click_data) or nil,
        time = row.time,
    }
end

---The player turned this notification type of the app off (Settings > Notifications). Actions banners always
---come through: something waits for the answer.
---@param account PhoneAccount
---@param data PhoneNotificationData
---@return boolean
function Notifications.isMuted(account, data)
    if type(data.category) ~= "string" or data.actions then return false end
    local options = account.settings.appNotifOptions
    local app = options and options[data.app]
    if not app or type(app.muted) ~= "table" then return false end
    for _, category in ipairs(app.muted) do
        if category == data.category then return true end
    end
    return false
end

---One notification for many online players (new feed posts): not stored, the payload is packed once for every
---receiver. Muted accounts are left out; a player without a ready phone account gets it like AddNotification's
---transient fallback.
---@param sources number[]
---@param data PhoneNotificationData
function Notifications.addLive(sources, data)
    data.live = true
    data.time = data.time or os.time() * 1000
    ---@type number[], table<number, boolean>
    local targets, muted = {}, {}
    for i = 1, #sources do
        local source = sources[i]
        local session = Sessions.get(source)
        local account = session and session.status == "ready" and session.account
        if session and not session:carriesPhone() then
            -- phone dropped or stored: no live banner (and no sound)
        elseif account then
            if muted[account.id] == nil then muted[account.id] = Notifications.isMuted(account, data) end
            if not muted[account.id] then targets[#targets + 1] = source end
        else
            targets[#targets + 1] = source
        end
    end
    if #targets > 0 then lib.triggerClientEvent("tgiann-phone:addNotification", targets, data) end
end

---Stores a notification for an account and pushes it to its open sessions; a muted type is dropped.
---Returns `id`.
---@param account PhoneAccount
---@param data PhoneNotificationData
---@return number?
function Notifications.add(account, data)
    if Notifications.isMuted(account, data) then return nil end
    local id = MySQL.insert.await(
        "INSERT INTO tgiann_phone_notifications (account_id, app, title, message, click_data, time) VALUES (?, ?, ?, ?, ?, ?)",
        {
            account.id,
            tostring(data.app):sub(1, 40),
            tostring(data.title):sub(1, 120),
            data.message and tostring(data.message):sub(1, 255) or nil,
            data.clickData and json.encode(data.clickData) or nil,
            os.time() * 1000,
        }
    )
    data.id = id
    data.time = data.time or os.time() * 1000

    Sessions.forEachOfAccount(account.id, function(session)
        -- stored either way: a dropped phone shows it when it is picked up again, without the sound now
        if session:carriesPhone() then TriggerClientEvent("tgiann-phone:addNotification", session.source, data) end
    end)
    return id
end

---Stores a notification for every account: online ones get it live, offline ones on their next load.
---@param data PhoneNotificationData
function Notifications.addToEveryAccount(data)
    ---@type table<number, PhoneAccount>
    local online = {}
    for _, session in pairs(Sessions.bySource) do
        if session.status == "ready" and session.account then online[session.account.id] = session.account end
    end
    ---@type number[]
    local ids = {}
    for id, account in pairs(online) do
        ids[#ids + 1] = id
        Notifications.add(account, table.clone(data))
    end

    local params = {
        tostring(data.app):sub(1, 40),
        tostring(data.title):sub(1, 120),
        data.message and tostring(data.message):sub(1, 255) or "",
        data.clickData and json.encode(data.clickData) or "",
        os.time() * 1000,
    }
    local query = "INSERT INTO tgiann_phone_notifications (account_id, app, title, message, click_data, time) SELECT id, ?, ?, NULLIF(?, ''), NULLIF(?, ''), ? FROM tgiann_phone_accounts"
    if #ids > 0 then
        query = query .. (" WHERE id NOT IN (%s)"):format(string.rep("?,", #ids):sub(1, -2))
        for _, id in ipairs(ids) do params[#params + 1] = id end
    end
    MySQL.query.await(query, params)
end

---@param accountId number
---@return PhoneNotificationData[]
function Notifications.getForAccount(accountId)
    local rows = MySQL.query.await(
        "SELECT * FROM tgiann_phone_notifications WHERE account_id = ? ORDER BY id DESC LIMIT ?",
        { accountId, MAX_STORED }
    )
    ---@type table<integer, PhoneNotificationData>
    local list = {}
    for i = 1, #rows do
        list[i] = fromRow(rows[i])
    end
    return list
end

---Deletes dismissed notifications (account-guarded).
---@param accountId number
---@param ids number[]
function Notifications.removeByIds(accountId, ids)
    if #ids == 0 then return end
    ---@type table<integer, string>
    local placeholders = {}
    local params = { accountId }
    for i = 1, #ids do
        placeholders[i] = "?"
        params[#params + 1] = ids[i]
    end
    MySQL.update.await(
        ("DELETE FROM tgiann_phone_notifications WHERE account_id = ? AND id IN (%s)"):format(table.concat(placeholders, ", ")),
        params
    )
end
