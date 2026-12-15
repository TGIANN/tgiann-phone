local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone-lib/server/utilty/text'] = __tlua_m; ---Player text helpers: linear in the length of the input and never split a UTF-8 character.

---The text without leading and trailing spaces, nil when not a string. Linear: `gsub("%s+$", "")` and
---`match("^%s*(.-)%s*$")` backtrack on a long run of spaces inside the text (16 KB held the thread for seconds).
local function TrimText(value)
    if type(value) ~= "string" then return nil end
    -- both are nil only for a text of spaces
    local first, fromEnd = value:find("%S"), value:reverse():find("%S")
    if not first or not fromEnd then return "" end
    return value:sub(first, #value - fromEnd + 1)
end __tlua_m.TrimText = TrimText;

---Cuts a string to a number of characters without splitting a UTF-8 sequence.
local function ClipText(text, max)
    local length = utf8.len(text)
    if not length then return text:sub(1, max) end
    if length <= max then return text end
    return text:sub(1, utf8.offset(text, max + 1) - 1)
end __tlua_m.ClipText = ClipText;

---Player text trimmed to at most `max` characters, "" when not a string; invalid UTF-8 ends the text, so the
---result always fits a utf8mb4 column.
local function CleanText(value, max)
    local text = TrimText(value)
    if not text then return "" end
    local length, bad = utf8.len(text)
    if not length and bad then text = text:sub(1, bad - 1) end
    return TrimText(ClipText(text, max)) or ""
end __tlua_m.CleanText = CleanText;
-- built from text.tlua by cfx-lua-ls
