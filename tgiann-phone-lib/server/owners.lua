---Stable numeric ids for string owners (citizen ids, phone numbers...). Social profiles and logins keep
---an INT account column: apps without a phone account (tgiann-phone-apps on any phone) use these ids.
local LibOwners = {}

---@type table<string, number>
local cache = {}

---Id of an owner key, created on first use.
---@param key string
---@return number?
function LibOwners.idOf(key)
    if type(key) ~= "string" or key == "" or #key > 80 then return nil end
    local cached = cache[key]
    if cached then return cached end
    local id = MySQL.scalar.await("SELECT id FROM tgiann_phone_lib_owners WHERE owner_key = ?", { key })
    if not id then
        MySQL.insert.await("INSERT IGNORE INTO tgiann_phone_lib_owners (owner_key, created_at) VALUES (?, ?)", { key, os.time() * 1000 })
        id = MySQL.scalar.await("SELECT id FROM tgiann_phone_lib_owners WHERE owner_key = ?", { key })
    end
    if id then cache[key] = id end
    return id
end

---Owner key of an id (nil when unknown).
---@param id number
---@return string?
function LibOwners.keyOf(id)
    for key, value in pairs(cache) do
        if value == id then return key end
    end
    local key = MySQL.scalar.await("SELECT owner_key FROM tgiann_phone_lib_owners WHERE id = ?", { id })
    if key then cache[key] = id end
    return key
end

exports("OwnerId", LibOwners.idOf)
exports("OwnerKey", LibOwners.keyOf)
