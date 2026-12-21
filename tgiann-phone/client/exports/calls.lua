---Returns `inCall` (a call is ringing, active or on voicemail on this phone).
---@return boolean
local function isInCall()
    return Phone.callOngoing == true
end

---`number`: number to call; the phone opens first.
---Returns `ok`, `errKey`.
---@param number string|number
---@param options? { video?: boolean }
---@return boolean, string?
local function startCall(number, options)
    local target = PhoneExports.digits(number)
    if target == "" then return false, "UI_CALL_ERR_INVALID" end
    if not Phone.isOpen then Phone:open() end
    local data = { number = target, video = type(options) == "table" and options.video == true }
    if StartLocalCall and StartLocalCall(data) then return true end
    local result = lib.callback.await("tgiann-phone:callStart", false, data)
    if type(result) ~= "table" then return false, "UI_CALL_ERR_UNAVAILABLE" end
    if not result.ok then return false, result.error end
    return true
end

CallExports = {}

CallExports.isInCall = isInCall
CallExports.startCall = startCall

Export("IsInCall", isInCall)
Export("StartCall", startCall)

---A call of another resource's phone app shown in the TGI Pulse (nil ends it). Pulse controls arrive as the
---local event tgiann-phone:appCallAction(app, id, action, on), action = accept|decline|end|mute|speaker|open.
Export("SetAppCall",
    ---@param call PhoneAppCall?
    function(call)
        SetAppCall(call)
    end)
