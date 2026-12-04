CREATE TABLE IF NOT EXISTS `tgiann_phone_conversations` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`app` VARCHAR(20) NOT NULL,
	`conv_key` VARCHAR(160) NOT NULL,
	`kind` VARCHAR(10) NOT NULL DEFAULT 'direct',
	`title` VARCHAR(60) NULL DEFAULT NULL,
	`avatar_url` VARCHAR(255) NULL DEFAULT NULL,
	`description` VARCHAR(200) NULL DEFAULT NULL,
	`created_by` VARCHAR(80) NULL DEFAULT NULL,
	`ttl` INT(11) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	`last_message_id` INT(11) NULL DEFAULT NULL,
	PRIMARY KEY (`id`),
	UNIQUE KEY `app_key` (`app`, `conv_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_conversation_members` (
	`conversation_id` INT(11) NOT NULL,
	`address` VARCHAR(80) NOT NULL,
	`last_read_id` INT(11) NOT NULL DEFAULT 0,
	`shown_read_id` INT(11) NOT NULL DEFAULT 0,
	`role` VARCHAR(10) NOT NULL DEFAULT 'member',
	`joined_at` BIGINT(20) NOT NULL DEFAULT 0,
	`muted_until` BIGINT(20) NOT NULL DEFAULT 0,
	`pinned` TINYINT(1) NOT NULL DEFAULT 0,
	`archived` TINYINT(1) NOT NULL DEFAULT 0,
	`cleared_id` INT(11) NOT NULL DEFAULT 0,
	PRIMARY KEY (`conversation_id`, `address`),
	KEY `address` (`address`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_messages` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`conversation_id` INT(11) NOT NULL,
	`sender` VARCHAR(80) NOT NULL,
	`kind` VARCHAR(10) NOT NULL DEFAULT 'text',
	`body` VARCHAR(1000) NULL DEFAULT NULL,
	`media` TEXT NULL DEFAULT NULL,
	`attachment` TEXT NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	`edited_at` BIGINT(20) NULL DEFAULT NULL,
	`deleted` TINYINT(1) NOT NULL DEFAULT 0,
	`reply_to` INT(11) NULL DEFAULT NULL,
	`forwarded` TINYINT(1) NOT NULL DEFAULT 0,
	`expires_at` BIGINT(20) NULL DEFAULT NULL,
	PRIMARY KEY (`id`),
	KEY `conversation` (`conversation_id`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_profiles` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`app` VARCHAR(20) NOT NULL,
	`account_id` INT(11) NOT NULL,
	`handle` VARCHAR(20) NOT NULL,
	`display_name` VARCHAR(40) NOT NULL,
	`bio` VARCHAR(160) NULL DEFAULT NULL,
	`avatar_url` VARCHAR(255) NULL DEFAULT NULL,
	`banner_url` VARCHAR(255) NULL DEFAULT NULL,
	`location` VARCHAR(40) NULL DEFAULT NULL,
	`verified` TINYINT(1) NOT NULL DEFAULT 0,
	`premium_until` BIGINT(20) NULL DEFAULT NULL,
	`premium_admin` TINYINT(1) NOT NULL DEFAULT 0,
	`premium_since` BIGINT(20) NULL DEFAULT NULL,
	`premium_auto` TINYINT(1) NOT NULL DEFAULT 0,
	`premium_citizenid` VARCHAR(60) NULL DEFAULT NULL,
	`premium_lifetime` TINYINT(1) NOT NULL DEFAULT 0,
	`verified_admin` TINYINT(1) NOT NULL DEFAULT 0,
	`verified_until` BIGINT(20) NULL DEFAULT NULL,
	`verified_since` BIGINT(20) NULL DEFAULT NULL,
	`verified_auto` TINYINT(1) NOT NULL DEFAULT 0,
	`verified_citizenid` VARCHAR(60) NULL DEFAULT NULL,
	`verified_lifetime` TINYINT(1) NOT NULL DEFAULT 0,
	`badge_government` TINYINT(1) NOT NULL DEFAULT 0,
	`badge_business` TINYINT(1) NOT NULL DEFAULT 0,
	`badge_pref` VARCHAR(12) NULL DEFAULT NULL,
	`signed_out` TINYINT(1) NOT NULL DEFAULT 0,
	`password` VARCHAR(40) NULL DEFAULT NULL,
	`email` VARCHAR(80) NULL DEFAULT NULL,
	`posts_count` INT(11) NOT NULL DEFAULT 0,
	`followers_count` INT(11) NOT NULL DEFAULT 0,
	`following_count` INT(11) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `app_account` (`app`, `account_id`),
	UNIQUE KEY `app_handle` (`app`, `handle`),
	UNIQUE KEY `app_email` (`app`, `email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_posts` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`app` VARCHAR(20) NOT NULL,
	`profile_id` INT(11) NOT NULL,
	`kind` VARCHAR(8) NOT NULL DEFAULT 'post',
	`parent_id` INT(11) NULL DEFAULT NULL,
	`quote_id` INT(11) NULL DEFAULT NULL,
	`body` TEXT NULL DEFAULT NULL,
	`media` TEXT NULL DEFAULT NULL,
	`poll` TEXT NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	`edited_at` BIGINT(20) NULL DEFAULT NULL,
	`deleted` TINYINT(1) NOT NULL DEFAULT 0,
	`like_count` INT(11) NOT NULL DEFAULT 0,
	`reply_count` INT(11) NOT NULL DEFAULT 0,
	`repost_count` INT(11) NOT NULL DEFAULT 0,
	`quote_count` INT(11) NOT NULL DEFAULT 0,
	`view_count` INT(11) NOT NULL DEFAULT 0,
	`bookmark_count` INT(11) NOT NULL DEFAULT 0,
	`edit_count` INT(11) NOT NULL DEFAULT 0,
	PRIMARY KEY (`id`),
	KEY `app_profile` (`app`, `profile_id`, `created_at`),
	KEY `app_created` (`app`, `created_at`),
	KEY `app_parent` (`app`, `parent_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_follows` (
	`app` VARCHAR(20) NOT NULL,
	`follower_id` INT(11) NOT NULL,
	`followee_id` INT(11) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`app`, `follower_id`, `followee_id`),
	KEY `app_followee` (`app`, `followee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_hashtags` (
	`app` VARCHAR(20) NOT NULL,
	`tag` VARCHAR(40) NOT NULL,
	`post_id` INT(11) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`app`, `tag`, `post_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_mentions` (
	`app` VARCHAR(20) NOT NULL,
	`post_id` INT(11) NOT NULL,
	`profile_id` INT(11) NOT NULL,
	PRIMARY KEY (`app`, `post_id`, `profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_reactions` (
	`app` VARCHAR(20) NOT NULL,
	`post_id` INT(11) NOT NULL,
	`profile_id` INT(11) NOT NULL,
	`kind` VARCHAR(8) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`app`, `post_id`, `profile_id`, `kind`),
	KEY `app_profile_kind` (`app`, `profile_id`, `kind`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_poll_votes` (
	`app` VARCHAR(20) NOT NULL,
	`post_id` INT(11) NOT NULL,
	`profile_id` INT(11) NOT NULL,
	`choice` TINYINT(4) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`app`, `post_id`, `profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_views` (
	`app` VARCHAR(20) NOT NULL,
	`post_id` INT(11) NOT NULL,
	`profile_id` INT(11) NOT NULL,
	PRIMARY KEY (`app`, `post_id`, `profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_notifications` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`app` VARCHAR(20) NOT NULL,
	`profile_id` INT(11) NOT NULL,
	`kind` VARCHAR(10) NOT NULL,
	`actor_id` INT(11) NOT NULL,
	`post_id` INT(11) NULL DEFAULT NULL,
	`seen` TINYINT(1) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `app_profile` (`app`, `profile_id`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_blocks` (
	`app` VARCHAR(20) NOT NULL,
	`blocker_id` INT(11) NOT NULL,
	`blocked_id` INT(11) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`app`, `blocker_id`, `blocked_id`),
	KEY `app_blocked` (`app`, `blocked_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_dm_requests` (
	`app` VARCHAR(20) NOT NULL,
	`owner_id` INT(11) NOT NULL,
	`other_id` INT(11) NOT NULL,
	`conversation_id` INT(11) NOT NULL,
	`status` VARCHAR(10) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`app`, `owner_id`, `other_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_reports` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`app` VARCHAR(20) NOT NULL,
	`reporter_id` INT(11) NOT NULL,
	`kind` VARCHAR(10) NOT NULL,
	`target_id` INT(11) NOT NULL,
	`reason` VARCHAR(20) NOT NULL,
	`note` VARCHAR(200) NULL DEFAULT NULL,
	`status` VARCHAR(10) NOT NULL DEFAULT 'open',
	`created_at` BIGINT(20) NOT NULL,
	`resolved_at` BIGINT(20) NULL DEFAULT NULL,
	`resolved_by` VARCHAR(60) NULL DEFAULT NULL,
	PRIMARY KEY (`id`),
	KEY `app_status` (`app`, `status`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_premium_log` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`app` VARCHAR(20) NOT NULL,
	`profile_id` INT(11) NOT NULL,
	`product` VARCHAR(12) NOT NULL DEFAULT 'premium',
	`kind` VARCHAR(10) NOT NULL,
	`amount` INT(11) NOT NULL DEFAULT 0,
	`at` BIGINT(20) NOT NULL,
	`by` VARCHAR(60) NULL DEFAULT NULL,
	PRIMARY KEY (`id`),
	KEY `app_profile` (`app`, `profile_id`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_bans` (
	`app` VARCHAR(20) NOT NULL,
	`profile_id` INT(11) NOT NULL,
	`reason` VARCHAR(200) NULL DEFAULT NULL,
	`banned_by` VARCHAR(60) NOT NULL,
	`banned_at` BIGINT(20) NOT NULL,
	`until` BIGINT(20) NULL DEFAULT NULL,
	PRIMARY KEY (`app`, `profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_logins` (
	`app` VARCHAR(20) NOT NULL,
	`account_id` INT(11) NOT NULL,
	`profile_id` INT(11) NOT NULL,
	`active` TINYINT(1) NOT NULL DEFAULT 0,
	`created_at` BIGINT(20) NOT NULL,
	`used_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`app`, `account_id`, `profile_id`),
	KEY `app_profile` (`app`, `profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_social_codes` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`app` VARCHAR(20) NOT NULL,
	`purpose` VARCHAR(16) NOT NULL,
	`address` VARCHAR(80) NOT NULL,
	`profile_id` INT(11) NULL DEFAULT NULL,
	`code` CHAR(6) NOT NULL,
	`tries` TINYINT(4) NOT NULL DEFAULT 0,
	`payload` LONGTEXT NULL DEFAULT NULL,
	`created_at` BIGINT(20) NOT NULL,
	`expires_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	KEY `addr` (`app`, `address`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tgiann_phone_message_reactions` (
	`message_id` INT(11) NOT NULL,
	`address` VARCHAR(80) NOT NULL,
	`emoji` VARCHAR(16) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`message_id`, `address`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
CREATE TABLE IF NOT EXISTS `tgiann_phone_lib_owners` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`owner_key` VARCHAR(80) NOT NULL,
	`created_at` BIGINT(20) NOT NULL,
	PRIMARY KEY (`id`),
	UNIQUE KEY `owner_key` (`owner_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
