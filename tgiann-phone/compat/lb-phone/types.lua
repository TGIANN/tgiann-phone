---@meta
-- Type annotations for the lb-phone compatibility layer (editor only, not loaded by the game).

---What the client compat layer last reported through lb-phone events (phone state itself lives on Phone / PhoneExports).
---@class (exact) LbCompatClientState
---@field lbSettingsJson? string last settings sent with lb-phone:settingsUpdated
---@field open boolean last lb-phone:phoneToggled value
---@field onScreen boolean last lb-phone:setOnScreen value
---@field camera boolean last lb-phone:toggleHud value

---@class (exact) LbCompatCheck
---@field id number
---@field event string
---@field handler function
---@field resource string

---lb-phone button shape, mapped to PhoneMenuButton (cb -> onSelect).
---@class (exact) LbCompatPopUpButton
---@field title string
---@field color? "red"|"blue"
---@field disabled? boolean
---@field bold? boolean
---@field cb? function

---@class (exact) LbCompatPopUpInput
---@field placeholder? string
---@field value? string
---@field type? string
---@field minCharacters? number
---@field maxCharacters? number
---@field onChange? fun(value: string)

---@class (exact) LbCompatPopUp
---@field title string
---@field description? string
---@field vertical? boolean
---@field input? LbCompatPopUpInput
---@field inputs? LbCompatPopUpInput[]
---@field buttons LbCompatPopUpButton[]

---@class (exact) LbCompatContextMenu
---@field title? string
---@field buttons LbCompatPopUpButton[]

---@class (exact) LbCompatOwned
---@field id string|number
---@field resource string
---@field data table

---A call to a custom number running on this client (client_numbers.lua).
---@class (exact) LbCompatLocalCall
---@field id number
---@field number string
---@field resource string
---@field data table the script's CustomNumberData
---@field view PhoneCallView
---@field answered boolean
