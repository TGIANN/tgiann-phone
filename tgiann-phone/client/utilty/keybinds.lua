-- Key binds whose keys come from the admin panel. FiveM cannot remove a key mapping, so a changed key turns the old
-- bind off and registers a new one named after the key: its default key applies to every player, a player's own key
-- from the GTA settings stays with the old bind. The shipped key (the panel's default) keeps the bind's old name, so
-- while the panel keeps it, players keep the key they picked. Binds are made once the panel's values are loaded.

---id -> the bind in use.
---@type table<string, CKeybind>
local binds = {}
---bind name -> bind (going back to a key turns its old bind on again).
---@type table<string, CKeybind>
local created = {}
---@type (fun())[]
local binders = {}

---`id`: bind name with the shipped key ("tgiann_phone_toggle").
---`key`: the key (input mapper id, "F1"); nil / false = no bind (the feature is off).
---`shipped`: the key the script ships with: that key keeps the plain id as its name.
---@param id string
---@param key string|false|nil
---@param shipped string
---@param props { description: string, onPressed?: fun(), onReleased?: fun() }
function SetPhoneKeybind(id, key, shipped, props)
    local name = key and (key == shipped and id or ("%s_%s"):format(id, key)) or nil
    local current = binds[id]
    if current and current.name == name then return end
    -- a bind turned off while held never gets its release: let it go first (hold to look)
    if current and current.isPressed and current.onReleased then current:onReleased() end
    if current then current:disable(true) end
    binds[id] = nil
    if not name then return end

    local bind = created[name]
    if bind then
        bind:disable(false)
    else
        bind = lib.addKeybind({ name = name, description = props.description, defaultKey = key, onPressed = props.onPressed, onReleased = props.onReleased })
        created[name] = bind
    end
    binds[id] = bind
end

---Name of the bind in use (for the key the player bound to it), nil when the feature is off
---@param id string
---@return string?
function PhoneKeybindName(id)
    local bind = binds[id]
    return bind and bind.name or nil
end

---The key the script ships with (the Phone tab's default) at a path of data/phone.json ("lookWhileOpen.holdToLook.key")
---@param path string
---@return string
function ShippedPhoneKey(path)
    ---@type any
    local value = PhoneAdmin.files.phone.defaults
    for part in path:gmatch("[^%.]+") do value = value[part] end
    return value
end

---A feature's binds: set once the settings are loaded and again after every edit.
---@param fn fun()
function OnPhoneKeybinds(fn)
    binders[#binders + 1] = fn
end

local function bindAll()
    for _, fn in ipairs(binders) do fn() end
end

AdminPanel.OnReady(bindAll)
AdminPanel.OnChange("phone", nil, bindAll)
