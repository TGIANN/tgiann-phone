CustomApps = {}

local MAX_ID_LENGTH = 40
local HANDLER_KEYS = { "onUse", "onOpen", "onClose", "onInstall", "onDelete" }

---@type table<string, PhoneCustomApp>
local apps = {}
---@type table<string, boolean>
local builtinIds = {}
for _, id in ipairs(PhoneApps.BUILTIN) do
    builtinIds[id] = true
end

local sessionReady = false

---@param value any
---@return string?
local function optString(value)
    if type(value) == "string" and value ~= "" then return value end
    return nil
end

---@param path string
---@return string
local function toUrl(path)
    if path:find("http", 1, true) then return path end
    return "https://cfx-nui-" .. path:gsub("^/+", "")
end

---`ui`: raw ui value of a config app.
---@param ui? string
---@return string?
local function resourceFromUi(ui)
    if not ui then return nil end
    local host = ui:match("cfx%-nui%-([^/]+)")
    if host then return host end
    if ui:find("http", 1, true) then return nil end
    return ui:match("^/*([^/]+)/")
end

---@param value any
---@return string?
local function hexColor(value)
    return type(value) == "string" and value:match("^#%x%x%x%x%x%x$") or nil
end

---Background stops (top to bottom) and the Dark look glyph color of a glyph icon.
---@param colors any
---@return { background: string[], accent?: string }?
local function iconColors(colors)
    if type(colors) ~= "table" or type(colors.background) ~= "table" then return nil end
    ---@type string[]
    local background = {}
    for _, value in ipairs(colors.background --[=[@as any[]]=]) do
        local color = hexColor(value)
        if color and #background < 4 then background[#background + 1] = color end
    end
    if #background == 0 then return nil end
    return { background = background, accent = hexColor(colors.accent) }
end

