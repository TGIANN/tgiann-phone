---Admin helpers of the phone resources. The panel itself is the tgiann-core admin lib (shared/admin/*.lua, /phoneadmin);
---this file keeps the admin check, the business pickers' helpers and the "waiting work" notice.

PhoneLibAdmin = {}

---Waiting work of the panel (the social apps' open reports, tgiann-phone logo requests): name -> { label(), count() }
---@type table<string, { label: fun(): string, count: fun(): number, resource: string|nil }>
PhoneLibAdmin.pendingExtra = {}

---@param src number
---@return boolean
function PhoneLibAdmin.isAdmin(src)
    return Editable.isAdmin(src)
end

-- the panel of the core admin lib asks the same check (the command is open to everyone, restricted = false)
AdminPanel.IsAdmin = PhoneLibAdmin.isAdmin

---Texts of a module for every language: the keys of `langs` (a resource's config.langs) that start with one of the prefixes.
---@param langs table<string, table<string, string>>
---@param prefixes string[]
---@return table<string, table<string, string>> code -> key -> text
function PhoneLibAdmin.texts(langs, prefixes)
    local out = {}
    for code, texts in pairs(langs) do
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

---Every tgiann-core ownable business for the admin pickers, named in the server language.
---@return { keyName: string, label: string, resource: string? }[]
function PhoneLibAdmin.ownableBusinesses()
    local list = {}
    if GetResourceState("tgiann-core") ~= "started" then return list end
    for keyName, panel in pairs(exports["tgiann-core"]:GetAllControlPanels() or {}) do
        local name = panel.tgiannShopData and panel.tgiannShopData.name
        if type(name) == "table" then name = name[config.lang] or name.en or select(2, next(name)) end
        list[#list + 1] = { keyName = keyName, label = type(name) == "string" and name or keyName, resource = panel.ownerResource }
    end
    table.sort(list, function(a, b) return a.keyName < b.keyName end)
    return list
end

---Phone admin check (/phoneadmin, moderation tools inside the apps).
---@param src number
---@return boolean
exports("IsAdmin", function(src)
    return PhoneLibAdmin.isAdmin(src)
end)

---Waiting work of another phone resource in the login notice (tgiann-phone logo requests); gone when it stops.
---@param name string
---@param label string shown name, already in the server language
---@param count fun(): number
exports("RegisterAdminPending", function(name, label, count)
    PhoneLibAdmin.pendingExtra[name] = { label = function() return label end, count = count, resource = GetInvokingResource() }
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
        local parts = {}
        for _, extra in pairs(PhoneLibAdmin.pendingExtra) do
            local ok, count = pcall(extra.count)
            if ok and type(count) == "number" and count > 0 then parts[#parts + 1] = ("%s %d"):format(extra.label(), math.floor(count)) end
        end
        if #parts == 0 then return end
        table.sort(parts)
        tgiCore.notif(src, t("ADMIN_PENDING_NOTICE", table.concat(parts, ", "), config.admin.command), "primary", 30000)
    end)
end)

AddEventHandler("playerDropped", function()
    notified[source] = nil
end)
