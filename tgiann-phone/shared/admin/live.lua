-- The Phone resource's settings files that stand in for config tables (@tgiann-phone-lib/adminPanel/live.lua).

AdminLive = {}

---`file`: a settings file of PhoneAdmin.files whose sections are config tables.
---@param file string
function AdminLive.live(file)
    PhoneAdminLive(PhoneAdmin.files, file)
end
