local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/client/exports/calls'] = __tlua_m; local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local SetAppCall = __tlua['tgiann-phone/client/appCall'].SetAppCall;
;

local PhoneExports = __tlua['tgiann-phone/client/exports/phone'].PhoneExports;

---@return boolean inCall a call is ringing, active or on voicemail on this phone
local function isInCall()
    return Phone.callOngoing == true
end

---@param number string|number number to call; the phone opens first
---@return boolean ok
---@return string? errKey
local function startCall(number, options)
    local target = PhoneExports.digits(number)
    if target == "" then return false, "UI_CALL_ERR_INVALID" end
    if not Phone.isOpen then Phone:open() end
    local data = { number = target, video = type(options) == "table" and options.video == true }
    if __tlua['tgiann-phone/compat/lb-phone/client_numbers'].StartLocalCall and __tlua['tgiann-phone/compat/lb-phone/client_numbers'].StartLocalCall(data) then return true end
    local result = lib.callback.await("tgiann-phone:callStart", false, data)
    if type(result) ~= "table" then return false, "UI_CALL_ERR_UNAVAILABLE" end
    if not result.ok then return false, result.error end
    return true
end

local CallExports = {} __tlua_m.CallExports = CallExports;

CallExports.isInCall = isInCall
CallExports.startCall = startCall

Export("IsInCall", isInCall)
Export("StartCall", startCall)

---A call of another resource's phone app shown in the TGI Pulse (nil ends it). Pulse controls arrive as the
---local event tgiann-phone:appCallAction(app, id, action, on), action = accept|decline|end|mute|speaker|open.
---@param call PhoneAppCall?
Export("SetAppCall", function(call)
    SetAppCall(call)
end)
-- built from calls.tlua by cfx-lua-ls
