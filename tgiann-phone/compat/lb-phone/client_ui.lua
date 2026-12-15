-- lb-phone exports that show something on the phone: notifications, apps, popups,
-- context menus, contacts, Birdy (Kiwitter) posts and gallery saves.
-- Each one maps lb-phone arguments onto tgiann-phone's own client exports (the modules in client/exports).
local LbPhoneCompat = __tlua['tgiann-phone/compat/lb-phone/shared'].LbPhoneCompat;

local CustomApps = __tlua['tgiann-phone/client/customApps'].CustomApps;
local LbPhoneClient = __tlua['tgiann-phone/compat/lb-phone/client'].LbPhoneClient;
local AppExports = __tlua['tgiann-phone/client/exports/apps'].AppExports;
local CameraExports = __tlua['tgiann-phone/client/exports/camera'].CameraExports;
local ContactExports = __tlua['tgiann-phone/client/exports/contacts'].ContactExports;
local CustomAppExports = __tlua['tgiann-phone/client/exports/customApps'].CustomAppExports;
local KiwitterExports = __tlua['tgiann-phone/client/exports/kiwitter'].KiwitterExports;
local MenuExports = __tlua['tgiann-phone/client/exports/menus'].MenuExports;
local NotificationExports = __tlua['tgiann-phone/client/exports/notifications'].NotificationExports;
local AddPhoneNotification = __tlua['tgiann-phone/client/notification'].AddPhoneNotification;

local export = LbPhoneClient.export

---@return string digits only, "" when empty
local function digits(value)
    return LbPhoneCompat.digits(value) or ""
end

---tgiann-phone app id for an lb-phone app id or a custom app identifier, nil when this phone has no such app.
local function resolveApp(app)
    if type(app) ~= "string" then return nil end
    local appId = LbPhoneCompat.appIds[app:lower()]
    if appId then return appId end
    if CustomApps.get(app) then return app end
    return nil
end

local function optString(value)
    if type(value) == "string" and value ~= "" then return value end
    return nil
end

-- Client-only notification ids stay far below the ids the phone UI hands out itself
local notificationSeq = 1000000

local function sendNotification(data)
    if type(data) ~= "table" or type(data.title) ~= "string" then return nil end
    notificationSeq += 1
    local id = -notificationSeq
    local avatar = optString(data.avatar)
    if not avatar and data.showAvatar then avatar = "" end
    CreateThread(function()
        local buttons = type(data.customData) == "table" and data.customData.buttons or nil
        AddPhoneNotification({
            id = id,
            app = LbPhoneCompat.toAppId(data.app),
            title = data.title,
            message = optString(data.content),
            avatarUrl = avatar,
            clickData = { lbPhone = { app = data.app, buttons = buttons, thumbnail = data.thumbnail } },
        })
    end)
    return id
end

export("SendNotification", sendNotification)

-- lb-phone's internal client event does the same as SendNotification
if LbPhoneCompat.active then AddEventHandler("phone:sendNotification", sendNotification) end

export("DeleteNotification", NotificationExports.dismissNotification)

export("OpenApp", function(app)
    local appId = resolveApp(app)
    if not appId then
        LbPhoneClient.warn("OpenApp", ("app \"%s\" does not exist in tgiann-phone"):format(tostring(app)))
        return
    end
    AppExports.openPhoneApp(appId)
end)

export("CloseApp", function(options)
    options = type(options) == "table" and options or {}
    AppExports.closePhoneApp(options.app and resolveApp(options.app) or nil, options.closeCompletely == true)
end)

local function setAppHidden(app, hidden)
    local appId = resolveApp(app)
    if not appId then return end
    AppExports.setPhoneAppHidden(appId, hidden)
end

export("SetAppHidden", function(app, hidden)
    setAppHidden(app, hidden == true)
end)

export("SetAppInstalled", function(app, installed)
    local appId = resolveApp(app)
    if not appId then return end
    if not CustomAppExports.setPhoneAppInstalled(appId, installed ~= false) then setAppHidden(app, installed == false) end
end)

-- Custom apps (AddCustomApp) run on tgiann-phone's own app system: the calling resource owns the app
-- and it is removed when that resource stops, like lb-phone apps expect.
export("AddCustomApp", function(appData)
    return CustomAppExports.addPhoneApp(appData, GetInvokingResource())
end)

