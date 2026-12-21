---Show phone nearby (TGI Panel): while it is on, every player standing next to the owner sees the owner's
---phone live. The owner's phone page records its DOM changes and this file relays them to whoever stands close
---enough; nobody has to ask or accept.

local CHECK_MS = 1000
---Batches bigger than this travel as latent events (bytes per second below).
local LATENT_FROM = 8000
local LATENT_BPS = 256000
local BATCH_MAX = 2000000

---@type table<number, { viewers: table<number, true> }>
local shares = {}

---@param owner number
local function tellOwner(owner)
    local share = shares[owner]
    ---@type number[]
    local viewers = {}
    for viewer in pairs(share and share.viewers or {}) do viewers[#viewers + 1] = viewer end
    TriggerClientEvent("tgiann-phone:screenShareState", owner, { on = share ~= nil, viewers = viewers })
end

---@param owner number
local function stop(owner)
    local share = shares[owner]
    if not share then return end
    DebugLog(("[screenShare] server: %d stopped sharing"):format(owner))
    shares[owner] = nil
    for viewer in pairs(share.viewers) do
        TriggerClientEvent("tgiann-phone:screenShareView", viewer, { owner = owner, on = false })
    end
    tellOwner(owner)
end

---Players close to the owner right now (ready phone sessions, capped).
---@param owner number
---@return table<number, true>?
local function nearbyOf(owner)
    local ped = GetPlayerPed(owner)
    if ped == 0 then return nil end
    ---@type table<number, boolean>
    local near, count = {}, 0
    local settings = config.showPhoneNearby
    for _, player in ipairs(lib.getNearbyPlayers(GetEntityCoords(ped), settings.range)) do
        local id = player.id
        if id ~= owner and count < settings.maxViewers and Sessions.getReady(id) then
            near[id] = true
            count += 1
        end
    end
    return near
end

---@param owner number
---@param share { viewers: table<number, true> }
local function refresh(owner, share)
    local near = nearbyOf(owner)
    if not near then
        stop(owner)
        return
    end
    local changed = false
    for viewer in pairs(share.viewers) do
        if not near[viewer] then
            changed = true
            TriggerClientEvent("tgiann-phone:screenShareView", viewer, { owner = owner, on = false })
        end
    end
    ---@type string?, string?
    local name, frame
    for viewer in pairs(near) do
        if not share.viewers[viewer] then
            changed = true
            local session = Sessions.get(owner)
            name = name or (session and session:getDisplayName()) or GetPlayerName(owner)
            frame = frame or (session and session.account and session.account.settings.frameColor) or ""
            TriggerClientEvent("tgiann-phone:screenShareView", viewer, { owner = owner, on = true, name = name, frame = frame })
        end
    end
    if not changed then return end
    share.viewers = near
    ---@type number[]
    local list = {}
    for viewer in pairs(near) do list[#list + 1] = viewer end
    DebugLog(("[screenShare] server: viewers of %d now [%s]"):format(owner, table.concat(list, ", ")))
    tellOwner(owner)
end

lib.callback.register("tgiann-phone:screenShare",
    ---@param on any
    ---@return PhoneOkResult
    function(source, on)
        if not config.showPhoneNearby.active or not Sessions.getReady(source) then
            DebugLog(("[screenShare] server: %d refused (active %s, phone ready %s)"):format(source, tostring(config.showPhoneNearby.active), tostring(Sessions.getReady(source) ~= nil)))
            return { ok = false }
        end
        DebugLog(("[screenShare] server: %d share %s"):format(source, on == true and "on" or "off"))
        if on ~= true then
            stop(source)
            return { ok = true }
        end
        if not shares[source] then shares[source] = { viewers = {} } end
        tellOwner(source)
        return { ok = true }
    end)

---A batch of the owner's screen changes, passed on to every viewer as it came.
---@param src number
---@param batch any
local function relay(src, batch)
    local share = shares[src]
    if not share or type(batch) ~= "table" or type(batch.data) ~= "string" then
        DebugLog(("[screenShare] server: batch from %d dropped (sharing %s)"):format(src, tostring(share ~= nil)))
        return
    end
    if #batch.data > BATCH_MAX then
        DebugLog(("[screenShare] server: batch %s from %d dropped, %d bytes is over the %d limit"):format(tostring(batch.seq), src, #batch.data, BATCH_MAX))
        return
    end
    local payload = { owner = src, seq = tonumber(batch.seq) or 0, data = batch.data, packed = batch.packed == true, full = batch.full == true }
    local latent = #batch.data > LATENT_FROM
    if payload.full then DebugLog(("[screenShare] server: full snapshot seq %d from %d, %d bytes, latent %s"):format(payload.seq, src, #batch.data, tostring(latent))) end
    for viewer in pairs(share.viewers) do
        if latent then
            TriggerLatentClientEvent("tgiann-phone:screenEvents", viewer, LATENT_BPS, payload)
        else
            TriggerClientEvent("tgiann-phone:screenEvents", viewer, payload)
        end
    end
end

RegisterNetEvent("tgiann-phone:screenEvents",
    ---@param batch any
    function(batch) relay(source, batch) end)

CreateThread(function()
    while true do
        Wait(CHECK_MS)
        for owner, share in pairs(shares) do refresh(owner, share) end
    end
end)

-- turned off in the admin panel: every running share ends
AdminPanel.OnApplied("phone",
    ---@param patch AdminPanelPatch
    function(patch)
        if patch.section ~= "showPhoneNearby" or config.showPhoneNearby.active then return end
        ---@type number[]
        local owners = {}
        for owner in pairs(shares) do owners[#owners + 1] = owner end
        for _, owner in ipairs(owners) do stop(owner) end
    end)

AddEventHandler("playerDropped", function()
    local src = source
    stop(src)
    for owner, share in pairs(shares) do
        if share.viewers[src] then
            share.viewers[src] = nil
            tellOwner(owner)
        end
    end
end)
