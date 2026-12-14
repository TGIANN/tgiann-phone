---@tlua nostrict
---Formats a raw 10-digit phone number as "(123) 456-7890".
---Anything that is not 10 digits is returned unchanged.
function FormatPhoneNumber(number)
    local digits = tostring(number or ""):gsub("%D", "")
    if #digits ~= 10 then return tostring(number or "") end
    return ("(%s) %s-%s"):format(digits:sub(1, 3), digits:sub(4, 6), digits:sub(7, 10))
end

Export("FormatPhoneNumber", FormatPhoneNumber)
-- built from number.tlua by cfx-lua-ls
