-- Calls: ringing, call sounds, call audio, voicemail, recording and video calls are set in the admin panel
-- (/phoneadmin, Calls): data/calls.json. Job lines (911, 311...): /phoneadmin, Job lines (data/fixedLines.json).
-- Relay servers (TURN) for video calls of players behind strict routers: tgiann-phone-lib/configs/configServer.lua
config.calls = {
    -- Keys and commands that answer the phone without touching the screen (players can change the keys in
    -- GTA Settings > Key Bindings > FiveM). Registered when the resource starts
    keys = {
        accept = { key = "RETURN", command = "phoneaccept" },  -- Answers an incoming call
        decline = { key = "BACK", command = "phonedecline" },  -- Declines an incoming call, hangs up an ongoing one
    },
}
-- built from configCalls.tlua by cfx-lua-ls
