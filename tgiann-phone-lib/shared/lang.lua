tgiCore = tgiCoreExports.getCore()

local function createLangMetatable(lang)
    if not config.langs[lang] then lang = next(config.langs) end
    config.lang = lang
    return setmetatable(config.langs[config.lang], {
        __index = function(object, k)
            local value = rawget(object, k)
            if value == nil then
                local text = string.format("[%s] %s", k, "Missing translation")
                rawset(object, k, text)
                return text
            end
            return value
        end
    })
end

local LANG = createLangMetatable(config.lang)

---@param msg string
---@param ... any
---@return string
function t(msg, ...)
    local langText = LANG[msg]
    if ... then langText = langText:format(...) end
    return langText
end

if not IsDuplicityVersion() then
    RegisterNetEvent("tgiann:changeLanguage")
    ---@param lang string
    AddEventHandler("tgiann:changeLanguage", function(lang)
        LANG = createLangMetatable(lang)
    end)
end
