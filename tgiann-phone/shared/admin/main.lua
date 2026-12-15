local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/shared/admin/main'] = __tlua_m; -- Phone admin panel (/phoneadmin, tgiann-lib admin lib). Each topic file adds its data files and tabs here, then
-- shared/admin/define.lua hands them to AdminPanel.Define. tgiann-phone-apps and tgiann-phone-lib show their tabs in
-- the same panel (their schema has host = "tgiann-phone").
---@class PhoneAdminSchemaParts
---@field files table<string, table>
---@field tabs { order: number, tab: table }[]
---@field options table<string, { value: any, label: string }[]> option lists of checklist fields (source "options:<key>")
local PhoneAdmin = { files = {}, tabs = {}, options = {} } __tlua_m.PhoneAdmin = PhoneAdmin;

---@param order number place in the sidebar, smaller first
function PhoneAdmin.tab(order, tab)
    PhoneAdmin.tabs[#PhoneAdmin.tabs + 1] = { order = order, tab = tab }
end

---A distance seen as a ring around the admin, its number typed next to the button (client/admin.lua "ring" tool)
function PhoneAdmin.ring(path, label, hint, min, max, showIf)
    return { widget = "worldEdit", path = path, tool = "ring", button = "UI_ADMIN_RING", label = label, hint = hint, showIf = showIf,
        number = { min = min, max = max, step = 0.5, decimals = 1, unit = "m" } }
end

-- what happens to an invoice when its due time passes (billing collection, per job / business)
PhoneAdmin.OVERDUE_OPTIONS = {
    { value = "partial", label = "UI_ADMIN_BILLING_OVERDUE_PARTIAL" },
    { value = "debt", label = "UI_ADMIN_BILLING_OVERDUE_DEBT" },
    { value = "none", label = "UI_ADMIN_BILLING_OVERDUE_NONE" },
}
-- built from main.tlua by cfx-lua-ls
