---Settings > General > Transfer or Reset Phone: reset all settings, reset the home screen layout, or erase all content
---and settings (the account and its number stay, the phone runs setup again). Asks the passcode when there is one.

---Settings an "all settings" reset keeps: who the player is, how the phone unlocks and its wallpapers.
local KEEP_ON_SETTINGS_RESET = { "profileName", "avatarUrl", "tgiAvatar", "photoSharing", "pin", "tgiFaces", "setupDone", "contactStore", "lockScreens", "lockScreenId", "frameColor", "pulsePet" }

---Tables of account content wiped by "erase all".
local ACCOUNT_TABLES = {
    "tgiann_phone_gallery", "tgiann_phone_gallery_albums", "tgiann_phone_notes", "tgiann_phone_note_folders",
    "tgiann_phone_notifications", "tgiann_phone_voice_memos", "tgiann_phone_voice_folders", "tgiann_phone_calendar_events",
    "tgiann_phone_map_places", "tgiann_phone_clock", "tgiann_phone_app_installs", "tgiann_phone_health_days", "tgiann_phone_health_profile",
}

---@param account PhoneAccount
local function resetSettings(account)
    ---@type table<string, any>
    local kept = {}
    for _, key in ipairs(KEEP_ON_SETTINGS_RESET) do kept[key] = account.settings[key] end
    account:saveSettings(kept)
end

---@param account PhoneAccount
local function resetHome(account)
    account:saveHomeLayout({}, {}, {}, nil)
    account.settings.appOrder = nil
    account:saveSettings(account.settings)
end

---@param session PhoneSession
local function eraseAll(session)
    local account = session.account --@as PhoneAccount
    for _, tableName in ipairs(ACCOUNT_TABLES) do
        MySQL.query.await(("DELETE FROM `%s` WHERE `account_id` = ?"):format(tableName), { account.id })
    end
    MySQL.query.await("DELETE FROM `tgiann_phone_contacts` WHERE `owner_type` = 'account' AND `owner_key` = ?", { tostring(account.id) })
    local number = session:getNumber()
    if number then
        MySQL.query.await("DELETE FROM `tgiann_phone_calls` WHERE `number` = ?", { number })
        MySQL.query.await("DELETE FROM `tgiann_phone_voicemails` WHERE `number` = ?", { number })
        -- Messages stay for the other side: this phone's copy is cleared and archived
        MySQL.query.await([[
            UPDATE `tgiann_phone_conversation_members` cm
            JOIN `tgiann_phone_conversations` c ON c.`id` = cm.`conversation_id`
            SET cm.`cleared_id` = COALESCE((SELECT MAX(m.`id`) FROM `tgiann_phone_messages` m WHERE m.`conversation_id` = cm.`conversation_id`), cm.`cleared_id`),
                cm.`archived` = 1
            WHERE cm.`address` = ? AND c.`app` = 'sms']], { number })
    end
    account:saveHomeLayout({}, {}, {}, nil)
    account:saveSettings({ setupDone = false })
    PhoneHealth.forget(account.id)
end

lib.callback.register("tgiann-phone:resetPhone",
    ---@param data any
    function(source, data)
        local session = Sessions.getReady(source)
        if not session or type(data) ~= "table" then return { ok = false } end
        local account = session.account --@as PhoneAccount
        local pin = account.settings.pin
        if pin and data.pin ~= pin then return { ok = false, error = "UI_RESET_WRONG_PIN" } end

        if data.kind == "settings" then
            resetSettings(account)
        elseif data.kind == "home" then
            resetHome(account)
        elseif data.kind == "erase" then
            eraseAll(session)
        else
            return { ok = false }
        end
        TriggerEvent("tgiann-phone:hook:phoneReset", source, account.id, data.kind)
        return { ok = true, state = session:buildUiPayload() }
    end)
