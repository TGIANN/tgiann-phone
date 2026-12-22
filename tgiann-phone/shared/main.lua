---@param ... any
function DebugLog(...)
    if not config.debug then return end
    print(...)
end

---@type table<string, string>
local CURRENCY_SYMBOLS = { USD = "$", EUR = "€", GBP = "£", TRY = "₺", JPY = "¥", CNY = "¥", RUB = "₽", INR = "₹", KRW = "₩", BRL = "R$", PLN = "zł", CHF = "CHF", CAD = "$", AUD = "$" }

---Money text for server-built messages, following tgiann-lib config.locale like the UI does:
---Whole amounts have no decimals, the others as many as moneyDecimals.
---English locales put the symbol first with comma grouping ("$2,500"), others after with dot grouping ("2.500 €").
---@param amount number
---@return string
function FormatMoney(amount)
    -- a tgiann-lib older than 5.7 has no FormatMoney
    if tgiLib.FormatMoney then return tgiLib.FormatMoney(amount) end
    local locale = config.locale and config.locale.moneyLocale or "en-US"
    local code = config.locale and config.locale.moneyCurrency or "USD"
    local symbol = CURRENCY_SYMBOLS[code] or code
    local decimals = math.tointeger(config.locale and config.locale.moneyDecimals or 2) or 2
    local value = tonumber(amount) or 0
    local english = locale:sub(1, 2):lower() == "en"
    local whole, fraction = ("%." .. decimals .. "f"):format(math.abs(value)):match("^(%d+)%.?(%d*)$")
    ---@type string
    local digits = whole:reverse():gsub("(%d%d%d)", "%1" .. (english and "," or ".")):reverse():gsub("^[,.]", "")
    if (tonumber(fraction) or 0) > 0 then digits = digits .. (english and "." or ",") .. fraction end
    local sign = value < 0 and "-" or ""
    if english then return sign .. symbol .. digits end
    return sign .. digits .. " " .. symbol
end
