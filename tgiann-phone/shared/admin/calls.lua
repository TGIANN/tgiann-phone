-- Calls in the admin panel (data/calls.json, every player reads it): ringing, call sounds, call audio, voicemail,
-- call recording and video calls. The sections are config.calls / config.videoCalls (shared/admin/live.lua);
-- config.calls.keys stays in configs/apps/configCalls.lua (key binds are registered once at start).

local BOOL = { type = "bool" }
local VOLUME = { type = "number", min = 0, max = 1 }
local BITRATE = { type = "number", min = 6000, max = 128000, integer = true }
local HZ = { type = "number", min = 20, max = 20000 }
local SOUND_FILE = { type = "name", max = 64, pattern = "^[%w_%-]+%.ogg$", err = "UI_ADMIN_ERR_SOUND_FILE" }

-- sound effects with a file of sounds/ (the ringtone itself is the player's pick)
local SOUNDS = { "ringback", "connect", "ended", "busy", "operatorBusy", "operatorUnavailable", "voicemailGreeting", "voicemailBeep" }

---@type table<string, { type: string, fields: table<string, table> }>
local soundFields = { ringtone = { type = "object", fields = { active = BOOL, volume = VOLUME } } }
for _, name in ipairs(SOUNDS) do
    soundFields[name] = { type = "object", fields = { active = BOOL, file = SOUND_FILE, volume = VOLUME } }
end

PhoneAdmin.files.calls = {
    kind = "settings",
    path = "data/calls.json",
    sync = "all",
    defaults = {
        calls = {
            ringSeconds = 60,
            maxParticipants = 32,
            summaryNotification = true,
            sounds = {
                ringtone = { active = true, volume = 1.0 },
                ringback = { active = true, file = "ringback.ogg", volume = 0.6 },
                connect = { active = true, file = "call_connect.ogg", volume = 0.5 },
                ended = { active = true, file = "call_end.ogg", volume = 0.5 },
                busy = { active = true, file = "busy.ogg", volume = 0.6 },
                operatorBusy = { active = true, file = "operator_busy.ogg", volume = 0.7 },
                operatorUnavailable = { active = true, file = "operator_unavailable.ogg", volume = 0.7 },
                voicemailGreeting = { active = true, file = "operator_voicemail.ogg", volume = 0.7 },
                voicemailBeep = { active = true, file = "voicemail_beep.ogg", volume = 0.6 },
            },
            voice = {
                callVolume = 1.0,
                speakerRadius = 3.0,
                speakerVolume = 0.6,
                speakerBidirectional = true,
                speakerSettings = {
                    fullVolumeDistance = 1.0,
                    edgeVolume = 0.25,
                    panStrength = 0.7,
                    effect = true,
                    effectOverride = { freq_low = 400.0, freq_hi = 3000.0 },
                },
                effect = { active = true, freq_low = 300.0, freq_hi = 3400.0, rm_mix = 0.0, fudge = 0.0 },
            },
            voicemail = { active = true, maxSeconds = 60, bitrate = 24000 },
            recording = { active = true, notifyOthers = true, radius = 4.0, bitrate = 24000 },
        },
        videoCalls = {
            active = true,
            maxParticipants = 4,
            effects = { active = true, fps = 10 },
            quality = { width = 640, height = 360, fps = 20, maxBitrate = 800000 },
        },
    },
    sections = {
        calls = { type = "object", fields = {
            ringSeconds = { type = "number", min = 10, max = 300, integer = true },
            maxParticipants = { type = "number", min = 2, max = 64, integer = true },
            summaryNotification = BOOL,
            sounds = { type = "object", fields = soundFields },
            voice = { type = "object", fields = {
                callVolume = VOLUME,
                speakerRadius = { type = "number", min = 0.5, max = 15 },
                speakerVolume = VOLUME,
                speakerBidirectional = BOOL,
                speakerSettings = { type = "object", fields = {
                    fullVolumeDistance = { type = "number", min = 0, max = 15 },
                    edgeVolume = VOLUME,
                    panStrength = VOLUME,
                    effect = BOOL,
                    effectOverride = { type = "object", fields = { freq_low = HZ, freq_hi = HZ }, lte = { { "freq_low", "freq_hi", "UI_ADMIN_CALLS_ERR_BAND" } } },
                } },
                effect = { type = "object", fields = {
                    active = BOOL,
                    freq_low = HZ,
                    freq_hi = HZ,
                    rm_mix = VOLUME,
                    fudge = VOLUME,
                }, lte = { { "freq_low", "freq_hi", "UI_ADMIN_CALLS_ERR_BAND" } } },
            } },
            voicemail = { type = "object", fields = {
                active = BOOL,
                maxSeconds = { type = "number", min = 5, max = 300, integer = true },
                bitrate = BITRATE,
            } },
            recording = { type = "object", fields = {
                active = BOOL,
                notifyOthers = BOOL,
                radius = { type = "number", min = 0.5, max = 30 },
                bitrate = BITRATE,
            } },
        } },
        videoCalls = { type = "object", fields = {
            active = BOOL,
            maxParticipants = { type = "number", min = 2, max = 8, integer = true },
            effects = { type = "object", fields = { active = BOOL, fps = { type = "number", min = 1, max = 30, integer = true } } },
            quality = { type = "object", fields = {
                width = { type = "number", min = 160, max = 1920, integer = true },
                height = { type = "number", min = 90, max = 1080, integer = true },
                fps = { type = "number", min = 5, max = 30, integer = true },
                maxBitrate = { type = "number", min = 100000, max = 4000000, integer = true },
            } },
        } },
    },
}

AdminLive.live("calls")

---@param path string
---@param label string
---@param hint? string
---@param showIf? table
---@return table
local function volume(path, label, hint, showIf)
    return { widget = "number", path = path, min = 0, max = 1, step = 0.05, decimals = 2, label = label, hint = hint, showIf = showIf }
end

---@param path string
---@param label string
---@param showIf? table
---@return table
local function hz(path, label, showIf)
    return { widget = "number", path = path, min = 20, max = 20000, step = 50, decimals = 0, unit = "Hz", label = label, showIf = showIf }
end

---@param path string
---@param showIf? table
---@return table
local function bitrate(path, showIf)
    return { widget = "number", path = path, min = 6000, max = 128000, step = 1000, integer = true, unit = "bps", label = "UI_ADMIN_CALLS_BITRATE", hint = "UI_ADMIN_CALLS_BITRATE_HINT", showIf = showIf }
end

---@return table[]
local function soundCardFields()
    local fields = {
        { widget = "switch", path = "calls.sounds.ringtone.active", label = "UI_ADMIN_CALLS_SOUND_RINGTONE", hint = "UI_ADMIN_CALLS_SOUND_RINGTONE_HINT" },
        volume("calls.sounds.ringtone.volume", "UI_ADMIN_CALLS_SOUND_VOLUME", "UI_ADMIN_CALLS_SOUND_VOLUME_HINT", { path = "calls.sounds.ringtone.active", equals = true }),
    }
    for _, name in ipairs(SOUNDS) do
        local at = "calls.sounds." .. name
        local on = { path = at .. ".active", equals = true }
        fields[#fields + 1] = { widget = "switch", path = at .. ".active", label = "UI_ADMIN_CALLS_SOUND_" .. name:upper(), hint = "UI_ADMIN_CALLS_SOUND_" .. name:upper() .. "_HINT" }
        fields[#fields + 1] = { widget = "text", path = at .. ".file", max = 64, mono = true, label = "UI_ADMIN_CALLS_SOUND_FILE", hint = "UI_ADMIN_CALLS_SOUND_FILE_HINT", showIf = on }
        fields[#fields + 1] = volume(at .. ".volume", "UI_ADMIN_CALLS_SOUND_VOLUME", "UI_ADMIN_CALLS_SOUND_VOLUME_HINT", on)
    end
    return fields
end

local EFFECT_ON = { path = "calls.voice.effect.active", equals = true }
local SPEAKER_FX_ON = { path = "calls.voice.speakerSettings.effect", equals = true }
local VOICEMAIL_ON = { path = "calls.voicemail.active", equals = true }
local RECORDING_ON = { path = "calls.recording.active", equals = true }
local VIDEO_ON = { path = "videoCalls.active", equals = true }
local FACE_ON = { path = "videoCalls.effects.active", equals = true }

PhoneAdmin.tab(7, {
    id = "calls",
    file = "calls",
    icon = "radio",
    label = "UI_ADMIN_MODULE_CALLS",
    desc = "UI_ADMIN_MODULE_CALLS_DESC",
    groups = {
        { id = "ringing", icon = "bell", label = "UI_ADMIN_CALLS_GROUP_RINGING" },
        { id = "sounds", icon = "music", label = "UI_ADMIN_CALLS_GROUP_SOUNDS" },
        { id = "audio", icon = "volume-high", label = "UI_ADMIN_CALLS_GROUP_AUDIO" },
        { id = "voicemail", icon = "inbox", label = "UI_ADMIN_CALLS_GROUP_VOICEMAIL" },
        { id = "video", icon = "video", label = "UI_ADMIN_CALLS_GROUP_VIDEO" },
    },
    cards = {
        { group = "ringing", icon = "bell", title = "UI_ADMIN_CALLS_RINGING", desc = "UI_ADMIN_CALLS_RINGING_DESC", fields = {
            { widget = "number", path = "calls.ringSeconds", min = 10, max = 300, integer = true, unit = "UI_ADMIN_UNIT_SECONDS", label = "UI_ADMIN_CALLS_RING_SECONDS", hint = "UI_ADMIN_CALLS_RING_SECONDS_HINT" },
            { widget = "number", path = "calls.maxParticipants", min = 2, max = 64, integer = true, label = "UI_ADMIN_CALLS_MAX_PARTICIPANTS", hint = "UI_ADMIN_CALLS_MAX_PARTICIPANTS_HINT" },
            { widget = "switch", path = "calls.summaryNotification", label = "UI_ADMIN_CALLS_SUMMARY", hint = "UI_ADMIN_CALLS_SUMMARY_HINT" },
        } },

        { group = "sounds", icon = "music", title = "UI_ADMIN_CALLS_SOUNDS", desc = "UI_ADMIN_CALLS_SOUNDS_DESC", fields = soundCardFields() },

        { group = "audio", icon = "volume-high", title = "UI_ADMIN_CALLS_AUDIO", desc = "UI_ADMIN_CALLS_AUDIO_DESC", fields = {
            volume("calls.voice.callVolume", "UI_ADMIN_CALLS_CALL_VOLUME", "UI_ADMIN_CALLS_CALL_VOLUME_HINT"),
        } },
        { group = "audio", icon = "sliders", title = "UI_ADMIN_CALLS_EFFECT", desc = "UI_ADMIN_CALLS_EFFECT_DESC", fields = {
            { widget = "switch", path = "calls.voice.effect.active", label = "UI_ADMIN_CALLS_EFFECT_ACTIVE", hint = "UI_ADMIN_CALLS_EFFECT_ACTIVE_HINT" },
            hz("calls.voice.effect.freq_low", "UI_ADMIN_CALLS_FREQ_LOW", EFFECT_ON),
            hz("calls.voice.effect.freq_hi", "UI_ADMIN_CALLS_FREQ_HI", EFFECT_ON),
            volume("calls.voice.effect.rm_mix", "UI_ADMIN_CALLS_RM_MIX", "UI_ADMIN_CALLS_RM_MIX_HINT", EFFECT_ON),
            volume("calls.voice.effect.fudge", "UI_ADMIN_CALLS_FUDGE", "UI_ADMIN_CALLS_FUDGE_HINT", EFFECT_ON),
        } },
        { group = "audio", icon = "volume-high", title = "UI_ADMIN_CALLS_SPEAKER", desc = "UI_ADMIN_CALLS_SPEAKER_DESC", fields = {
            PhoneAdmin.ring("calls.voice.speakerRadius", "UI_ADMIN_CALLS_SPEAKER_RADIUS", "UI_ADMIN_CALLS_SPEAKER_RADIUS_HINT", 0.5, 15),
            volume("calls.voice.speakerVolume", "UI_ADMIN_CALLS_SPEAKER_VOLUME", "UI_ADMIN_CALLS_SPEAKER_VOLUME_HINT"),
            { widget = "switch", path = "calls.voice.speakerBidirectional", label = "UI_ADMIN_CALLS_SPEAKER_BOTH", hint = "UI_ADMIN_CALLS_SPEAKER_BOTH_HINT" },
            PhoneAdmin.ring("calls.voice.speakerSettings.fullVolumeDistance", "UI_ADMIN_CALLS_SPEAKER_FULL", "UI_ADMIN_CALLS_SPEAKER_FULL_HINT", 0, 15),
            volume("calls.voice.speakerSettings.edgeVolume", "UI_ADMIN_CALLS_SPEAKER_EDGE", "UI_ADMIN_CALLS_SPEAKER_EDGE_HINT"),
            volume("calls.voice.speakerSettings.panStrength", "UI_ADMIN_CALLS_SPEAKER_PAN", "UI_ADMIN_CALLS_SPEAKER_PAN_HINT"),
            { widget = "switch", path = "calls.voice.speakerSettings.effect", label = "UI_ADMIN_CALLS_SPEAKER_FX", hint = "UI_ADMIN_CALLS_SPEAKER_FX_HINT" },
            hz("calls.voice.speakerSettings.effectOverride.freq_low", "UI_ADMIN_CALLS_FREQ_LOW", SPEAKER_FX_ON),
            hz("calls.voice.speakerSettings.effectOverride.freq_hi", "UI_ADMIN_CALLS_FREQ_HI", SPEAKER_FX_ON),
        } },

        { group = "voicemail", icon = "inbox", title = "UI_ADMIN_CALLS_VOICEMAIL", desc = "UI_ADMIN_CALLS_VOICEMAIL_DESC", fields = {
            { widget = "switch", path = "calls.voicemail.active", label = "UI_ADMIN_CALLS_VOICEMAIL_ACTIVE", hint = "UI_ADMIN_CALLS_VOICE_LIB_HINT" },
            { widget = "number", path = "calls.voicemail.maxSeconds", min = 5, max = 300, integer = true, unit = "UI_ADMIN_UNIT_SECONDS", label = "UI_ADMIN_CALLS_VOICEMAIL_MAX", showIf = VOICEMAIL_ON },
            bitrate("calls.voicemail.bitrate", VOICEMAIL_ON),
        } },
        { group = "voicemail", icon = "record-vinyl", title = "UI_ADMIN_CALLS_RECORDING", desc = "UI_ADMIN_CALLS_RECORDING_DESC", fields = {
            { widget = "switch", path = "calls.recording.active", label = "UI_ADMIN_CALLS_RECORDING_ACTIVE", hint = "UI_ADMIN_CALLS_VOICE_LIB_HINT" },
            { widget = "switch", path = "calls.recording.notifyOthers", label = "UI_ADMIN_CALLS_RECORDING_NOTIFY", hint = "UI_ADMIN_CALLS_RECORDING_NOTIFY_HINT", showIf = RECORDING_ON },
            PhoneAdmin.ring("calls.recording.radius", "UI_ADMIN_CALLS_RECORDING_RADIUS", "UI_ADMIN_CALLS_RECORDING_RADIUS_HINT", 0.5, 30, RECORDING_ON),
            bitrate("calls.recording.bitrate", RECORDING_ON),
        } },

        { group = "video", icon = "video", title = "UI_ADMIN_CALLS_VIDEO", desc = "UI_ADMIN_CALLS_VIDEO_DESC", fields = {
            { widget = "switch", path = "videoCalls.active", label = "UI_ADMIN_CALLS_VIDEO_ACTIVE" },
            { widget = "number", path = "videoCalls.maxParticipants", min = 2, max = 8, integer = true, label = "UI_ADMIN_CALLS_VIDEO_MAX", hint = "UI_ADMIN_CALLS_VIDEO_MAX_HINT", showIf = VIDEO_ON },
            { widget = "switch", path = "videoCalls.effects.active", label = "UI_ADMIN_CALLS_VIDEO_FACE", hint = "UI_ADMIN_CALLS_VIDEO_FACE_HINT", showIf = VIDEO_ON },
            { widget = "number", path = "videoCalls.effects.fps", min = 1, max = 30, integer = true, unit = "fps", label = "UI_ADMIN_CALLS_VIDEO_FACE_FPS", hint = "UI_ADMIN_CALLS_VIDEO_FACE_FPS_HINT", showIf = FACE_ON },
        } },
        { group = "video", icon = "film", title = "UI_ADMIN_CALLS_QUALITY", desc = "UI_ADMIN_CALLS_QUALITY_DESC", showIf = VIDEO_ON, fields = {
            { widget = "number", path = "videoCalls.quality.width", min = 160, max = 1920, integer = true, unit = "px", label = "UI_ADMIN_CALLS_QUALITY_WIDTH" },
            { widget = "number", path = "videoCalls.quality.height", min = 90, max = 1080, integer = true, unit = "px", label = "UI_ADMIN_CALLS_QUALITY_HEIGHT" },
            { widget = "number", path = "videoCalls.quality.fps", min = 5, max = 30, integer = true, unit = "fps", label = "UI_ADMIN_CALLS_QUALITY_FPS" },
            { widget = "number", path = "videoCalls.quality.maxBitrate", min = 100000, max = 4000000, step = 50000, integer = true, unit = "bps", label = "UI_ADMIN_CALLS_QUALITY_BITRATE", hint = "UI_ADMIN_CALLS_QUALITY_BITRATE_HINT" },
        } },
    },
})
