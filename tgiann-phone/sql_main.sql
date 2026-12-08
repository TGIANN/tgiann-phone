CREATE TABLE IF NOT EXISTS `tgiann_phone_accounts` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`email` VARCHAR(80) NOT NULL,
	`password` VARCHAR(160) NOT NULL,
	`phone_number` VARCHAR(15) NULL DEFAULT NULL,
	`sim_number` VARCHAR(15) NULL DEFAULT NULL,
	`active_device` INT(11) NOT NULL DEFAULT 1,
	`settings` LONGTEXT NULL DEFAULT NULL,
	`home_layout` LONGTEXT NULL DEFAULT NULL,
	`hidden_apps` LONGTEXT NULL DEFAULT NULL,
	`hidden_widgets` LONGTEXT NULL DEFAULT NULL,
	`dock_apps` LONGTEXT NULL DEFAULT NULL,
	`created_at` TIMESTAMP NOT NULL DEFAULT current_timestamp(),
	PRIMARY KEY (`id`),
	UNIQUE KEY `email` (`email`),
	UNIQUE KEY `phone_number` (`phone_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_citizen_devices` (
	`citizenid` VARCHAR(60) NOT NULL,
	`account_id` INT(11) NOT NULL,
	`device` INT(11) NOT NULL DEFAULT 1,
	`sim_number` VARCHAR(15) NULL DEFAULT NULL,
	`sim_generation` INT(11) NULL DEFAULT NULL,
	PRIMARY KEY (`citizenid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_contacts` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`owner_type` VARCHAR(10) NOT NULL,
	`owner_key` VARCHAR(80) NOT NULL,
	`name` VARCHAR(80) NOT NULL,
	`number` VARCHAR(15) NOT NULL,
	`favorite` TINYINT(1) NOT NULL DEFAULT 0,
	`avatar_url` VARCHAR(255) NULL DEFAULT NULL,
	`birthday` VARCHAR(20) NULL DEFAULT NULL,
	`company` VARCHAR(80) NULL DEFAULT NULL,
	`email` VARCHAR(80) NULL DEFAULT NULL,
	`pronouns` VARCHAR(40) NULL DEFAULT NULL,
	`ringtone_id` VARCHAR(40) NULL DEFAULT NULL,
	`texttone_id` VARCHAR(40) NULL DEFAULT NULL,
	`notes` VARCHAR(500) NULL DEFAULT NULL,
	`created_at` TIMESTAMP NOT NULL DEFAULT current_timestamp(),
	PRIMARY KEY (`id`),
	KEY `owner` (`owner_type`, `owner_key`),
	KEY `number` (`number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_numbers` (
	`number` VARCHAR(15) NOT NULL,
	`owner_citizenid` VARCHAR(60) NULL DEFAULT NULL,
	`owner_name` VARCHAR(80) NULL DEFAULT NULL,
	`purchased_at` TIMESTAMP NULL DEFAULT NULL,
	`holder_citizenid` VARCHAR(60) NULL DEFAULT NULL,
	`holder_name` VARCHAR(80) NULL DEFAULT NULL,
	`last_used_at` TIMESTAMP NULL DEFAULT NULL,
	`generation` INT(11) NOT NULL DEFAULT 1,
	`created_at` TIMESTAMP NOT NULL DEFAULT current_timestamp(),
	PRIMARY KEY (`number`),
	KEY `owner_citizenid` (`owner_citizenid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_gallery` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`account_id` INT(11) NOT NULL,
	`album_id` INT(11) NULL DEFAULT NULL,
	`url` VARCHAR(500) NOT NULL,
	`type` VARCHAR(10) NOT NULL DEFAULT 'image',
	`orientation` VARCHAR(10) NOT NULL DEFAULT 'landscape',
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `account_id` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_gallery_albums` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`account_id` INT(11) NOT NULL,
	`name` VARCHAR(40) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `account_id` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_notes` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`account_id` INT(11) NOT NULL,
	`folder_id` INT(11) NULL DEFAULT NULL,
	`title` VARCHAR(80) NOT NULL DEFAULT '',
	`body` TEXT NULL DEFAULT NULL,
	`favorite` TINYINT(1) NOT NULL DEFAULT 0,
	`locked` TINYINT(1) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	`updated_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `account_id` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_note_folders` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`account_id` INT(11) NOT NULL,
	`name` VARCHAR(40) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `account_id` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_notifications` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`account_id` INT(11) NOT NULL,
	`app` VARCHAR(40) NOT NULL,
	`title` VARCHAR(120) NOT NULL,
	`message` VARCHAR(255) NULL DEFAULT NULL,
	`click_data` LONGTEXT NULL DEFAULT NULL,
	`time` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `account_id` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_calls` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`number` VARCHAR(15) NOT NULL,
	`other_number` VARCHAR(15) NOT NULL,
	`direction` VARCHAR(10) NOT NULL,
	`started_at` BIGINT(20) NOT NULL,
	`answered_at` BIGINT(20) NULL DEFAULT NULL,
	`ended_at` BIGINT(20) NULL DEFAULT NULL,
	`duration` INT(11) NULL DEFAULT NULL,
	`call_id` INT(11) NOT NULL DEFAULT 0,
	`recording_url` VARCHAR(500) NULL DEFAULT NULL,
	PRIMARY KEY (`id`),
	KEY `number` (`number`, `id`),
	KEY `call_id` (`call_id`),
	KEY `other_number` (`other_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_blocked` (
	`number` VARCHAR(15) NOT NULL,
	`blocked` VARCHAR(15) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`number`, `blocked`),
	KEY `blocked` (`blocked`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_voice_memos` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`account_id` INT(11) NOT NULL,
	`folder_id` INT(11) NULL DEFAULT NULL,
	`name` VARCHAR(80) NOT NULL DEFAULT '',
	`url` VARCHAR(500) NOT NULL,
	`duration` INT(11) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `account_id` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_voice_folders` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`account_id` INT(11) NOT NULL,
	`name` VARCHAR(40) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `account_id` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_voicemails` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`number` VARCHAR(15) NOT NULL,
	`from_number` VARCHAR(15) NOT NULL,
	`url` VARCHAR(500) NOT NULL,
	`duration` INT(11) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	`listened` TINYINT(1) NOT NULL DEFAULT 0,
	PRIMARY KEY (`id`),
	KEY `number` (`number`, `id`),
	KEY `from_number` (`from_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_invoices` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`ref` VARCHAR(16) NOT NULL,
	`sender_type` VARCHAR(10) NOT NULL,
	`sender_id` VARCHAR(64) NOT NULL,
	`sender_label` VARCHAR(64) NOT NULL DEFAULT '',
	`issuer_citizenid` VARCHAR(64) NOT NULL,
	`issuer_name` VARCHAR(64) NOT NULL DEFAULT '',
	`receiver_citizenid` VARCHAR(64) NOT NULL,
	`receiver_name` VARCHAR(64) NOT NULL DEFAULT '',
	`receiver_number` VARCHAR(20) NULL DEFAULT NULL,
	`total` INT(11) NOT NULL DEFAULT 0,
	`subtotal` INT(11) NOT NULL DEFAULT 0,
	`vat_rate` DECIMAL(5,2) NOT NULL DEFAULT 0,
	`vat` INT(11) NOT NULL DEFAULT 0,
	`commission` INT(11) NOT NULL DEFAULT 0,
	`brand_color` VARCHAR(7) NULL DEFAULT NULL,
	`brand_logo` VARCHAR(255) NULL DEFAULT NULL,
	`status` VARCHAR(12) NOT NULL DEFAULT 'unpaid',
	`note` VARCHAR(200) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	`updated_at` BIGINT(20) NOT NULL,
	`paid_at` BIGINT(20) NULL DEFAULT NULL,
	`due_at` BIGINT(20) NULL DEFAULT NULL,
	`overdue_mode` VARCHAR(8) NOT NULL DEFAULT 'none',
	`penalty_multiplier` DECIMAL(4,2) NOT NULL DEFAULT 1,
	`penalty` INT(11) NOT NULL DEFAULT 0,
	`paid_amount` INT(11) NOT NULL DEFAULT 0,
	`overdue_at` BIGINT(20) NULL DEFAULT NULL,
	`installment_count` INT(11) NOT NULL DEFAULT 1,
	`installment_days` INT(11) NOT NULL DEFAULT 0,
	`require_signature` TINYINT(1) NOT NULL DEFAULT 0,
	`signature_url` VARCHAR(255) NULL DEFAULT NULL,
	`signature` TEXT NULL DEFAULT NULL,
	`signed_at` BIGINT(20) NULL DEFAULT NULL,
	`photo_url` VARCHAR(255) NULL DEFAULT NULL,
	`photos` TEXT NULL DEFAULT NULL,
	`refunded_amount` INT(11) NOT NULL DEFAULT 0,
	`refunded_at` BIGINT(20) NULL DEFAULT NULL,
	`dispute_reason` VARCHAR(200) NULL DEFAULT NULL,
	`disputed_at` BIGINT(20) NULL DEFAULT NULL,
	`dispute_resolution` VARCHAR(12) NULL DEFAULT NULL,
	`dispute_note` VARCHAR(200) NULL DEFAULT NULL,
	`dispute_resolved_at` BIGINT(20) NULL DEFAULT NULL,
	`dispute_resolver_citizenid` VARCHAR(64) NULL DEFAULT NULL,
	`dispute_resolver_name` VARCHAR(64) NULL DEFAULT NULL,
	PRIMARY KEY (`id`),
	UNIQUE KEY `ref` (`ref`),
	KEY `receiver` (`receiver_citizenid`, `status`),
	KEY `sender` (`sender_type`, `sender_id`, `status`),
	KEY `issuer` (`issuer_citizenid`),
	KEY `due` (`status`, `due_at`),
	KEY `receiver_number` (`receiver_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_invoice_installments` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`invoice_id` INT(11) NOT NULL,
	`seq` INT(11) NOT NULL,
	`amount` INT(11) NOT NULL,
	`due_at` BIGINT(20) NOT NULL,
	`paid_at` BIGINT(20) NULL DEFAULT NULL,
	`penalty` INT(11) NOT NULL DEFAULT 0,
	`overdue_at` BIGINT(20) NULL DEFAULT NULL,
	PRIMARY KEY (`id`),
	KEY `invoice_id` (`invoice_id`),
	KEY `due` (`paid_at`, `due_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_invoice_items` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`invoice_id` INT(11) NOT NULL,
	`label` VARCHAR(40) NOT NULL,
	`unit_price` INT(11) NOT NULL,
	`quantity` INT(11) NOT NULL DEFAULT 1,
	PRIMARY KEY (`id`),
	KEY `invoice_id` (`invoice_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_invoice_events` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`invoice_id` INT(11) NOT NULL,
	`type` VARCHAR(16) NOT NULL,
	`actor_citizenid` VARCHAR(64) NULL DEFAULT NULL,
	`amount` INT(11) NULL DEFAULT NULL,
	`note` VARCHAR(200) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `invoice_id` (`invoice_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_invoice_refunds` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`invoice_id` INT(11) NOT NULL,
	`amount` INT(11) NOT NULL,
	`actor_citizenid` VARCHAR(64) NULL DEFAULT NULL,
	`actor_name` VARCHAR(64) NOT NULL DEFAULT '',
	`reason` VARCHAR(120) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `invoice` (`invoice_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_billing_business` (
	`sender_type` VARCHAR(10) NOT NULL,
	`sender_id` VARCHAR(64) NOT NULL,
	`color` VARCHAR(7) NULL DEFAULT NULL,
	`logo` VARCHAR(255) NULL DEFAULT NULL,
	`logo_pending` VARCHAR(255) NULL DEFAULT NULL,
	`logo_rejected` TINYINT(1) NOT NULL DEFAULT 0,
	`list_only` TINYINT(1) NOT NULL DEFAULT 0,
	`custom_prices` TINYINT(1) NOT NULL DEFAULT 0,
	`commission` INT(11) NULL DEFAULT NULL,
	`roles` LONGTEXT NULL DEFAULT NULL,
	`updated_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`sender_type`, `sender_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_billing_prices` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`sender_type` VARCHAR(10) NOT NULL,
	`sender_id` VARCHAR(64) NOT NULL,
	`label` VARCHAR(40) NOT NULL,
	`price` INT(11) NOT NULL,
	`sort` INT(11) NOT NULL DEFAULT 0,
	PRIMARY KEY (`id`),
	KEY `sender` (`sender_type`, `sender_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_billing_ledger` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`kind` VARCHAR(16) NOT NULL,
	`amount` INT(11) NOT NULL,
	`invoice_id` INT(11) NULL DEFAULT NULL,
	`job` VARCHAR(64) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `kind` (`kind`, `job`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_billing_payouts` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`citizenid` VARCHAR(64) NOT NULL,
	`amount` INT(11) NOT NULL,
	`invoice_id` INT(11) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `citizenid` (`citizenid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_billing_tax_runs` (
	`tax_key` VARCHAR(40) NOT NULL,
	`citizenid` VARCHAR(64) NOT NULL,
	`last_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`tax_key`, `citizenid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_calendar_events` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`account_id` INT(11) NOT NULL,
	`title` VARCHAR(80) NOT NULL DEFAULT '',
	`description` TEXT NULL DEFAULT NULL,
	`start_at` BIGINT(20) NOT NULL,
	`end_at` BIGINT(20) NOT NULL,
	`all_day` TINYINT(1) NOT NULL DEFAULT 0,
	`location` VARCHAR(80) NOT NULL DEFAULT '',
	`coords` VARCHAR(160) NULL DEFAULT NULL,
	`category` VARCHAR(40) NOT NULL DEFAULT '',
	`reminder` INT(11) NULL DEFAULT NULL,
	`reminded` TINYINT(1) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	`updated_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `account_start` (`account_id`, `start_at`),
	KEY `reminded_start` (`reminded`, `start_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_mail_accounts` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`address` VARCHAR(80) NOT NULL,
	`password` VARCHAR(160) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	UNIQUE KEY `address` (`address`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_mail_logins` (
	`account_id` INT(11) NOT NULL,
	`address` VARCHAR(80) NOT NULL,
	`active` TINYINT(1) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`account_id`, `address`),
	KEY `address` (`address`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_mails` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`sender` VARCHAR(80) NOT NULL,
	`sender_name` VARCHAR(80) NOT NULL,
	`recipient` VARCHAR(80) NOT NULL,
	`subject` VARCHAR(100) NOT NULL DEFAULT '',
	`message` MEDIUMTEXT NULL DEFAULT NULL,
	`attachments` LONGTEXT NULL DEFAULT NULL,
	`actions` LONGTEXT NULL DEFAULT NULL,
	`reply_to` INT(11) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_mail_boxes` (
	`mail_id` INT(11) NOT NULL,
	`address` VARCHAR(80) NOT NULL,
	`origin` VARCHAR(8) NOT NULL,
	`folder` VARCHAR(8) NOT NULL,
	`is_read` TINYINT(1) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`mail_id`, `address`),
	KEY `address_folder` (`address`, `folder`, `created_at`),
	KEY `address_unread` (`address`, `folder`, `is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_app_installs` (
	`account_id` INT(11) NOT NULL,
	`app_id` VARCHAR(40) NOT NULL,
	`installed` TINYINT(1) NOT NULL DEFAULT 1,
	`updated_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`account_id`, `app_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_app_purchases` (
	`account_id` INT(11) NOT NULL,
	`app_id` VARCHAR(40) NOT NULL,
	`price` INT(11) NOT NULL DEFAULT 0,
	`purchased_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`account_id`, `app_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_app_reviews` (
	`app_id` VARCHAR(40) NOT NULL,
	`account_id` INT(11) NOT NULL,
	`stars` TINYINT(4) NOT NULL,
	`text` VARCHAR(255) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	`updated_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`app_id`, `account_id`),
	KEY `app_time` (`app_id`, `updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_app_stats` (
	`app_id` VARCHAR(40) NOT NULL,
	`downloads` INT(11) NOT NULL DEFAULT 0,
	PRIMARY KEY (`app_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_map_places` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`account_id` INT(11) NOT NULL,
	`name` VARCHAR(40) NOT NULL,
	`x` FLOAT NOT NULL,
	`y` FLOAT NOT NULL,
	`icon` VARCHAR(40) NULL DEFAULT NULL,
	`note` VARCHAR(120) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `account` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_location_shares` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`owner_account` INT(11) NOT NULL,
	`target_account` INT(11) NOT NULL,
	`expires_at` BIGINT(20) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	UNIQUE KEY `pair` (`owner_account`, `target_account`),
	KEY `target` (`target_account`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_location_requests` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`from_account` INT(11) NOT NULL,
	`to_account` INT(11) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	UNIQUE KEY `pair` (`from_account`, `to_account`),
	KEY `to_account` (`to_account`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_location_last` (
	`account_id` INT(11) NOT NULL,
	`x` FLOAT NOT NULL,
	`y` FLOAT NOT NULL,
	`heading` FLOAT NOT NULL DEFAULT 0,
	`updated_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_device_lost` (
	`device_id` VARCHAR(64) NOT NULL,
	`account_id` INT(11) NOT NULL,
	`message` VARCHAR(160) NOT NULL DEFAULT '',
	`number` VARCHAR(20) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`device_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_device_last` (
	`device_id` VARCHAR(64) NOT NULL,
	`account_id` INT(11) NOT NULL,
	`label` VARCHAR(60) NOT NULL DEFAULT '',
	`x` FLOAT NOT NULL DEFAULT 0,
	`y` FLOAT NOT NULL DEFAULT 0,
	`updated_at` BIGINT(20) NOT NULL DEFAULT 0,
	PRIMARY KEY (`device_id`),
	KEY `account` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_battery` (
	`device_id` VARCHAR(64) NOT NULL,
	`level` FLOAT NOT NULL DEFAULT 100,
	`updated_at` BIGINT(20) NOT NULL DEFAULT 0,
	PRIMARY KEY (`device_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_kiwitter_feed` (
	`post_id` INT(11) NOT NULL,
	`message_id` VARCHAR(32) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`post_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_garage_meta` (
	`citizenid` VARCHAR(60) NOT NULL,
	`plate` VARCHAR(15) NOT NULL,
	`nickname` VARCHAR(30) NULL DEFAULT NULL,
	`favorite` TINYINT(1) NOT NULL DEFAULT 0,
	PRIMARY KEY (`citizenid`, `plate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_clock` (
	`account_id` INT(11) NOT NULL,
	`alarms` LONGTEXT NULL DEFAULT NULL,
	`cities` TEXT NULL DEFAULT NULL,
	`presets` TEXT NULL DEFAULT NULL,
	`timer` TEXT NULL DEFAULT NULL,
	`stopwatch` LONGTEXT NULL DEFAULT NULL,
	`prefs` TEXT NULL DEFAULT NULL,
	PRIMARY KEY (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_money_payouts` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`citizenid` VARCHAR(64) NOT NULL,
	`amount` INT(11) NOT NULL,
	`sender_name` VARCHAR(64) NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `citizenid` (`citizenid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_giphy_cache` (
	`cache_key` VARCHAR(191) NOT NULL,
	`data` MEDIUMTEXT NOT NULL,
	`fetched_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`cache_key`),
	KEY `fetched_at` (`fetched_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_health_days` (
	`account_id` INT(11) NOT NULL,
	`day` DATE NOT NULL,
	`steps` INT(11) NOT NULL DEFAULT 0,
	`walk_m` INT(11) NOT NULL DEFAULT 0,
	`cycle_m` INT(11) NOT NULL DEFAULT 0,
	`swim_m` INT(11) NOT NULL DEFAULT 0,
	`climb_m` INT(11) NOT NULL DEFAULT 0,
	`kcal` INT(11) NOT NULL DEFAULT 0,
	`exercise_s` INT(11) NOT NULL DEFAULT 0,
	`stand_hours` INT(11) NOT NULL DEFAULT 0,
	`hr_min` SMALLINT(6) NOT NULL DEFAULT 0,
	`hr_max` SMALLINT(6) NOT NULL DEFAULT 0,
	`hr_sum` BIGINT(20) NOT NULL DEFAULT 0,
	`hr_count` INT(11) NOT NULL DEFAULT 0,
	`rest_sum` BIGINT(20) NOT NULL DEFAULT 0,
	`rest_count` INT(11) NOT NULL DEFAULT 0,
	`hours` TEXT NULL DEFAULT NULL,
	PRIMARY KEY (`account_id`, `day`),
	KEY `day_steps` (`day`, `steps`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_health_profile` (
	`account_id` INT(11) NOT NULL,
	`goals` TEXT NULL DEFAULT NULL,
	`hidden` TINYINT(1) NOT NULL DEFAULT 0,
	`awards` LONGTEXT NULL DEFAULT NULL,
	PRIMARY KEY (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
