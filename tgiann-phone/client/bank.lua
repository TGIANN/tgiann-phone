---Bank app: NUI bridge to the server callbacks, live deltas and the nearest-ATM waypoint.
local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

local CALLBACKS = {
    "bankData", "bankHistory", "bankTransfer", "bankAsk", "bankNotification", "bankCreateAccount",
    "bankDeleteAccount", "bankLeaveAccount", "bankRename", "bankSharedUsers", "bankAddSharedUser",
    "bankRemoveSharedUser", "bankSetPerm", "bankResolveTarget", "bankSetCardColor",
}

for _, name in ipairs(CALLBACKS) do
    RegisterNuiCallback(name, function(data, cb)
        cb(lib.callback.await("tgiann-phone:" .. name, false, data) or { ok = false })
    end)
end

RegisterNetEvent("tgiann-phone:bankDelta")
AddEventHandler("tgiann-phone:bankDelta", function(delta)
    UiUtility.sendNuiMessage("bankDelta", delta)
end)

---Puts a waypoint on the closest ATM (tgiann-bank scans its ATM props and coords).
RegisterNuiCallback("bankMarkAtm", function(_, cb)
    if not IsResourceStarted("tgiann-bank") then return cb({ ok = false }) end
    local coords = exports["tgiann-bank"]:GetNearestAtmCoords()
    if not coords then return cb({ ok = false }) end
    SetNewWaypoint(coords.x, coords.y)
    local distance = #(GetEntityCoords(cache.ped) - coords)
    cb({ ok = true, distance = math.floor(distance) })
end)
-- built from bank.tlua by cfx-lua-ls
