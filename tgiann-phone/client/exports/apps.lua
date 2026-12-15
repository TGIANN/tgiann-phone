local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/exports/apps'] = __tlua_m; local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

---`appId`: app id of this phone ("messages", "kiwitter", "gallery"...).
local function openPhoneApp(appId)
    if type(appId) ~= "string" or appId == "" then return end
    UiUtility.sendNuiMessageAsync("lbOpenApp", { app = appId })
end

---`appId`: only close when this app is the one on screen, nil closes any app.
---`removeFromRecents`: true also removes the app from the app switcher.
local function closePhoneApp(appId, removeFromRecents)
    UiUtility.sendNuiMessageAsync("lbCloseApp", {
        app = type(appId) == "string" and appId ~= "" and appId or nil,
        closeCompletely = removeFromRecents == true,
    })
end

---`hidden`: true hides the app from the home screen.
local function setPhoneAppHidden(appId, hidden)
    if type(appId) ~= "string" or appId == "" then return end
    UiUtility.sendNuiMessageAsync("lbSetAppHidden", { app = appId, hidden = hidden == true })
end

local AppExports = {} __tlua_m.AppExports = AppExports;

AppExports.openPhoneApp = openPhoneApp
AppExports.closePhoneApp = closePhoneApp
AppExports.setPhoneAppHidden = setPhoneAppHidden

Export("OpenPhoneApp", openPhoneApp)
Export("ClosePhoneApp", closePhoneApp)
Export("SetPhoneAppHidden", setPhoneAppHidden)
-- built from apps.tlua by cfx-lua-ls
