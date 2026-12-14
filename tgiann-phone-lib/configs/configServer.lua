-- Server-only settings: this file is never sent to players

-- Relay of video calls (tgiann-phone calls and tgiann-phone-apps calls)
-- Players behind strict routers (symmetric NAT, CGNAT, some home ISPs) can not connect directly; a TURN relay carries their video.
---@type PhoneLibVideoRelayConfig
config.videoRelay = {
    -- "none"       = STUN only, free, works on open networks (black screens for some players)
    -- "cloudflare" = Cloudflare Realtime TURN (free up to 1000 GB/month), fill in cloudflare below
    -- "coturn"     = your own coturn server, fill in coturn below
    -- "custom"     = ready iceServers from any provider (Metered, Twilio...), pasted below
    type = "none",
    stun = { "stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302" }, -- Always added
    credentialTtl = 3600,                                                       -- Seconds a generated TURN credential stays valid (cloudflare / coturn)

    -- Cloudflare dashboard > Realtime > TURN Server > Create
    cloudflare = {
        turnKeyId = "", -- Turn Token ID
        apiToken = "",  -- API Token
    },

    -- coturn started with: lt-cred-mech, use-auth-secret, static-auth-secret=<this secret>
    coturn = {
        secret = "",
        urls = { -- Your coturn urls (domain or public ip)
            "turn:turn.example.com:3478?transport=udp",
            "turn:turn.example.com:3478?transport=tcp",
        },
    },

    custom = {
        iceServers = { -- Same shape as RTCPeerConnection iceServers
            -- { urls = { "turn:a.relay.metered.ca:80" }, username = "user", credential = "pass" },
        },
    },
}

-- Live broadcasts (streaming apps of tgiann-phone-apps)
-- Empty = peer to peer: the streamer's game sends the picture to every viewer, so each app caps its viewers (8 by default).
-- With a LiveKit server (livekit.io cloud or your own) the streamer sends once and any number of players can watch.
-- LiveKit Cloud: Project > Settings > Keys. Self hosted: the keys of your livekit.yaml.
config.liveKit = {
    url = "",       -- wss://your-project.livekit.cloud
    apiKey = "",    -- API key
    apiSecret = "", -- API secret, stays on the server
}
-- built from configServer.tlua by cfx-lua-ls
