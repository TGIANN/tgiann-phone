local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone-lib/server/editable'] = __tlua_m; local Editable = {} __tlua_m.Editable = Editable;

-- Who can open the phone admin panel (/phoneadmin). Adjust it to your own admin system.
local adminGroups = { admin = true, superadmin = true, god = true }

function Editable.isAdmin(src)
    if config.framework == "aicore" then return IsPlayerAceAllowed(tostring(src), "ai.admin") or IsPlayerAceAllowed(tostring(src), "command") end
    if config.qbx or config.framework == "qb" then
        return IsPlayerAceAllowed(tostring(src), "command")
    end
    local xPlayer = tgiLib.getFrameworkPlayer(src)
    if not xPlayer then return false end
    ---@diagnostic disable-next-line: undefined-field
    return adminGroups[xPlayer.getGroup()] == true
end

-- Character search (admin panel citizen pickers, billing officials). Change the queries if your
-- framework stores characters in another table. Return at most 25 rows
---@param query string text typed by the admin
function Editable.searchCharacters(query)
    local rows = {}
    for i, character in ipairs(tgiLib.SearchCharacters(query, 25)) do rows[i] = { id = character.citizenId, name = character.name } end
    return rows
end

-- Names shown next to the citizen ids already saved in the admin panel (trusted citizens, officials)
---@return table<string, string> id -> name
function Editable.getCharacterNames(ids)
    return tgiLib.GetCharacterNames(ids)
end

-- Every job of the framework for the admin panel job pickers (billing jobs, business jobs)
function Editable.getJobList()
    return tgiLib.GetJobList()
end
-- built from editable.tlua by cfx-lua-ls
