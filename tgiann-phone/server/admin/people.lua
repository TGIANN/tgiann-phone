---People tab of the phone admin panel: database rows asked for one page at a time (AdminPanel.OnQuery / OnFetch),
---the buttons run through tgiann-phone:admin:people. Only the asking admin sees answers.

local LIMIT = 25

---A panel text ("Owned by {0}") in the server language, for row lines the panel shows as they are.
---@param key string
---@param ... any
---@return string
local function uiText(key, ...)
    local text = GetLang()[key] or key
    local args = { ... }
    return (text:gsub("{(%d+)}",
        ---@param i string
        ---@return string
        function(i) return tostring(args[(tonumber(i) or 0) + 1] or "") end))
end

---One pass over the players per request instead of one per looked-up character
---Returns `citizenid` (-> source of every online character).
---@return table<string, number>
local function onlineSources()
    ---@type table<string, number>
    local map = {}
    for _, src in ipairs(GetPlayers()) do
        local id = tonumber(src) --@as number
        local xPlayer = tgiLib.getPlayer(id)
        if xPlayer then map[tostring(xPlayer:getCid())] = id end
    end
    return map
end

---@alias AdminPersonEntry { citizenid: string, name?: string, numbers: string[] }

---@param list table<string, AdminPersonEntry>
---@param citizenid string?
---@param name string?
---@return AdminPersonEntry?
local function person(list, citizenid, name)
    if not citizenid or citizenid == "" then return nil end
    local entry = list[citizenid]
    if not entry then
        entry = { citizenid = citizenid, name = name, numbers = {} }
        list[citizenid] = entry
    elseif not entry.name and name then
        entry.name = name
    end
    return entry
end

