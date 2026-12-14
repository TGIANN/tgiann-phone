-- The Phone resource's settings files that stand in for config tables (@tgiann-phone-lib/adminPanel/live.lua).

---@param file string a settings file of PhoneAdmin.files whose sections are config tables
function PhoneAdmin.live(file)
    PhoneAdminLive(PhoneAdmin.files, file)
end
-- built from live.tlua by cfx-lua-ls
