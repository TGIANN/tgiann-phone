-- Job lines (911, 311...): every record of data/fixedLines.json is one line, its key the dialed number. They fill
-- config.calls.fixedLines (read where used: call routing, the contacts pin, company and line messages, lb-phone compat).

local JOB = { type = "name", max = 40, pattern = "^[%w_%-]+$", err = "UI_ADMIN_LINES_ERR_JOB" }

PhoneAdmin.files.fixedLines = {
    path = "data/fixedLines.json",
    sync = "all",
    keyMax = 15,
    keyPattern = "^%d+$",
    labelPath = "label",
    sections = {
        label = { type = "text", min = 1, max = 30 },
        jobs = { type = "list", min = 1, max = 20, unique = "job", of = { type = "object", fields = { job = JOB } } },
        onDuty = { type = "bool" },
        showInContacts = { type = "bool" },
        calls = { type = "bool" },
        messages = { type = "bool" },
        revealName = { type = "bool" },
        revealNumber = { type = "bool" },
    },
}

---@alias FixedLineRecord { jobs?: { job: string }[], messages?: boolean }

---@type table<string, FixedLineRecord>
local records = {}

---Rebuilt on every edit; sorted by number so the contacts pin keeps one order.
local function rebuild()
    local list = {}
    for number, record in pairs(records) do
        ---@type string[]
        local jobs = {}
        for _, row in ipairs(record.jobs or {}) do jobs[#jobs + 1] = row.job end
        list[#list + 1] = {
            number = number,
            label = record.label or number,
            jobs = jobs,
            onDuty = record.onDuty == true,
            showInContacts = record.showInContacts == true,
            calls = record.calls ~= false,
            messages = record.messages ~= false,
            revealName = record.revealName ~= false,
            revealNumber = record.revealNumber ~= false,
        }
    end
    table.sort(list,
        ---@param a { number: string }
        ---@param b { number: string }
        ---@return boolean
        function(a, b) return a.number < b.number end)
    config.calls.fixedLines = list
end

config.calls.fixedLines = {}
AdminPanel.OnApply("fixedLines",
    ---@param key string
    ---@param record? table
    function(key, record)
        records[key] = record
        rebuild()
    end)

-- a job sits on one messages line only: the job's messages and its line inbox belong to exactly one number
AdminPanel.Rule("fixedLines",
    ---@param record? FixedLineRecord
    ---@param key string
    function(record, key)
        if not record or record.messages == false then return true end
        ---@type table<string, boolean>
        local mine = {}
        for _, row in ipairs(record.jobs or {}) do mine[row.job] = true end
        ---@type table<string, FixedLineRecord>
        local lines = AdminPanel.records.fixedLines
        for number, other in pairs(lines) do
            if number ~= key and other.messages ~= false then
                for _, row in ipairs(other.jobs or {}) do
                    if mine[row.job] then return false, "UI_ADMIN_LINES_ERR_ONE_MESSAGES" end
                end
            end
        end
        return true
    end)

PhoneAdmin.tab(6, {
    id = "fixedLines",
    file = "fixedLines",
    icon = "tower-broadcast",
    label = "UI_ADMIN_MODULE_LINES",
    desc = "UI_ADMIN_MODULE_LINES_DESC",
    emptyText = "UI_ADMIN_LINES_PICK",
    deleteConfirm = "UI_ADMIN_LINES_DELETE_CONFIRM",
    deleteButton = "UI_ADMIN_LINES_DELETE",
    list = { sub = { "{$key}" } },
    create = {
        title = "UI_ADMIN_LINES_NEW",
        desc = "UI_ADMIN_LINES_NEW_DESC",
        namePlaceholder = "UI_ADMIN_LINES_NEW_PH",
        value = { label = "Line", jobs = {}, onDuty = false, showInContacts = true, calls = true, messages = true, revealName = true, revealNumber = true },
    },
    cards = {
        { icon = "tag", title = "UI_ADMIN_LINES_LINE", desc = "UI_ADMIN_LINES_LINE_DESC", fields = {
            { widget = "text", path = "label", max = 30, label = "UI_ADMIN_LINES_LABEL", hint = "UI_ADMIN_LINES_LABEL_HINT" },
            { widget = "switch", path = "showInContacts", label = "UI_ADMIN_LINES_PIN", hint = "UI_ADMIN_LINES_PIN_HINT" },
        } },
        { icon = "briefcase", title = "UI_ADMIN_LINES_JOBS", desc = "UI_ADMIN_LINES_JOBS_DESC", fields = {
            { widget = "list", path = "jobs", addLabel = "UI_ADMIN_LINES_JOB_ADD", newRow = {}, max = 20, firstSelect = "job",
              rows = { { widget = "select", path = "job", source = "jobs", label = "UI_ADMIN_LINES_JOB" } }, rowTitle = "{job}" },
            { widget = "switch", path = "onDuty", label = "UI_ADMIN_LINES_DUTY", hint = "UI_ADMIN_LINES_DUTY_HINT" },
        } },
        { icon = "comments", title = "UI_ADMIN_LINES_REACH", desc = "UI_ADMIN_LINES_REACH_DESC", fields = {
            { widget = "switch", path = "calls", label = "UI_ADMIN_LINES_CALLS", hint = "UI_ADMIN_LINES_CALLS_HINT" },
            { widget = "switch", path = "messages", label = "UI_ADMIN_LINES_MESSAGES", hint = "UI_ADMIN_LINES_MESSAGES_HINT" },
        } },
        { icon = "eye", title = "UI_ADMIN_LINES_PRIVACY", desc = "UI_ADMIN_LINES_PRIVACY_DESC", fields = {
            { widget = "switch", path = "revealName", label = "UI_ADMIN_LINES_NAME", hint = "UI_ADMIN_LINES_NAME_HINT" },
            { widget = "switch", path = "revealNumber", label = "UI_ADMIN_LINES_NUMBER", hint = "UI_ADMIN_LINES_NUMBER_HINT" },
        } },
    },
})
