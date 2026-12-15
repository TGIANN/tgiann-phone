local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/shared/number'] = __tlua_m; ---Formats a raw 10-digit phone number as "(123) 456-7890".
---Anything that is not 10 digits is returned unchanged.
local function FormatPhoneNumber(number)
    local digits = tostring(number or ""):gsub("%D", "")
    if #digits ~= 10 then return tostring(number or "") end
    return ("(%s) %s-%s"):format(digits:sub(1, 3), digits:sub(4, 6), digits:sub(7, 10))
end __tlua_m.FormatPhoneNumber = FormatPhoneNumber;

Export("FormatPhoneNumber", FormatPhoneNumber)
-- built from number.tlua by cfx-lua-ls
