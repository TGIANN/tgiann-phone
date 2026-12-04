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

if not IsDuplicityVersion() then
    function Notify(msg, msgType, time, ...)
        tgiCore.notif(t(msg, ...), msgType, time)
    end

    RegisterNetEvent("tgiann-phone:notify")
    AddEventHandler("tgiann-phone:notify", Notify)

    RegisterNetEvent("tgiann:changeLanguage")
    ---@param lang string
    AddEventHandler("tgiann:changeLanguage", function(lang)
        LANG = createLangMetatable(lang)
        UiUtility.changeUiLang({
            lang = LANG,
            currentLang = lang,
        })
    end)
else
    ---@param ... any
    function Notify(...)
        TriggerClientEvent("tgiann-phone:notify", ...)
    end
end

---@param msg string
---@param ... any
---@return string
function t(msg, ...)
    local langText = LANG[msg]
    if ... then langText = langText:format(...) end
    return langText
end

function GetLang()
    return LANG
end

function CreateObjectFromLangKey(msg, ...)
    local object = {}
    for key, _ in pairs(config.langs) do
        local text = config.langs[key][msg]
        if text then
            if ... then text = text:format(...) end
            object[key] = text
        else
            object[key] = ("[%s] %s"):format(msg, "Missing translation")
        end
    end
    return object
end

---@param ... any
function DebugLog(...)
    if not config.debug then return end
    print(...)
end

local CURRENCY_SYMBOLS = { USD = "$", EUR = "€", GBP = "£", TRY = "₺", JPY = "¥", CNY = "¥", RUB = "₽", INR = "₹", KRW = "₩", BRL = "R$", PLN = "zł", CHF = "CHF", CAD = "$", AUD = "$" }

---Money text for server-built messages, following tgiann-core config.locale like the UI does:
---English locales put the symbol first with comma grouping ("$2,500"), others after with dot grouping ("2.500 €").
---@param amount number
---@return string
function FormatMoney(amount)
    local locale = config.locale and config.locale.moneyLocale or "en-US"
    local code = config.locale and config.locale.moneyCurrency or "USD"
    local symbol = CURRENCY_SYMBOLS[code] or code
    local value = math.floor((tonumber(amount) or 0) + 0.5)
    local english = locale:sub(1, 2):lower() == "en"
    local digits = tostring(math.abs(value)):reverse():gsub("(%d%d%d)", "%1" .. (english and "," or ".")):reverse():gsub("^[,.]", "")
    local sign = value < 0 and "-" or ""
    if english then return sign .. symbol .. digits end
    return sign .. digits .. " " .. symbol
end
