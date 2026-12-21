fx_version "cerulean"
games { "gta5", "gta5enhanced" }
lua54 "yes"
version '1.2.2'
author 'TGIANN'
description 'Shared services of tgiann-phone and tgiann-phone-apps: messaging, social core, money, video calls, the phone camera, the phone admin panel'

dependencies {
	"ox_lib",
	"oxmysql",
	"tgiann-lib",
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
	"@tgiann-lib/init.lua",
	"@tgiann-lib/lib/resources.lua",
	"@tgiann-lib/shared/functions/export.lua",
	"configs/config.lua",
	"languages/*.lua",
	"@tgiann-lib/lib/lang.lua",
	"shared/adminTexts.lua",
	"shared/lang.lua",
	"shared/tgiannBank.lua",
	"shared/type.lua",
	"@tgiann-lib/adminPanel/init.lua",
	"adminPanel/live.lua",
	"shared/admin/settings.lua",
	"shared/admin/define.lua",
}

client_scripts {
	"@tgiann-lib/lib/events.lua",
	"client/camera.lua",
	"client/admin.lua",
	"client/world.lua",
}

server_scripts {
	"@oxmysql/lib/MySQL.lua",
	"@tgiann-lib/server/databaseCreator/main.lua",
	"configs/configServer.lua",
	"server/database.lua",
	"server/editable.lua",
	"server/utilty/money.lua",
	"server/utilty/text.lua",
	"server/owners.lua",
	"server/messenger/messenger.lua",
	"server/messenger/groups.lua",
	"server/messenger/handlers.lua",
	"server/admin/main.lua",
	"server/video/hmac.js",
	"server/video/sessions.lua",
	"server/video/relay.lua",
	"server/video/live.lua",
	"server/social/app.lua",
	"server/social/plans.lua",
	"server/social/bans.lua",
	"server/social/profileRemoval.lua",
	"server/social/profiles.lua",
	"server/social/logins.lua",
	"server/social/authCodes.lua",
	"server/social/accounts.lua",
	"server/social/authFlow.lua",
	"server/social/follows.lua",
	"server/social/blocks.lua",
	"server/social/posts.lua",
	"server/social/reactions.lua",
	"server/social/polls.lua",
	"server/social/notifications.lua",
	"server/social/discovery.lua",
	"server/social/reports.lua",
	"server/social/autoModeration.lua",
	"server/admin/social.lua",
	"server/exports.lua",
}
