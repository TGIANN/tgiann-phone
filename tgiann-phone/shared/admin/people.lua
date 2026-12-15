-- People in the phone admin panel: find a character by name, citizen id, phone number, account e-mail or @handle and
-- manage their numbers and phone accounts. Database rows read one page at a time (store = "remote",
-- server/admin/people.lua); nothing here is edited by hand, every change is a button.
local PhoneAdmin = __tlua['tgiann-phone/shared/admin/main'].PhoneAdmin;

PhoneAdmin.files.people = {
    store = "remote",
    keyMax = 128,
    keyPattern = "^.+$",
    labelPath = "name",
    sections = {
        citizenid = { type = "text", max = 128 },
        name = { type = "text", max = 120 },
        online = { type = "bool", optional = true },
        -- the numbers of the list row ("212 555 0101, 310 555 0102")
        numbersText = { type = "text", max = 500, optional = true },
        numbers = { type = "list", max = 100, optional = true, of = { type = "object", fields = {} } },
        accounts = { type = "list", max = 100, optional = true, of = { type = "object", fields = {} } },
    },
}

PhoneAdmin.tab(5, {
    id = "people",
    file = "people",
    icon = "users",
    label = "UI_ADMIN_PEOPLE_TITLE",
    desc = "UI_ADMIN_PEOPLE_DESC",
    emptyText = "UI_ADMIN_PEOPLE_PICK",
    noDelete = true,
    list = { minSearch = 2, sub = { "{citizenid}", "{numbersText}" }, chips = { { when = "online", text = { lang = "UI_ADMIN_PEOPLE_ONLINE" }, tone = "accent" } } },
    cards = {
        { icon = "user", title = "UI_ADMIN_PEOPLE_PERSON", fields = {
            { widget = "facts", path = "", rows = {
                { label = "UI_ADMIN_PEOPLE_NAME", path = "name" },
                { label = "UI_ADMIN_PEOPLE_CITIZENID", path = "citizenid", mono = true },
                { label = "UI_ADMIN_PEOPLE_ONLINE", path = "online" },
            } },
        } },
        { icon = "sim-card", title = "UI_ADMIN_PEOPLE_NUMBERS", desc = "UI_ADMIN_PEOPLE_NUMBERS_DESC", fields = {
            { widget = "list", path = "numbers", fixed = true, addLabel = "UI_ADMIN_PEOPLE_NUMBERS", newRow = {}, empty = "UI_ADMIN_PEOPLE_NO_NUMBERS",
              rows = { { widget = "text", path = "number" } }, rowTitle = "{number}", rowSub = "{roleText}",
              detail = { title = "{number}", cards = {
                  { icon = "sim-card", title = "UI_ADMIN_PEOPLE_NUMBER", fields = {
                      { widget = "facts", path = "", rows = {
                          { label = "UI_ADMIN_PEOPLE_NUMBER", path = "number", mono = true },
                          { label = "UI_ADMIN_PEOPLE_OWNER_NAME", path = "ownerName" },
                          { label = "UI_ADMIN_PEOPLE_HOLDER_NAME", path = "holderName" },
                          { label = "UI_ADMIN_PEOPLE_SIM", path = "generation" },
                          { label = "UI_ADMIN_PEOPLE_LAST_USED", path = "lastUsedAt", format = "date" },
                      } },
                      { widget = "action", path = "number", action = "peopleGiveSim", button = "UI_ADMIN_PEOPLE_GIVE_SIM", icon = "sim-card", hint = "UI_ADMIN_PEOPLE_GIVE_SIM_TIP", showIf = { path = "owner", equals = true } },
                      { widget = "action", path = "generation", action = "peopleCancelSim", button = "UI_ADMIN_PEOPLE_CANCEL_SIM", icon = "ban", tone = "danger", hint = "UI_ADMIN_PEOPLE_CANCEL_SIM_TIP", confirm = "UI_ADMIN_PEOPLE_CANCEL_SIM_ASK" },
                  } },
              } } },
        } },
        { icon = "mobile-screen", title = "UI_ADMIN_PEOPLE_ACCOUNTS", desc = "UI_ADMIN_PEOPLE_ACCOUNTS_DESC", fields = {
            { widget = "list", path = "accounts", fixed = true, addLabel = "UI_ADMIN_PEOPLE_ACCOUNTS", newRow = {}, empty = "UI_ADMIN_PEOPLE_NO_ACCOUNTS",
              rows = { { widget = "text", path = "email" } }, rowTitle = "{email}", rowSub = "{number}",
              detail = { title = "{email}", cards = {
                  { icon = "mobile-screen", title = "UI_ADMIN_PEOPLE_ACCOUNT", fields = {
                      { widget = "facts", path = "", rows = {
                          { label = "UI_ADMIN_PEOPLE_EMAIL", path = "email", mono = true },
                          { label = "UI_ADMIN_PEOPLE_NUMBER", path = "number", mono = true },
                          { label = "UI_ADMIN_PEOPLE_ACCOUNT_ID", path = "id" },
                          { label = "UI_ADMIN_PEOPLE_CREATED", path = "createdAt", format = "date" },
                          { label = "UI_ADMIN_PEOPLE_MAILS", path = "mails" },
                          { label = "UI_ADMIN_PEOPLE_APPS", path = "apps" },
                      } },
                      { widget = "action", path = "number", action = "peopleChangeNumber", button = "UI_ADMIN_PEOPLE_CHANGE_NUMBER", icon = "hashtag", showIf = { path = "numberChangeable", equals = true },
                        form = { title = "UI_ADMIN_PEOPLE_CHANGE_NUMBER", desc = "UI_ADMIN_PEOPLE_CHANGE_NUMBER_DESC", optional = { "newNumber" }, fields = {
                            { widget = "text", path = "newNumber", max = 20, mono = true, label = "UI_ADMIN_PEOPLE_NEW_NUMBER", hint = "UI_ADMIN_PEOPLE_NEW_NUMBER_HINT" },
                        } } },
                      { widget = "notice", path = "", lookup = "peoplePassword" },
                      { widget = "action", path = "email", action = "peopleRevealPassword", button = "UI_ADMIN_PEOPLE_SHOW_PASSWORD", icon = "eye" },
                      { widget = "action", path = "number", action = "peopleSetPassword", button = "UI_ADMIN_PEOPLE_SET_PASSWORD", icon = "key",
                        form = { title = "UI_ADMIN_PEOPLE_SET_PASSWORD", desc = "UI_ADMIN_PEOPLE_SET_PASSWORD_DESC", fields = {
                            { widget = "text", path = "password", max = 64, mono = true, label = "UI_ADMIN_PEOPLE_NEW_PASSWORD" },
                        } } },
                      { widget = "action", path = "id", action = "peopleSignOut", button = "UI_ADMIN_PEOPLE_SIGN_OUT", icon = "right-from-bracket", tone = "danger", hint = "UI_ADMIN_PEOPLE_SIGN_OUT_TIP", confirm = "UI_ADMIN_PEOPLE_SIGN_OUT_ASK" },
                  } },
              } } },
        } },
    },
})
-- built from people.tlua by cfx-lua-ls
