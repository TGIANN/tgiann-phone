local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/shared/main'] = __tlua_m; local function DebugLog(...)
    if not config.debug then return end
    print(...)
end __tlua_m.DebugLog = DebugLog;

local CURRENCY_SYMBOLS = { USD = "$", EUR = "€", GBP = "£", TRY = "₺", JPY = "¥", CNY = "¥", RUB = "₽", INR = "₹", KRW = "₩", BRL = "R$", PLN = "zł", CHF = "CHF", CAD = "$", AUD = "$" }

---Money text for server-built messages, following tgiann-lib config.locale like the UI does:
---English locales put the symbol first with comma grouping ("$2,500"), others after with dot grouping ("2.500 €").
local function FormatMoney(amount)
    local locale = config.locale and config.locale.moneyLocale or "en-US"
    local code = config.locale and config.locale.moneyCurrency or "USD"
    local symbol = CURRENCY_SYMBOLS[code] or code
    local value = math.floor((tonumber(amount) or 0) + 0.5)
    local english = locale:sub(1, 2):lower() == "en"
    local digits = tostring(math.abs(value)):reverse():gsub("(%d%d%d)", "%1" .. (english and "," or ".")):reverse():gsub("^[,.]", "")
    local sign = value < 0 and "-" or ""
    if english then return sign .. symbol .. digits end
    return sign .. digits .. " " .. symbol
end __tlua_m.FormatMoney = FormatMoney;
-- built from main.tlua by cfx-lua-ls
