-- Phone admin panel, server side: the phone's own admin check (tgiann-phone-lib editable, also used by the moderation
-- tools inside the apps) opens the panel and guards every button.
---@param src number
---@return boolean
AdminPanel.IsAdmin = function(src)
    return exports["tgiann-phone-lib"]:IsAdmin(src) == true
end
