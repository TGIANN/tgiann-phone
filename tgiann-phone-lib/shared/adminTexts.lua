---Texts of the social moderation tabs (UI_ADMIN_SOCIAL_*) in every language, for the phone resources that show those
---tabs in their own admin panel (adminPanel/social/schema.lua merges them into the script's languages).
---@return table<string, table<string, string>> code -> key -> text
exports("SocialAdminTexts", function()
    local out = {}
    for code, texts in pairs(config.langs) do
        local picked = {}
        -- pairs + rawget only: the language table writes "[KEY] Missing translation" for keys it lacks
        for key, value in pairs(texts) do
            if type(key) == "string" and key:sub(1, 16) == "UI_ADMIN_SOCIAL_" and type(value) == "string" and not value:find("Missing translation", 1, true) then
                picked[key] = value
            end
        end
        out[code] = picked
    end
    return out
end)
-- built from adminTexts.tlua by cfx-lua-ls
