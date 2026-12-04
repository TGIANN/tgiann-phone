-- Settings files of the phone resources' admin panels that stand in for the old config tables (tgiann-phone,
-- tgiann-phone-apps): every section of such a file is config.<section>, filled from the file's defaults when the file
-- is declared (so code that runs before the data is read sees real values) and refilled in place on every edit. In
-- place = the same tables stay, so a file top `local cfg = config.battery` keeps seeing the panel's values.
-- Included by each resource after @tgiann-core/adminPanel/init.lua (its own config global, its own AdminPanel).

---@param target table
---@param source table
local function fill(target, source)
    for key in pairs(target) do
        if source[key] == nil then target[key] = nil end
    end
    for key, value in pairs(source) do
        local current = target[key]
        if type(value) == "table" and type(current) == "table" then
            fill(current, value)
        elseif type(value) == "table" then
            target[key] = lib.table.deepclone(value)
        elseif math.type(current) == "float" and math.type(value) == "integer" then
            -- JSON drops the .0 of 10.0: a float native would read the integer as raw bits
            target[key] = value + 0.0
        else
            target[key] = value
        end
    end
end

---Fields of the default an object section has but the record lacks (added in an update, a hand-edited file) are
---filled in. Lists (and empty tables) are values of their own and stay as saved.
---@param value table
---@param default table
local function withDefaults(value, default)
    if default[1] ~= nil or next(default) == nil then return end
    for key, def in pairs(default) do
        if value[key] == nil then
            value[key] = type(def) == "table" and lib.table.deepclone(def) or def
        elseif type(def) == "table" and type(value[key]) == "table" then
            withDefaults(value[key], def)
        end
    end
end

---Puts a section's value into config.<section>. Keys of the config table the section's schema does not know were set
---by a config file or another tab (config.calls.keys, config.calls.fixedLines) and stay.
---@param section string
---@param value any
---@param spec? table the section's data spec
local function put(section, value, spec)
    local current = config[section]
    if type(value) ~= "table" or type(current) ~= "table" then
        config[section] = type(value) == "table" and lib.table.deepclone(value) or value
        return
    end
    local kept = {}
    if spec and spec.type == "object" and spec.fields then
        for key, v in pairs(current) do
            if spec.fields[key] == nil then kept[key] = v end
        end
    end
    fill(current, value)
    for key, v in pairs(kept) do current[key] = v end
end

---Makes a settings file of a phone resource's panel stand in for its config tables: every section is config.<section>.
---@param files table<string, table> the resource's admin files (PhoneAdmin.files, AppsAdmin.files)
---@param file string a settings file of `files` whose sections are config tables
function PhoneAdminLive(files, file)
    local defaults = files[file].defaults
    local sections = files[file].sections
    for section, value in pairs(defaults) do put(section, value, sections[section]) end
    AdminPanel.OnApply(file, function(_, record)
        if not record then return end
        for section, value in pairs(record) do
            if type(value) == "table" and type(defaults[section]) == "table" then
                value = lib.table.deepclone(value)
                withDefaults(value, defaults[section])
            end
            put(section, value, sections[section])
        end
    end)
end
