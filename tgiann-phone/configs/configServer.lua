-- Server-only logs: where each one goes (Discord, Fivemanage, FiveM Stats) is chosen in tgiann-lib configs/logConfig.lua.
-- discord = webhook link ("" sends nothing to Discord)
---@type table<string, LogChannel>
config.logs = {
    kiwitterReports = { discord = "" }, -- Kiwitter reports (posts, accounts, messages)
}

-- Server-only Discord webhooks
---@type PhoneWebhooksConfig
config.webhooks = {
    -- Public showcase channel: new Kiwitter posts are shown here as post cards (leave empty to turn it off)
    kiwitterFeed = "",
}

-- Server-only GIPHY key for GIFs and stickers in Messages
-- ⚠️ WARNING: the key below is a FREE shared test key. GIPHY allows it only 100 requests per hour and every server that
-- uses this script without changing it shares that same limit, so GIFs can stop working at busy times.
-- Get your own free key at https://developers.giphy.com/dashboard and put it here for your server.
-- Empty = the GIF and Sticker buttons say they are turned off
config.giphy = {
    apiKey = "BMF7Zajaj9xpAqQUmDc1LJM00ydm0mIa",
    rating = "pg-13",          -- Highest content rating shown: "g", "pg", "pg-13" or "r"
    lang = "en",               -- Search language (two letter code)
    requestsPerHour = 80,      -- Most requests this server sends to GIPHY in an hour; past it players get saved results (a free key allows 100)
    searchCacheHours = 168,    -- A search answered once is reused this long (saved in the database, survives restarts)
    trendingCacheMinutes = 60, -- Trending GIFs / stickers are fetched again after this long
}
-- built from configServer.tlua by cfx-lua-ls
