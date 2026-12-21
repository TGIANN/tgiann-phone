-- Settings files of the phone resources' admin panels that stand in for the old config tables (tgiann-phone,
-- tgiann-phone-apps): every section of such a file is config.<section>, filled from the file's defaults when the file
-- is declared (so code that runs before the data is read sees real values) and refilled in place on every edit. In
-- place = the same tables stay, so a file top `local cfg = config.battery` keeps seeing the panel's values.
-- Included by each resource after @tgiann-lib/adminPanel/init.lua (its own config global, its own AdminPanel).

---The world tools of tgiann-lib's admin lib the phone resources call. The lib defines them through a local alias
---(`local Tools = AdminPanel.Tools`), which no checker follows into another file: their types as the lib documents them.
---@class (exact) AdminPanelLib
---@field Tools AdminPanelToolsApi

---@class (exact) AdminPanelToolsApi
---@field Lang fun():table<string, string>
---@field Round fun(n: number, decimals: integer):number
---@field PickBone fun(ped: number, current: integer?):integer?
---@field EditRings fun(origin: vector3, heading: number, rings: table[], values: table<string, number>, opts?: table):table<string, number>?
---@field EditAttachment fun(entity: number, parent: number, boneIndex: integer, offset: vector3, rotation: vector3, opts?: table):{ pos: vector3, rot: vector3 }?

---A field spec of an admin panel schema (the part this resource reads).
---@class (exact) PhoneAdminSpec
---@field type string
---@field min? number
---@field max? number
---@field integer? boolean
---@field fields? table<string, PhoneAdminSpec>

---A file of an admin panel schema (the part this resource reads).
---@class (exact) PhoneAdminFileSchema
---@field kind string
---@field defaults? table<string, any>
---@field sections? table<string, PhoneAdminSpec>

---What a world tool of the admin panel gets (AdminPanel.OnWorldEdit), as the panel page sends it.
---@class (exact) PhoneAdminWorldEdit
---@field file string
---@field key string
---@field path string the edited field, dot separated
---@field tool string
---@field value? any the value being edited
---@field last? any

---What a button of the admin panel gets (AdminPanel.OnAction), as the panel page sends it: the open record's key,
---and the button's values (the list row it sits in, its form).
---@class (exact) PhoneAdminActionData
---@field action string
---@field file string
---@field key? string
---@field keys? string[]
---@field values? any

---A settings value as JSON gives it: any keys, any values.
---@alias PhoneAdminJson table<any, any>

---@param target PhoneAdminJson
---@param source PhoneAdminJson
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
---@param value PhoneAdminJson
---@param default PhoneAdminJson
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
---@param spec? PhoneAdminSpec
local function put(section, value, spec)
    ---@type any
    local live = config[section]
    if type(value) ~= "table" or type(live) ~= "table" then
        config[section] = type(value) == "table" and lib.table.deepclone(value) or value
        return
    end
    ---@type PhoneAdminJson
    local current = live
    ---@type PhoneAdminJson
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
---`files`: the resource's admin files (PhoneAdmin.files, AppsAdmin.files).
---`file`: a settings file of `files` whose sections are config tables.
---@param files table<string, PhoneAdminFileSchema>
---@param file string
function PhoneAdminLive(files, file)
    local schema = files[file]
    local defaults = assert(schema.defaults, ("admin file %s has no defaults"):format(file))
    local sections = assert(schema.sections, ("admin file %s has no sections"):format(file))
    for section, value in pairs(defaults) do put(section, value, sections[section]) end
    AdminPanel.OnApply(file,
        ---@param _ string
        ---@param record PhoneAdminJson?
        function(_, record)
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

---@alias PhoneAdminLiveFn typeof PhoneAdminLive