---Returns `rows` ({ key, record } for the panel list).
---@param query string
---@return table[]
local function search(query)
    ---@type table<string, AdminPersonEntry>
    local found = {}
    local like = "%" .. query .. "%"
    local digits = query:gsub("%D", "")
    local handle = query:match("^@(.+)$")

    for _, row in ipairs(SearchCharacters(query) or {}) do person(found, row.id, row.name) end

    for _, row in ipairs(MySQL.query.await(
        "SELECT number, owner_citizenid, owner_name, holder_citizenid, holder_name FROM tgiann_phone_numbers WHERE (? <> '' AND number LIKE ?) OR owner_name LIKE ? OR holder_name LIKE ? OR owner_citizenid = ? OR holder_citizenid = ? LIMIT ?",
        { digits, "%" .. digits .. "%", like, like, query, query, LIMIT }
    ) or {}) do
        local owner = person(found, row.owner_citizenid, row.owner_name)
        if owner then owner.numbers[#owner.numbers + 1] = row.number end
        if row.holder_citizenid ~= row.owner_citizenid then person(found, row.holder_citizenid, row.holder_name) end
    end

    -- Account e-mail, mail address or app handle: the characters that used that phone account
    local accountIds = {}
    for _, row in ipairs(MySQL.query.await("SELECT id FROM tgiann_phone_accounts WHERE email LIKE ? OR (? <> '' AND (phone_number LIKE ? OR sim_number LIKE ?)) LIMIT ?", { like, digits, "%" .. digits .. "%", "%" .. digits .. "%", LIMIT }) or {}) do
        accountIds[#accountIds + 1] = row.id
    end
    for _, row in ipairs(MySQL.query.await("SELECT account_id FROM tgiann_phone_mail_logins WHERE address LIKE ? LIMIT ?", { like, LIMIT }) or {}) do
        accountIds[#accountIds + 1] = row.account_id
    end
    for _, row in ipairs(MySQL.query.await(
        "SELECT l.account_id FROM tgiann_phone_social_logins l JOIN tgiann_phone_social_profiles p ON p.id = l.profile_id WHERE p.handle LIKE ? OR p.display_name LIKE ? LIMIT ?",
        { handle and ("%" .. handle .. "%") or like, like, LIMIT }
    ) or {}) do
        accountIds[#accountIds + 1] = row.account_id
    end
    if #accountIds > 0 then
        for _, row in ipairs(MySQL.query.await("SELECT DISTINCT citizenid FROM tgiann_phone_citizen_devices WHERE account_id IN (?) LIMIT ?", { accountIds, LIMIT }) or {}) do
            person(found, row.citizenid)
        end
    end

    ---@type string[]
    local missing = {}
    for citizenid, entry in pairs(found) do
        if not entry.name then missing[#missing + 1] = citizenid end
    end
    local names = #missing > 0 and GetCharacterNames(missing) or {}
    local online = onlineSources()
    local list = {}
    for citizenid, entry in pairs(found) do
        list[#list + 1] = {
            key = citizenid,
            record = { citizenid = citizenid, name = entry.name or names[citizenid] or citizenid, online = online[citizenid] ~= nil, numbersText = table.concat(entry.numbers, ", ") },
        }
    end
    table.sort(list,
        ---@param a { record: { online: boolean, name: any } }
        ---@param b { record: { online: boolean, name: any } }
        ---@return boolean
        function(a, b)
            if a.record.online ~= b.record.online then return a.record.online end
            return tostring(a.record.name) < tostring(b.record.name)
        end)
    while #list > LIMIT do table.remove(list) end
    return list
end

---App accounts of several phone accounts in one query, as the lines the panel shows ("kiwitter @sam, Banned")
---Returns `account` (id -> its app accounts).
---@param accountIds number[]
---@return table<number, string[]>
local function appsOf(accountIds)
    ---@type table<number, string[]>
    local byAccount = {}
    for _, row in ipairs(MySQL.query.await(
        "SELECT l.account_id, p.app, p.handle, l.active, (SELECT 1 FROM tgiann_phone_social_bans b WHERE b.app = p.app AND b.profile_id = p.id LIMIT 1) AS banned FROM tgiann_phone_social_logins l JOIN tgiann_phone_social_profiles p ON p.id = l.profile_id WHERE l.account_id IN (?) ORDER BY p.app",
        { accountIds }
    ) or {}) do
        local list = byAccount[row.account_id] or {}
        byAccount[row.account_id] = list
        local line = ("%s @%s"):format(row.app, row.handle)
        if row.banned ~= nil then
            line = line .. " (" .. uiText("UI_ADMIN_PEOPLE_BANNED") .. ")"
        elseif not (row.active == 1 or row.active == true) then
            line = line .. " (" .. uiText("UI_ADMIN_PEOPLE_SIGNED_OUT_APP") .. ")"
        end
        list[#list + 1] = line
    end
    return byAccount
end

---Returns `record`.
---@param citizenid string
---@return table|nil
local function detail(citizenid)
    local names = GetCharacterNames({ citizenid }) or {}
    local numbers, numberList = {}, {}
    for _, row in ipairs(MySQL.query.await(
        "SELECT number, owner_citizenid, owner_name, holder_citizenid, holder_name, generation, last_used_at FROM tgiann_phone_numbers WHERE owner_citizenid = ? OR holder_citizenid = ? ORDER BY created_at",
        { citizenid, citizenid }
    ) or {}) do
        local owner, holder = row.owner_citizenid == citizenid, row.holder_citizenid == citizenid
        numbers[#numbers + 1] = {
            number = row.number,
            owner = owner,
            ownerName = row.owner_name,
            holderName = row.holder_name,
            generation = row.generation,
            lastUsedAt = row.last_used_at,
            roleText = ("%s, %s"):format(owner and uiText("UI_ADMIN_PEOPLE_OWNER") or uiText("UI_ADMIN_PEOPLE_OWNED_BY", row.owner_name or "-"),
                holder and uiText("UI_ADMIN_PEOPLE_IN_USE") or (row.holder_citizenid or "") ~= "" and uiText("UI_ADMIN_PEOPLE_USED_BY", row.holder_name or row.holder_citizenid) or uiText("UI_ADMIN_PEOPLE_NOT_IN_USE")),
        }
        numberList[#numberList + 1] = row.number
    end
    local rows = MySQL.query.await(
        "SELECT DISTINCT a.id, a.email, a.phone_number, a.sim_number, a.created_at FROM tgiann_phone_accounts a JOIN tgiann_phone_citizen_devices d ON d.account_id = a.id WHERE d.citizenid = ? ORDER BY a.id",
        { citizenid }
    ) or {}
    if #numbers == 0 and #rows == 0 and not names[citizenid] then return nil end
    local ids = {}
    for i = 1, #rows do ids[i] = rows[i].id end
    ---@type table<number, string[]>, table<number, string[]>
    local mailsOf, apps = {}, {}
    if #ids > 0 then
        for _, mail in ipairs(MySQL.query.await("SELECT account_id, address FROM tgiann_phone_mail_logins WHERE account_id IN (?)", { ids }) or {}) do
            local list = mailsOf[mail.account_id] or {}
            mailsOf[mail.account_id] = list
            list[#list + 1] = mail.address
        end
        apps = appsOf(ids)
    end
    local accounts = {}
    for _, row in ipairs(rows) do
        accounts[#accounts + 1] = {
            id = row.id,
            email = row.email,
            number = row.phone_number or row.sim_number,
            -- SIM cards off: the number is the account's and the panel can change it
            numberChangeable = not config.simCard.active and row.phone_number ~= nil,
            createdAt = row.created_at,
            mails = table.concat(mailsOf[row.id] or {}, ", "),
            apps = table.concat(apps[row.id] or {}, ", "),
        }
    end
    return {
        citizenid = citizenid,
        name = names[citizenid] or citizenid,
        online = onlineSources()[citizenid] ~= nil,
        numbersText = table.concat(numberList, ", "),
        numbers = numbers,
        accounts = accounts,
    }
end

AdminPanel.OnQuery("people",
    ---@param _ number
    ---@param query AdminPanelQuery
    function(_, query)
        local text = TrimText(query.search) or ""
        if #text < 2 then return { rows = {} } end
        return { rows = search(text) }
    end)

AdminPanel.OnFetch("people",
    ---@param _ number
    ---@param key string
    function(_, key)
        return detail(key)
    end)

-- every change is a button: nothing is typed into a person
AdminPanel.Rule("people", function()
    return false, "ADMIN_ERR_INVALID", "people are changed with the buttons only"
end)

---@param data table
---@return number?
local function accountIdOf(data)
    local id = math.floor(tonumber(data.accountId) or 0)
    return id > 0 and id or nil
end

---@param data table
---@return string?
local function numberOf(data)
    local number = type(data.number) == "string" and data.number:gsub("%D", "") or ""
    return NumberUtility.isNumber(number) and number or nil
end

---After a button changed a person: open panels get the fresh record.
---@param citizenid any
local function refresh(citizenid)
    if type(citizenid) ~= "string" or not AdminPanel.Get("people", citizenid) then return end
    local record = detail(citizenid)
    if record then AdminPanel.Commit({ file = "people", action = "create", key = citizenid, value = record }) end
end

---@type table<string, fun(data: table):PhoneAdminPeopleResult>
local ACTIONS = {
    ---@param data table
    revealPassword = function(data)
        local id = accountIdOf(data)
        local password = id and MySQL.scalar.await("SELECT password FROM tgiann_phone_accounts WHERE id = ?", { id })
        if not password then return { ok = false, errKey = "UI_ADMIN_PEOPLE_NO_PASSWORD" } end
        -- only the asking admin sees it: the answer of the button, shown in that admin's panel only
        return { ok = true, password = password }
    end,
    ---@param data table
    setPassword = function(data)
        local id = accountIdOf(data)
        local password = type(data.password) == "string" and data.password or ""
        if not id or #password < 4 or #password > 64 then return { ok = false, errKey = "UI_ADMIN_PEOPLE_ERR_PASSWORD" } end
        MySQL.update.await("UPDATE tgiann_phone_accounts SET password = ? WHERE id = ?", { password, id })
        local account = Accounts.getById(id)
        if account then account.password = password end
        return { ok = true, msgKey = "UI_ADMIN_PEOPLE_PASSWORD_SAVED" }
    end,
    -- Every phone signed in to the account shows "signed in on another phone" and asks for the password again
    ---@param data table
    signOut = function(data)
        local id = accountIdOf(data)
        local account = id and Accounts.getById(id)
        if not account then return { ok = false, errKey = "UI_ADMIN_PEOPLE_ERR_ACCOUNT" } end
        account:bumpDevice()
        return { ok = true, msgKey = "UI_ADMIN_PEOPLE_SIGNED_OUT" }
    end,
    ---@param data table
    changeNumber = function(data)
        local id = accountIdOf(data)
        local account = id and Accounts.getById(id)
        if not account then return { ok = false, errKey = "UI_ADMIN_PEOPLE_ERR_ACCOUNT" } end
        local wanted = type(data.newNumber) == "string" and (data.newNumber:gsub("[%s%-%(%)]", "")) or ""
        -- the log line shows the number the account really had, not the one the panel sent
        data.number = account.phoneNumber
        local new, errKey = NumberUtility.changeAccountNumber(account, wanted)
        if not new then return { ok = false, errKey = errKey } end
        data.newNumber = new
        refresh(data.citizenid)
        return { ok = true, msgKey = "UI_ADMIN_PEOPLE_NUMBER_CHANGED" }
    end,
    ---@param data table
    cancelSim = function(data)
        local number = numberOf(data)
        if not number then return { ok = false, errKey = "ADMIN_ERR_INVALID" } end
        NumberUtility.bumpGeneration(number)
        refresh(data.citizenid)
        return { ok = true, msgKey = "UI_ADMIN_PEOPLE_SIM_CANCELLED" }
    end,
    ---@param data table
    giveSim = function(data)
        local number = numberOf(data)
        local citizenid = type(data.citizenid) == "string" and data.citizenid or nil
        local src = citizenid and onlineSources()[citizenid]
        if not number or not src then return { ok = false, errKey = "UI_ADMIN_PEOPLE_ERR_OFFLINE" } end
        local info = NumberUtility.getInfo(number)
        if not info then return { ok = false, errKey = "ADMIN_ERR_INVALID" } end
        local xPlayer = tgiLib.getPlayer(src)
        if not xPlayer or not xPlayer:addItem(config.simCard.itemName, 1, nil, { number = number, gen = info.generation or 1 }) then
            return { ok = false, errKey = "UI_ADMIN_PEOPLE_ERR_GIVE" }
        end
        return { ok = true, msgKey = "UI_ADMIN_PEOPLE_SIM_GIVEN" }
    end,
}

lib.callback.register("tgiann-phone:admin:people",
    ---@param name any
    ---@param data any
    ---@return PhoneAdminPeopleResult
    function(source, name, data)
        if not AdminPanel.IsAdmin(source) then return { ok = false, errKey = "ADMIN_ERR_NO_PERM" } end
        local action = ACTIONS[name]
        if not action or type(data) ~= "table" then return { ok = false, errKey = "ADMIN_ERR_INVALID" } end
        local result = action(data)
        if result.ok and name ~= "revealPassword" then
            print(("^3[tgiann-phone] admin %s (%s) people:%s %s^7"):format(GetPlayerName(source) or source, source, name, json.encode({ accountId = data.accountId, number = data.number, newNumber = data.newNumber, citizenid = data.citizenid })))
        end
        return result
    end)
