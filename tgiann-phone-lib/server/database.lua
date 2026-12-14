---Kiwitter profiles: the `app_account` index is non-unique so a phone account can own several profiles.
local function migrateSocialProfilesIndex()
    local unique = MySQL.scalar.await(
        "SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tgiann_phone_social_profiles' AND index_name = 'app_account' AND non_unique = 0 LIMIT 1"
    )
    if not unique then return end
    MySQL.query.await("ALTER TABLE `tgiann_phone_social_profiles` DROP INDEX `app_account`, ADD KEY `app_account` (`app`, `account_id`)")
    print("^2[tgiann-phone-lib]^0 Kiwitter profiles table updated: one phone can now own several Kiwitter accounts.")
end

---Social profiles: one e-mail per app (a plain index when duplicates already exist).
local function migrateSocialProfilesEmailIndex()
    local exists = MySQL.scalar.await(
        "SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tgiann_phone_social_profiles' AND index_name = 'app_email' LIMIT 1"
    )
    if exists then return end
    local duplicate = MySQL.scalar.await(
        "SELECT 1 FROM tgiann_phone_social_profiles WHERE email IS NOT NULL GROUP BY app, email HAVING COUNT(*) > 1 LIMIT 1"
    )
    local kind = duplicate and "KEY" or "UNIQUE KEY"
    MySQL.query.await(("ALTER TABLE `tgiann_phone_social_profiles` ADD %s `app_email` (`app`, `email`)"):format(kind))
end

---Chat members: the read point others see is its own column; existing rows start where they had read.
local function migrateShownReadId()
    local exists = MySQL.scalar.await(
        "SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'tgiann_phone_conversation_members' LIMIT 1"
    )
    if not exists then return end
    local column = MySQL.scalar.await(
        "SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tgiann_phone_conversation_members' AND column_name = 'shown_read_id' LIMIT 1"
    )
    if column then return end
    MySQL.query.await("ALTER TABLE `tgiann_phone_conversation_members` ADD COLUMN `shown_read_id` INT(11) NOT NULL DEFAULT 0 AFTER `last_read_id`")
    MySQL.update.await("UPDATE `tgiann_phone_conversation_members` SET `shown_read_id` = `last_read_id`")
end

---Chats: the newest message id is stored on the chat (servers with the database creator off get it here too).
local function migrateLastMessageId()
    local exists = MySQL.scalar.await(
        "SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'tgiann_phone_conversations' LIMIT 1"
    )
    if not exists then return end
    local column = MySQL.scalar.await(
        "SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tgiann_phone_conversations' AND column_name = 'last_message_id' LIMIT 1"
    )
    if column then return end
    MySQL.query.await("ALTER TABLE `tgiann_phone_conversations` ADD COLUMN `last_message_id` INT(11) NULL DEFAULT NULL")
end

MySQL.ready(function()
    migrateShownReadId()
    CreateDatabaseTable("sql_main.sql")
    migrateLastMessageId()
    -- Chats from before last_message_id existed: one pass, later starts find none
    MySQL.update.await([[
        UPDATE tgiann_phone_conversations c
        SET c.last_message_id = (SELECT MAX(m.id) FROM tgiann_phone_messages m WHERE m.conversation_id = c.id)
        WHERE c.last_message_id IS NULL AND EXISTS (SELECT 1 FROM tgiann_phone_messages m2 WHERE m2.conversation_id = c.id)
    ]])
    migrateSocialProfilesIndex()
    migrateSocialProfilesEmailIndex()
end)
-- built from database.tlua by cfx-lua-ls
