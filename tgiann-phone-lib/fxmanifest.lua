fx_version "cerulean"
game "gta5"
lua54 "yes"
version '1.0.0'
author 'TGIANN'
description 'Shared services of tgiann-phone and tgiann-phone-apps: messaging, social core, money, video calls, the phone camera, the phone admin panel'

dependencies {
	"ox_lib",
	"oxmysql",
	"tgiann-core",
}

files {
	"maptiles/**",
	"adminPanel/**.lua",
	"data/settings.json",
}

-- Open source (GPL-3.0): no file is encrypted
escrow_ignore {
	"*.lua",
	"**/*.lua",
}

shared_scripts {
	"@ox_lib/init.lua",
	"@tgiann-core/shared/functions/export.lua",
	"configs/config.lua",
	"languages/*.lua",
	"shared/*.lua",
	"@tgiann-core/adminPanel/init.lua",
	"adminPanel/live.lua",
	"shared/admin/settings.lua",
	"shared/admin/define.lua",
}

client_scripts {
	"client/admin.lua",
	"client/camera.lua",
	"client/world.lua",
}

server_scripts {
	"@oxmysql/lib/MySQL.lua",
	"@tgiann-core/server/databaseCreator/main.lua",
	"configs/configServer.lua",
	"server/database.lua",
	"server/editable.lua",
	"server/utilty/*.lua",
	"server/owners.lua",
	"server/messenger/messenger.lua",
	"server/messenger/groups.lua",
	"server/messenger/handlers.lua",
	"server/social/app.lua",
	"server/social/profiles.lua",
	"server/social/follows.lua",
	"server/social/posts.lua",
	"server/social/reactions.lua",
	"server/social/polls.lua",
	"server/social/notifications.lua",
	"server/social/blocks.lua",
	"server/social/reports.lua",
	"server/social/discovery.lua",
	"server/social/plans.lua",
	"server/social/bans.lua",
	"server/social/profileRemoval.lua",
	"server/social/logins.lua",
	"server/social/authCodes.lua",
	"server/social/accounts.lua",
	"server/social/authFlow.lua",
	"server/admin/main.lua",
	"server/admin/social.lua",
	"server/social/autoModeration.lua",
	"server/video/hmac.js",
	"server/video/sessions.lua",
	"server/video/relay.lua",
	"server/video/live.lua",
	"server/exports.lua",
}
