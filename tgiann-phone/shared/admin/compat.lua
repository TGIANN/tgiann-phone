-- Settings for scripts made for other phones (data/compat.json): read only by the server, so players never download
-- them (the blocked word list stays private).
local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

local AdminLive = __tlua['tgiann-phone/shared/admin/live'].AdminLive;

PhoneAdmin.files.compat = {
    kind = "settings",
    path = "data/compat.json",
    sync = "admin",
    defaults = {
        blacklistedWords = {},
    },
    sections = {
        blacklistedWords = { type = "names", max = 200, pattern = "^[^%c]+$" },
    },
}

AdminLive.live("compat")

PhoneAdmin.tab(90, {
    id = "compat",
    file = "compat",
    icon = "plug",
    label = "UI_ADMIN_MODULE_COMPAT",
    desc = "UI_ADMIN_MODULE_COMPAT_DESC",
    cards = {
        { icon = "comment", title = "UI_ADMIN_PHONE_WORDS", desc = "UI_ADMIN_PHONE_WORDS_DESC", fields = {
            { widget = "tags", path = "blacklistedWords", max = 200, itemMax = 200, label = "UI_ADMIN_PHONE_WORDS_LIST" },
        } },
    },
})
-- built from compat.tlua by cfx-lua-ls
