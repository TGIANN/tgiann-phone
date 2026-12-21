---Hand props of phone animations: removed when their owner drops or the resource stops.

---@param model string|number
---@return number
local function modelKey(model)
    local hash = type(model) == "string" and joaat(model) or model
    return hash % 0x100000000
end

---every phone model a hand prop was made of since the start (kept after a panel edit,
---so props made before it are still cleaned up)
---@type table<number, boolean>
local propModels = {}

-- the selfie stick parts the phone hangs on (client/animations.lua)
local STICK_MODELS = { "tgiann_selfie_stick", "tgiann_selfie_stick_t2", "tgiann_selfie_stick_t3", "tgiann_selfie_stick_t4" }
local MAX_PROPS = 1 + #STICK_MODELS

local function addModels()
    for _, model in ipairs(STICK_MODELS) do
        propModels[modelKey(model)] = true
    end
    local prop = config.animations.prop
    propModels[modelKey(prop.model)] = true
    propModels[modelKey(prop.openModel)] = true
    for _, row in ipairs(prop.itemModels or {}) do
        propModels[modelKey(row.model)] = true
    end
end
addModels()
AdminPanel.OnReady(addModels)
AdminPanel.OnApplied("animations", addModels)

---source -> net ids of the phone prop (and the selfie stick it hangs on).
---@type table<number, number[]>
local props = {}

---Returns `entity` (a phone prop this player made).
---@param netId number
---@param source number
---@return number?
local function ownProp(netId, source)
    local entity = NetworkGetEntityFromNetworkId(netId)
    if entity == 0 or not DoesEntityExist(entity) then return nil end
    if not propModels[modelKey(GetEntityModel(entity))] or NetworkGetFirstEntityOwner(entity) ~= source then return nil end
    return entity
end

---@param source number
local function deleteProp(source)
    local netIds = props[source]
    props[source] = nil
    if not netIds then return end
    for _, netId in ipairs(netIds) do
        local entity = ownProp(netId, source)
        if entity then DeleteEntity(entity) end
    end
end

RegisterNetEvent("tgiann-phone:animProp",
    ---@param list any
    function(list)
        local source = source
        if type(list) ~= "table" then
            props[source] = nil
            return
        end
        local netIds = {}
        for i = 1, math.min(#list, MAX_PROPS) do
            if math.type(list[i]) ~= "integer" or list[i] <= 0 or list[i] >= 65536 then return end
            netIds[i] = list[i]
        end
        if #netIds == 0 then
            props[source] = nil
            return
        end
        local known = props[source]
        if known and #known == #netIds and table.concat(known, ",") == table.concat(netIds, ",") then return end
        -- the client only names the ids, often before the entities reach the server: deleteProp checks each one with
        -- ownProp when it deletes, so someone else's entity is never touched
        props[source] = netIds
    end)

AddEventHandler("playerDropped", function()
    deleteProp(source)
end)

AddEventHandler("onResourceStop", function(resourceName)
    if resourceName ~= cache.resource then return end
    for source in pairs(props) do
        deleteProp(source)
    end
end)
