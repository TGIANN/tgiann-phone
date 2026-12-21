-- lb-phone calls (on tgiann-phone's StartCall), callbacks (same wire protocol as lb-phone: "lb-phone:cb:<event>" + "lb-phone:cb:response"),
-- keybinds and the ox_inventory phone item hook.

local export = LbPhoneClient.export

local CALLBACK_TIMEOUT_MS = 120000

export("CreateCall",
    ---@param options any
    function(options)
        if type(options) ~= "table" then return end
        local number
        if options.company then
            local line = LbPhoneCompat.fixedLine(options.company)
            if not line then
                LbPhoneClient.warn("CreateCall", ("company \"%s\" is not in config.calls.fixedLines"):format(tostring(options.company)))
                return
            end
            number = line.number
        else
            number = LbPhoneCompat.digits(options.number)
        end
        if not number then return end
        CreateThread(function()
            CallExports.startCall(number, { video = options.videoCall == true })
        end)
    end)

---@type table<number, table>
local pending = {}

RegisterNetEvent("lb-phone:cb:response",
    ---@param requestId any
    ---@param ... any
    function(requestId, ...)
        local p = pending[requestId]
        if not p then return end
        pending[requestId] = nil
        p:resolve(table.pack(...))
    end)

---@return number
local function newRequestId()
    local id
    repeat
        id = math.random(999999999)
    until not pending[id]
    return id
end

---@param event string
---@param ... any
---@return ...
local function awaitCallback(event, ...)
    local requestId = newRequestId()
    local p = promise.new()
    pending[requestId] = p
    TriggerServerEvent(("lb-phone:cb:%s"):format(event), requestId, ...)
    SetTimeout(CALLBACK_TIMEOUT_MS, function()
        if pending[requestId] ~= p then return end
        pending[requestId] = nil
        p:resolve({ n = 0 })
    end)
    ---@type { n: integer, [integer]: any }
    local result = Citizen.Await(p)
    return table.unpack(result, 1, result.n)
end

export("AwaitCallback",
    ---@param event any
    ---@param ... any
    ---@return ...
    function(event, ...)
        if type(event) ~= "string" then return nil end
        return awaitCallback(event, ...)
    end)

export("TriggerCallback",
    ---@param event any
    ---@param cb any
    ---@param ... any
    function(event, cb, ...)
        if type(event) ~= "string" then return end
        local args = table.pack(...)
        CreateThread(function()
            local result = table.pack(awaitCallback(event, table.unpack(args, 1, args.n)))
            if cb then cb(table.unpack(result, 1, result.n)) end
        end)
    end)

---@type table<string, { resource: string, eventData: table }>
local clientCallbacks = {}

export("RegisterClientCallback",
    ---@param event any
    ---@param handler any
    ---@return boolean
    function(event, handler)
        if type(event) ~= "string" or not handler then return false end
        if clientCallbacks[event] then
            print(("^1[tgiann-phone] lb-phone client callback \"%s\" is already registered^7"):format(event))
            return false
        end
        local name = ("lb-phone:cb:%s"):format(event)
        RegisterNetEvent(name)
        local eventData = AddEventHandler(name,
            ---@param requestId any
            ---@param ... any
            function(requestId, ...)
                TriggerServerEvent("lb-phone:cb:response", requestId, handler(...))
            end)
        clientCallbacks[event] = { resource = GetInvokingResource() or cache.resource, eventData = eventData }
        return true
    end)

AddEventHandler("onResourceStop", function(resource)
    for event, entry in pairs(clientCallbacks) do
        if entry.resource == resource then
            RemoveEventHandler(entry.eventData)
            clientCallbacks[event] = nil
        end
    end
end)

-- lb-phone's AddKeyBind: the command is "+phone_<name>" and the result carries the same fields
---@class (exact) LbKeyBind
---@field name string
---@field description? string
---@field defaultKey? string
---@field defaultMapper string
---@field hash integer
---@field hex string
---@field instructional string
---@field pressed boolean
---@field disabled boolean

export("AddKeyBind",
    ---@param options any
    ---@return LbKeyBind?
    function(options)
        if type(options) ~= "table" or type(options.name) ~= "string" then return nil end
        local name = ("phone_%s"):format(options.name:lower())
        local pressedAt = 0
        lib.addKeybind({
            name = name,
            description = options.description or options.name,
            defaultKey = options.defaultKey,
            defaultMapper = options.defaultMapper,
            secondaryKey = options.secondaryKey,
            secondaryMapper = options.secondaryMapper,
            onPressed = function()
                pressedAt = GetGameTimer()
                if options.onPress then options.onPress() end
            end,
            onReleased = function()
                if options.onRelease then options.onRelease(GetGameTimer() - pressedAt) end
            end,
        })
        local hash = (joaat(("+%s"):format(name)) | 0x80000000) & 0xFFFFFFFF
        local hex = ("%x"):format(hash):upper()
        return {
            name = name,
            description = options.description,
            defaultKey = options.defaultKey,
            defaultMapper = options.defaultMapper or "keyboard",
            hash = hash,
            hex = hex,
            instructional = ("~INPUT_%s~"):format(hex),
            pressed = false,
            disabled = false,
        }
    end)

-- ox_inventory items.lua `client = { export = "lb-phone.UsePhoneItem" }` lands here
export("UsePhoneItem", function()
    PhoneExports.togglePhone()
end)