export("RemoveCustomApp", function(identifier)
    return CustomAppExports.removePhoneApp(identifier, GetInvokingResource())
end)

export("SendCustomAppMessage", CustomAppExports.sendPhoneAppMessage)

export("EnableWalkableCam", CameraExports.openPhoneCamera)
export("DisableWalkableCam", CameraExports.closePhoneCamera)

---lb-phone buttons ({ title, color, disabled, bold, cb }) as tgiann-phone menu buttons.
local function menuButtons(buttons)
    local list = {}
    if type(buttons) ~= "table" then return list end
    for _, button in ipairs(buttons) do
        if type(button) == "table" then
            list[#list + 1] = {
                title = button.title,
                color = button.color,
                disabled = button.disabled,
                bold = button.bold,
                onSelect = button.cb,
            }
        end
    end
    return list
end

---@param data LbCompatPopUp|false
export("SetPopUp", function(data)
    if type(data) ~= "table" then
        MenuExports.closePhonePopUp()
        return
    end
    MenuExports.showPhonePopUp({
        title = data.title,
        description = data.description,
        vertical = data.vertical,
        inputs = type(data.inputs) == "table" and data.inputs or (type(data.input) == "table" and { data.input } or nil),
        buttons = menuButtons(data.buttons),
    })
end)

local function setContextMenu(data)
    if type(data) ~= "table" then
        MenuExports.closePhoneContextMenu()
        return
    end
    MenuExports.showPhoneContextMenu({ title = data.title, buttons = menuButtons(data.buttons) })
end

export("SetContextMenu", setContextMenu)

local baseNotificationClicked = Editable.onNotificationClicked

-- lb-phone notification buttons (server SendNotification customData.buttons) open as a context menu on tap
function Editable.onNotificationClicked(data)
    baseNotificationClicked(data)
    local lbData = type(data) == "table" and type(data.clickData) == "table" and data.clickData.lbPhone or nil
    local buttons = type(lbData) == "table" and type(lbData.buttons) == "table" and lbData.buttons or nil
    if not buttons or #buttons == 0 then return end
    local list = {}
    for _, button in ipairs(buttons) do
        if type(button) == "table" and button.title then
            list[#list + 1] = {
                title = tostring(button.title),
                onSelect = function()
                    if type(button.event) == "string" then
                        if button.server then
                            TriggerServerEvent(button.event, button.data)
                        else
                            TriggerEvent(button.event, button.data)
                        end
                    end
                    if button.remove then NotificationExports.dismissNotification(data.id) end
                end,
            }
        end
    end
    if #list > 0 then MenuExports.showPhoneContextMenu({ title = data.title, buttons = list }) end
end

---lb-phone contact name: "firstname lastname", the number when both are empty.
local function contactName(data)
    local name = ("%s %s"):format(optString(data.firstname) or "", optString(data.lastname) or "")
    name = name:match("^%s*(.-)%s*$")
    if name == "" then name = digits(data.number) end
    return name
end

export("AddContact", function(data)
    if type(data) ~= "table" or digits(data.number) == "" then return false end
    local ok = ContactExports.addContact({
        name = contactName(data),
        number = digits(data.number),
        email = optString(data.email),
        notes = optString(data.address),
    })
    return ok
end)

export("UpdateContact", function(data)
    if type(data) ~= "table" or digits(data.number) == "" then return false end
    local ok = ContactExports.updateContact(data.oldNumber or data.number, {
        name = contactName(data),
        number = digits(data.number),
        email = optString(data.email),
    })
    return ok
end)

export("RemoveContact", ContactExports.removeContact)

-- Birdy posts go to Kiwitter, tgiann-phone's Twitter-like app
export("PostBirdy", function(data)
    if type(data) ~= "table" or type(data.content) ~= "string" then return false end
    local body = data.content
    if type(data.hashtags) == "table" then
        for _, tag in ipairs(data.hashtags) do
            if type(tag) == "string" and tag ~= "" then
                body = ("%s #%s"):format(body, (tag:gsub("^#", "")))
            end
        end
    end
    local ok = KiwitterExports.createKiwitterPost({
        body = body,
        media = type(data.attachments) == "table" and data.attachments or nil,
        parentId = data.replyTo,
    })
    return ok
end)

export("SaveToGallery", CameraExports.saveToPhoneGallery)
-- built from client_ui.tlua by cfx-lua-ls
