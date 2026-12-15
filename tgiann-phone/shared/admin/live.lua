local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/shared/admin/live'] = __tlua_m; -- The Phone resource's settings files that stand in for config tables (@tgiann-phone-lib/adminPanel/live.lua).
local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

local AdminLive = {} __tlua_m.AdminLive = AdminLive;

---@param file string a settings file of PhoneAdmin.files whose sections are config tables
function AdminLive.live(file)
    PhoneAdminLive(PhoneAdmin.files, file)
end
-- built from live.tlua by cfx-lua-ls
