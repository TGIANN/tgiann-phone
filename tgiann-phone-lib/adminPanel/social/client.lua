-- Client part of the social moderation tabs (adminPanel/social/schema.lua): every button asks the server, which checks
-- the admin again. A shown password stays on that admin's account card only.

local BUTTONS = { "reportDismiss", "reportRemovePost", "reportBan", "accountBan", "accountUnban", "accountSetPassword" }

---@param spec PhoneSocialAdminSpec
---@param name string
---@param data table
---@return table?
local function ask(spec, name, data)
    local form = type(data.values) == "table" and type(data.values.form) == "table" and data.values.form or {}
    return lib.callback.await(cache.resource .. ":socialAdmin", false, spec.id, name, data.key, form)
end

for _, spec in ipairs(PhoneSocialAdmin.specs) do
    ---@type string[]
    local names = {}
    for _, name in ipairs(BUTTONS) do names[#names + 1] = name end
    for _, name in ipairs(spec.actions or {}) do names[#names + 1] = name end
    for _, name in ipairs(names) do
        AdminPanel.OnAction(spec.id .. "_" .. name,
            ---@param data table
            ---@return table?
            function(data)
                return ask(spec, name, data)
            end)
    end

    AdminPanel.OnAction(spec.id .. "_accountShowPassword",
        ---@param data table
        ---@return table?
        function(data)
            local result = ask(spec, "accountShowPassword", data)
            if not result or not result.ok then return result end
            if result.password then
                AdminPanel.ShowLookup("socialPassword", data.key, { text = "UI_ADMIN_SOCIAL_PASSWORD_IS", args = { result.handle or "", result.password }, tone = "info" })
            else
                AdminPanel.ShowLookup("socialPassword", data.key, { text = "UI_ADMIN_SOCIAL_PASSWORD_OFF", tone = "info" })
            end
            return { ok = true }
        end)
end
