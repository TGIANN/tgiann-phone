---TDrop number sharing (configs/config.lua).
---@class (exact) PhoneTDropConfig
---@field active boolean master switch for the TDrop feature
---@field range number meters: players within this distance can be shared with
---@field requestTimeout number seconds the receiver has to accept before the request auto-declines

---A nearby TDrop-discoverable player.
---@class (exact) TDropTarget
---@field src number player server id
---@field name string display name (phone profile name or character name)
