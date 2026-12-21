---Call audio on the Mumble natives (tgiann-radio-v2 pattern). The server
---decides who hears whom and pushes two sets per phone:
---  send = players whose Mumble channels my voice must reach (call peers and
---         the bystanders of their speaker phones); pma-voice keeps those
---         channels in the voice target through the tgiann_phone module
---  hear = players I must hear at call volume with the phone effect, distance
---         does not matter (peers and their bystanders; as a bystander of a
---         speaker phone: the remote side)
---Mute = my send set is emptied (I still hear), hold = both sets emptied.
---Bystanders of a speaker phone get a holder on their hear entries: their
---voices go through the speaker submix whose left/right output follows the
---direction and distance of that phone.

local SPATIAL_TICK_MS = 100
local VOICE = "tgiann-voice"
local SPATIAL_EPSILON = 0.02

---@type table<number, PhoneVoiceHear>
local hearing = {}
---@type { call?: integer, speaker?: integer }
local submixes = {}
---speaker phone source the bystander voices come out of.
---@type number?
local spatialHolder = nil
local spatialThread = false
local lastLeft, lastRight = -1.0, -1.0
---players my voice reaches (the last send set).
---@type number[]
local sending = {}

local RADIO_FX_PARAMS = {
    freq_low = true,
    freq_hi = true,
    rm_mod_freq = true,
    rm_mix = true,
    fudge = true,
    o_freq_lo = true,
    o_freq_hi = true,
}

-- the band a turned off phone filter falls back to on a submix that already has the radio effect (sounds plain)
---@type table<string, number>
local OPEN_BAND = { freq_low = 20.0, freq_hi = 20000.0, rm_mix = 0.0, fudge = 0.0 }
---submixes the radio effect was put on.
---@type table<number, true>
local withFx = {}

---Puts the phone filter on a submix (again after a panel edit).
---@param id number
---@param fx? PhoneCallVoiceEffect
local function applyEffect(id, fx)
    local on = fx and fx.active ~= false
    if not on and not withFx[id] then return end
    if not withFx[id] then
        SetAudioSubmixEffectRadioFx(id, 0)
        SetAudioSubmixEffectParamInt(id, 0, joaat("default"), 1)
        withFx[id] = true
    end
    ---@type table<string, any>
    local params = on and fx or OPEN_BAND
    for param, value in pairs(params) do
        if RADIO_FX_PARAMS[param] and type(value) == "number" then
            SetAudioSubmixEffectParamFloat(id, 0, joaat(param), value + 0.0)
        end
    end
end

---@param name string
---@param fx? PhoneCallVoiceEffect
---@return integer
local function createSubmix(name, fx)
    local id = CreateAudioSubmix(name)
    applyEffect(id, fx)
    SetAudioSubmixOutputVolumes(id, 0, 1.0, 1.0, 0.0, 0.0, 1.0, 1.0)
    AddAudioSubmixOutput(id, 0)
    return id
end

---Phone band on the speaker submix: the call effect with the loudspeaker overrides on top.
---@return PhoneCallVoiceEffect?
local function speakerEffect()
    local voice = config.calls.voice
    local base = voice.effect
    local settings = voice.speakerSettings
    if not base or base.active == false or settings.effect == false then return nil end
    ---@type table<string, any>
    local fx = {}
    ---@type table<string, any>
    local baseParams = base
    for param, value in pairs(baseParams) do fx[param] = value end
    for param, value in pairs(settings.effectOverride or {}) do fx[param] = value end
    return fx
end

CreateThread(function()
    submixes.call = createSubmix("tgiann-phone-call", config.calls.voice.effect)
    submixes.speaker = createSubmix("tgiann-phone-speaker", speakerEffect())
end)

-- a filter edit in the panel (Calls) is heard at once
AdminPanel.OnChange("calls", nil, function()
    if not submixes.call then return end
    applyEffect(submixes.call, config.calls.voice.effect)
    applyEffect(submixes.speaker, speakerEffect())
end)