---@param images any
---@return string[]?
local function imageList(images)
    if type(images) ~= "table" then return nil end
    ---@type string[]
    local list = {}
    for _, image in ipairs(images --[=[@as any[]]=]) do
        if optString(image) then list[#list + 1] = toUrl(image) end
    end
    return #list > 0 and list or nil
end

---@param list any
---@return { id: string, label: string }[]?
local function notifCategories(list)
    if type(list) ~= "table" then return nil end
    local out = {}
    for _, item in ipairs(list --[=[@as any[]]=]) do
        local id = type(item) == "table" and optString(item.id)
        local label = type(item) == "table" and optString(item.label)
        if id and label and #id <= 24 then out[#out + 1] = { id = id, label = label:sub(1, 40) } end
        if #out >= 16 then break end
    end
    return #out > 0 and out or nil
end

---@param app PhoneCustomAppInput
---@param source PhoneAppSource
---@param owner? string
---@param addedAt number
---@return PhoneAppEntry
local function buildEntry(app, source, owner, addedAt)
    local ui = optString(app.ui)
    local removable = app.defaultApp ~= true
    return {
        id = app.identifier,
        label = app.name,
        source = source,
        description = optString(app.description),
        developer = optString(app.developer),
        category = optString(app.category),
        ageRating = tonumber(app.ageRating),
        size = tonumber(app.size),
        images = imageList(app.images),
        iconUrl = optString(app.icon),
        glyphUrl = optString(app.iconGlyph) and toUrl(app.iconGlyph) or nil,
        iconColors = iconColors(app.iconColors),
        price = math.max(0, math.floor(tonumber(app.price) or 0)),
        game = app.game == true,
        parent = optString(app.parentApp),
        landscape = app.landscape == true,
        fixBlur = app.fixBlur == true,
        ui = ui and toUrl(ui) or nil,
        resourceName = source == "config" and resourceFromUi(ui) or owner,
        keepOpen = app.keepOpen == true,
        removable = removable,
        enabled = true,
        defaultInstalled = not removable,
        addedAt = addedAt,
        notifCategories = notifCategories(app.notificationCategories),
    }
end

---Price and removable state of an app as the server's App Market keeps them; the phone shows these, not its own.
---@param id string
---@param market any
local function applyMarket(id, market)
    local app = apps[id]
    if not app or app.entry.source == "config" or type(market) ~= "table" then return end
    local entry = app.entry
    local price = math.max(0, math.floor(tonumber(market.price) or 0))
    local removable = market.removable ~= false
    if entry.price == price and entry.removable == removable then return end
    entry.price, entry.removable, entry.defaultInstalled = price, removable, not removable
    if ClientState.uiLoaded then UiUtility.sendNuiMessageAsync("customAppAdded", entry) end
end

---@param app PhoneCustomApp
local function registerOnServer(app)
    if app.entry.source == "config" then return end
    local entry = app.entry
    lib.callback("tgiann-phone:appMarketRegister", false,
        ---@param market? table
        function(market)
            applyMarket(entry.id, market)
        end, {
        id = entry.id,
        name = entry.label,
        game = entry.game,
        category = entry.category,
    })
end

---@param id string
---@return PhoneCustomApp?
function CustomApps.get(id)
    return apps[id]
end

---@param id string
---@return boolean
function CustomApps.isBuiltin(id)
    return builtinIds[id] == true
end

---`owner`: resource that adds the app, nil for config.customApps.
---Returns `ok`, `err`.
---@param app any
---@param owner? string
---@param source? PhoneAppSource
---@return boolean, string?
function CustomApps.add(app, owner, source)
    if type(app) ~= "table" then return false, "missing identifier" end
    ---@type any
    local id = app.identifier
    if type(id) ~= "string" or id == "" then return false, "missing identifier" end
    if #id > MAX_ID_LENGTH or not id:match("^[%w_%-%.]+$") then return false, "invalid identifier" end
    if type(app.name) ~= "string" or app.name == "" then return false, "missing name" end
    if builtinIds[id] then return false, "app already exists" end

    source = source or "custom"
    local existing = apps[id]
    if existing and (existing.entry.source ~= source or existing.owner ~= owner) then
        return false, "app already exists"
    end

    ---@type PhoneCustomApp['handlers']
    local handlers = {}
    for _, key in ipairs(HANDLER_KEYS) do
        if app[key] ~= nil then handlers[key] = app[key] end
    end

    local addedAt = existing and existing.entry.addedAt or GetCloudTimeAsInt() * 1000
    ---@type PhoneCustomApp
    local entry = {
        entry = buildEntry(app, source, owner, addedAt),
        owner = owner,
        handlers = handlers,
    }
    apps[id] = entry

    if ClientState.uiLoaded then UiUtility.sendNuiMessageAsync("customAppAdded", entry.entry) end
    if sessionReady then registerOnServer(entry) end
    return true
end

---`owner`: only this resource's app is removed.
---Returns `ok`, `err`.
---@param id any
---@param owner? string
---@return boolean, string?
function CustomApps.remove(id, owner)
    if type(id) ~= "string" or id == "" then return false, "missing identifier" end
    local app = apps[id]
    if not app or app.entry.source == "config" or app.owner ~= owner then return false, "app not found" end
    apps[id] = nil
    if ClientState.uiLoaded then UiUtility.sendNuiMessageAsync("customAppRemoved", { id = id }) end
    return true
end

---`id`: app id, "any" for every custom app.
---`message`: passed to the app unchanged.
---Returns `ok`, `err`.
---@param id any
---@param message any
---@return boolean, string?
function CustomApps.sendMessage(id, message)
    if type(id) ~= "string" or id == "" then return false, "missing identifier" end
    if id ~= "any" and not apps[id] then return false, "app not found" end
    if not ClientState.uiLoaded then return false, "app not open" end
    if message == nil then return true end
    UiUtility.sendNuiMessageAsync("customAppMessage", { id = id, message = message })
    return true
end

---@return PhoneAppEntry[]
function CustomApps.entries()
    ---@type PhoneAppEntry[]
    local list = {}
    for _, app in pairs(apps) do
        list[#list + 1] = app.entry
    end
    table.sort(list,
        ---@param a { addedAt: number }
        ---@param b { addedAt: number }
        ---@return boolean
        function(a, b) return a.addedAt < b.addedAt end)
    return list
end

function CustomApps.sync()
    UiUtility.sendNuiMessage("customAppsSync", { apps = CustomApps.entries() })
end

---`...`: handler keys, called in order.
---@param app PhoneCustomApp
---@param ... string
local function runHandlers(app, ...)
    local keys = { ... }
    CreateThread(function()
        for _, key in ipairs(keys) do
            local handler = app.handlers[key]
            if handler then handler() end
        end
    end)
end

---@param id string
---@param app PhoneCustomApp
local function useAppWithoutUi(id, app)
    if app.entry.source == "config" then
        lib.callback("tgiann-phone:customAppServerUse", false, function() end, { id = id })
    end
    if not app.entry.keepOpen then
        CreateThread(function()
            Phone:close()
        end)
    end
end

RegisterNuiCallback("customAppLifecycle", function(data, cb)
    cb("ok")
    if type(data) ~= "table" or type(data.id) ~= "string" then return end
    local app = apps[data.id]
    if not app then return end
    ---@type any
    local action = data.action
    if action == "open" then
        runHandlers(app, "onOpen", "onUse")
        if not app.entry.ui then useAppWithoutUi(data.id, app) end
    elseif action == "close" then
        runHandlers(app, "onClose")
    elseif action == "install" then
        runHandlers(app, "onInstall")
    elseif action == "uninstall" then
        runHandlers(app, "onDelete")
    end
end)

AddEventHandler("tgiann-phone:hook:phoneState", function(payload)
    local ready = type(payload) == "table" and payload.status == "ready"
    if ready == sessionReady then return end
    sessionReady = ready
    if not ready then return end
    for _, app in pairs(apps) do
        registerOnServer(app)
    end
end)

OnPlayerLogout(function()
    sessionReady = false
end)

RegisterNetEvent("tgiann-phone:appMarketCatalog", function(id, market)
    if type(id) == "string" then applyMarket(id, market) end
end)

AddEventHandler("onResourceStop", function(resource)
    if resource == cache.resource then return end
    for id, app in pairs(apps) do
        if app.owner == resource then CustomApps.remove(id, resource) end
    end
end)

for id, app in pairs(config.customApps or {}) do
    if type(app) == "table" then
        local ok, err = CustomApps.add(setmetatable({ identifier = id }, { __index = app }), nil, "config")
        if not ok then print(("^1[tgiann-phone] config.customApps[\"%s\"]: %s^7"):format(tostring(id), err)) end
    end
end
