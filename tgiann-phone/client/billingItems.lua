---Billing inventory items: the printed invoice viewer and the POS terminal.
local Phone = __tlua['tgiann-phone/client/classes/phoneController'].Phone;

local ClientState = __tlua['tgiann-phone/client/main'].ClientState;

local UiUtility = __tlua['tgiann-phone/client/utilty/ui'].UiUtility;

---@type boolean

RegisterNetEvent("tgiann-phone:openInvoice")
AddEventHandler("tgiann-phone:openInvoice", function(id)
    if not Phone.isOpen then
        Phone:open()
        if not Phone.isOpen then return end
        -- The NUI message has to land after phoneState
        Wait(300)
    end
    UiUtility.sendNuiMessage("openBillingInvoice", { id = id })
end)

local function closePaper()
    if not ClientState.paperOpen then return end
    ClientState.paperOpen = false
    SetNuiFocus(false, false)
end

RegisterNetEvent("tgiann-phone:showPaper")
AddEventHandler("tgiann-phone:showPaper", function(invoice, mine)
    if Phone.isOpen then Phone:close() end
    ClientState.paperOpen = true
    UiUtility.sendNuiMessage("paperOpen", { invoice = invoice, mine = mine == true })
    SetNuiFocus(true, true)
end)

RegisterNuiCallback("paperClose", function(_, cb)
    closePaper()
    cb({})
end)

RegisterNuiCallback("paperOpenPhone", function(data, cb)
    closePaper()
    cb({})
    if type(data) == "table" and tonumber(data.id) then
        Wait(100)
        TriggerEvent("tgiann-phone:openInvoice", tonumber(data.id))
    end
end)

local function closePos()
    if not ClientState.posOpen then return end
    ClientState.posOpen = false
    SetNuiFocus(false, false)
    ClearPedTasks(cache.ped)
end

RegisterNetEvent("tgiann-phone:posOpen")
AddEventHandler("tgiann-phone:posOpen", function(data)
    if ClientState.posOpen then return end
    if Phone.isOpen or Phone.peeking then Phone:close() end
    ClientState.posOpen = true
    UiUtility.sendNuiMessage("posOpen", data)
    SetNuiFocus(true, true)
    TaskStartScenarioInPlace(cache.ped, "WORLD_HUMAN_STAND_MOBILE", 0, true)
end)

RegisterNetEvent("tgiann-phone:posResult")
AddEventHandler("tgiann-phone:posResult", function(data)
    UiUtility.sendNuiMessage("posResult", data)
end)

RegisterNuiCallback("posClose", function(_, cb)
    closePos()
    cb("ok")
end)

RegisterNuiCallback("posNearby", function(_, cb)
    if not ClientState.posOpen then return cb({}) end
    cb(lib.callback.await("tgiann-phone:posNearby", false) or {})
end)

RegisterNuiCallback("posCharge", function(data, cb)
    if not ClientState.posOpen or type(data) ~= "table" then return cb({ ok = false, error = "UI_BILLING_MSG_FAILED" }) end
    local target = tonumber(data.target)
    if not target then return cb({ ok = false, error = "UI_BILLING_MSG_NO_TARGET" }) end
    local result = lib.callback.await("tgiann-phone:posCharge", false, {
        senderType = data.senderType,
        senderId = data.senderId,
        amount = data.amount,
        label = data.label,
        target = target,
    })
    cb(result or { ok = false, error = "UI_BILLING_MSG_FAILED" })
end)
-- built from billingItems.tlua by cfx-lua-ls