---Left/right output of the speaker phone for this listener: distance falloff,
---then a balance pan from the camera heading towards the phone.
---Returns `left`, `right`.
---@param holder number
---@return number, number
local function spatialVolumes(holder)
    local voice = config.calls.voice
    local settings = voice.speakerSettings
    local player = GetPlayerFromServerId(holder)
    if player == -1 then return settings.edgeVolume, settings.edgeVolume end
    local target = GetEntityCoords(GetPlayerPed(player))
    local dist = #(GetEntityCoords(cache.ped) - target)
    local gain = 1.0
    if dist > settings.fullVolumeDistance then
        local span = math.max(0.01, voice.speakerRadius - settings.fullVolumeDistance)
        local t = math.min(1.0, (dist - settings.fullVolumeDistance) / span)
        gain = 1.0 + (settings.edgeVolume - 1.0) * t
    end
    local cam = GetFinalRenderedCamCoord()
    local yaw = math.rad(GetFinalRenderedCamRot(2).z)
    local dx, dy = target.x - cam.x, target.y - cam.y
    local len = math.sqrt(dx * dx + dy * dy)
    local pan = 0.0
    if len > 0.05 then pan = (dx * math.cos(yaw) + dy * math.sin(yaw)) / len * settings.panStrength end
    local angle = (pan + 1.0) * math.pi / 4
    local left = math.min(1.0, math.cos(angle) * math.sqrt(2)) * gain
    local right = math.min(1.0, math.sin(angle) * math.sqrt(2)) * gain
    return left, right
end

---@param left number
---@param right number
local function setSpatialVolumes(left, right)
    if not submixes.speaker then return end
    if math.abs(left - lastLeft) < SPATIAL_EPSILON and math.abs(right - lastRight) < SPATIAL_EPSILON then return end
    lastLeft, lastRight = left, right
    local center = math.min(left, right)
    SetAudioSubmixOutputVolumes(submixes.speaker, 0, left + 0.0, right + 0.0, 0.0, 0.0, center + 0.0, center + 0.0)
end

local function startSpatial()
    if spatialThread then return end
    spatialThread = true
    CreateThread(function()
        while spatialHolder do
            setSpatialVolumes(spatialVolumes(spatialHolder))
            Wait(SPATIAL_TICK_MS)
        end
        spatialThread = false
    end)
end

---@param source number
local function resetHearing(source)
    MumbleSetVolumeOverrideByServerId(source, -1.0)
    MumbleSetSubmixForServerId(source, -1)
end

---@param data { send?: number[], hear?: table<number, PhoneVoiceHear> }
local function applyVoice(data)
    ---@type table<number, PhoneVoiceHear>
    local newHearing = {}
    local holder = nil
    for source, entry in pairs(data.hear or {}) do
        newHearing[tonumber(source)] = entry
        if entry.submix == "speaker" and entry.holder then holder = tonumber(entry.holder) end
    end
    for source in pairs(hearing) do
        if not newHearing[source] then resetHearing(source) end
    end
    spatialHolder = holder
    if holder then
        lastLeft, lastRight = -1.0, -1.0
        setSpatialVolumes(spatialVolumes(holder))
        startSpatial()
    end
    for source, entry in pairs(newHearing) do
        MumbleSetVolumeOverrideByServerId(source, entry.volume + 0.0)
        MumbleSetSubmixForServerId(source, submixes[entry.submix] or -1)
    end
    hearing = newHearing

    sending = data.send or {}
    if GetResourceState(VOICE) == "started" then
        exports[VOICE]:setVoiceTargets(sending)
        return
    end
    ---@type table<number, boolean>
    local targets = {}
    for _, source in ipairs(sending) do
        targets[source] = true
    end
    -- pma-voice re-adds these channels to the voice target on every refresh
    TriggerEvent("tgiann-phone:voiceTargets", targets)
end

-- tgiann-voice drops a script's targets when it stops: a new run gets the current set again
AddEventHandler("onClientResourceStart", function(resource)
    if resource == VOICE and #sending > 0 then exports[VOICE]:setVoiceTargets(sending) end
end)

RegisterNetEvent("tgiann-phone:voiceSync")
AddEventHandler("tgiann-phone:voiceSync", function(data)
    if type(data) ~= "table" then return end
    applyVoice(data)
end)

AddEventHandler("onResourceStop", function(resource)
    if resource ~= cache.resource then return end
    applyVoice({})
end)
