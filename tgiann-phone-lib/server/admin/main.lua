---Admin helpers of the phone resources. The panel itself is the tgiann-lib admin lib (shared/admin/*.lua, /phoneadmin);
---this file keeps the admin check, the business pickers' helpers and the "waiting work" notice.

PhoneLibAdmin = {

    ---Waiting work of the panel (the social apps' open reports, tgiann-phone logo requests): name -> { label(), count() }
    pendingExtra = {} --[[@as table<string, { label: fun():string, count: fun():number, resource: string? }>]],
}

---@param src number
---@return boolean
function PhoneLibAdmin.isAdmin(src)
    return Editable.isAdmin(src)
end

-- the panel of the core admin lib asks the same check (the command is open to everyone, restricted = false)
AdminPanel.IsAdmin = PhoneLibAdmin.isAdmin

---Texts of a module for every language: the keys of `langs` (a resource's config.langs) that start with one of the prefixes.
---Returns `code` (-> key -> text).
---@param langs table<string, table<string, string>>
---@param prefixes string[]
---@return table<string, table<string, string>>
function PhoneLibAdmin.texts(langs, prefixes)
    ---@type table<string, table<string, string>>
    local out = {}
    for code, texts in pairs(langs) do
        ---@type table<string, string>
        local picked = {}
        for key, value in pairs(texts) do
            for _, prefix in ipairs(prefixes) do
                if key:sub(1, #prefix) == prefix then
                    picked[key] = value
                    break
                end
            end
        end
        out[code] = picked
    end
    return out
end

---Ownable business rules of the admin lists: an exact key name, "prefix*" for a group, or "@resource" for every
---business of one script.
---@param rule string
---@param keyName string
---@param ownerResource? string
---@return boolean
function PhoneLibAdmin.ownableRuleMatches(rule, keyName, ownerResource)
    if rule == keyName then return true end
    if rule:sub(1, 1) == "@" then return ownerResource ~= nil and rule:sub(2) == ownerResource end
    if rule:sub(-1) == "*" then return keyName:sub(1, #rule - 1) == rule:sub(1, -2) end
    return false
end

---Every tgiann-lib ownable business for the admin pickers, named in the server language.
---@return { keyName: string, label: string, resource: string? }[]
function PhoneLibAdmin.ownableBusinesses()
    local list = {}
    if not IsResourceStarted("tgiann-lib") then return list end
    ---@type table<string, any>
    local panels = exports["tgiann-lib"]:GetAllControlPanels() or {}
    for keyName, panel in pairs(panels) do
        ---@type any
        local name = panel.tgiannShopData and panel.tgiannShopData.name
        if type(name) == "table" then name = name[config.lang] or name.en or select(2, next(name)) end
        list[#list + 1] = { keyName = keyName, label = type(name) == "string" and name or keyName, resource = panel.ownerResource }
    end
    table.sort(list,
        ---@param a { keyName: string }
        ---@param b { keyName: string }
        ---@return boolean
        function(a, b) return a.keyName < b.keyName end)
    return list
end

---Phone admin check (/phoneadmin, moderation tools inside the apps).
exports("IsAdmin",
    ---@param src number
    ---@return boolean
    function(src)
        return PhoneLibAdmin.isAdmin(src)
    end)

---Waiting work of another phone resource in the login notice (tgiann-phone logo requests); gone when it stops.
---`label`: shown name, already in the server language.
exports("RegisterAdminPending",
    ---@param name string
    ---@param label string
    ---@param count fun():number
    function(name, label, count)
        PhoneLibAdmin.pendingExtra[name] = { label =
            ---@return string
            function() return label end, count = count, resource = GetInvokingResource() }
    end)

AddEventHandler("onResourceStop", function(resource)
    for name, extra in pairs(PhoneLibAdmin.pendingExtra) do
        if extra.resource == resource then PhoneLibAdmin.pendingExtra[name] = nil end
    end
end)

---Pending work: told to an admin once, a few seconds after their character loads.
---@type table<number, boolean>
local notified = {}

RegisterNetEvent("tgiann-phone-lib:admin:playerLoaded", function()
    local src = source
    if notified[src] or not PhoneLibAdmin.isAdmin(src) then return end
    notified[src] = true
    SetTimeout(config.admin.noticeDelay, function()
        ---@type string[]
        local parts = {}
        for _, extra in pairs(PhoneLibAdmin.pendingExtra) do
            local ok, count = pcall(extra.count)
            if ok and type(count) == "number" and count > 0 then parts[#parts + 1] = ("%s %d"):format(extra.label(), math.floor(count)) end
        end
        if #parts == 0 then return end
        table.sort(parts)
        tgiLib.notif(src, t("ADMIN_PENDING_NOTICE", table.concat(parts, ", "), config.admin.command), "primary", 30000)
    end)
end)

AddEventHandler("playerDropped", function()
    notified[source] = nil
end)
