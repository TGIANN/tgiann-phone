Editable = {}

-- Who can open the phone admin panel (/phoneadmin). Adjust it to your own admin system.
local adminGroups = { admin = true, superadmin = true, god = true }

---@param src number
---@return boolean
function Editable.isAdmin(src)
    if config.framework == "aicore" then return IsPlayerAceAllowed(tostring(src), "ai.admin") or IsPlayerAceAllowed(tostring(src), "command") end
    if config.qbx or config.framework == "qb" then
        return IsPlayerAceAllowed(tostring(src), "command")
    end
    local xPlayer = tgiLib.getFrameworkPlayer(src)
    if not xPlayer then return false end
    return adminGroups[xPlayer.getGroup()] == true
end

-- Character search (admin panel citizen pickers, billing officials). Change the queries if your
-- framework stores characters in another table. Return at most 25 rows
---`query`: text typed by the admin.
---@param query string
---@return { id: string, name: string }[]
function Editable.searchCharacters(query)
    local rows = {}
    for i, character in ipairs(tgiLib.SearchCharacters(query, 25)) do rows[i] = { id = character.citizenId, name = character.name } end
    return rows
end

-- Names shown next to the citizen ids already saved in the admin panel (trusted citizens, officials)
---Returns `id` (-> name).
---@param ids string[]
---@return table<string, string>
function Editable.getCharacterNames(ids)
    return tgiLib.GetCharacterNames(ids)
end

-- Every job of the framework for the admin panel job pickers (billing jobs, business jobs)
---@return { name: string, label: string }[]
function Editable.getJobList()
    return tgiLib.GetJobList()
end
