-- Phone admin panel (/phoneadmin, tgiann-lib admin lib). Each topic file adds its data files and tabs here, then
-- shared/admin/define.lua hands them to AdminPanel.Define. tgiann-phone-apps and tgiann-phone-lib show their tabs in
-- the same panel (their schema has host = "tgiann-phone").
---@class (exact) PhoneAdminSchemaParts
---@field files table<string, table>
---@field tabs { order: number, tab: table }[]
---@field options table<string, { value: any, label: string }[]> option lists of checklist fields (source "options:<key>")
---@field OVERDUE_OPTIONS { value: string, label: string }[] what happens to an invoice when its due time passes
---@field tab fun(order: number, tab: table)
---@field ring fun(path: string, label: string, hint: string?, min: number, max: number, showIf: table?):table
PhoneAdmin = { files = {}, tabs = {}, options = {} } --@as PhoneAdminSchemaParts

---`order`: place in the sidebar, smaller first.
---@param order number
---@param tab table
function PhoneAdmin.tab(order, tab)
    PhoneAdmin.tabs[#PhoneAdmin.tabs + 1] = { order = order, tab = tab }
end

---A distance seen as a ring around the admin, its number typed next to the button (client/admin.lua "ring" tool)
---@param path string
---@param label string
---@param hint? string
---@param min number
---@param max number
---@param showIf? table
---@return table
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
