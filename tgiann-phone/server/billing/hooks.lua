---Live refreshes that come from outside the app: ownable membership changes and admin logo reviews.

BillingHooks = {}

---Sends the Business tab data of one business to every loaded phone that manages it.
---`notifyKey`: lang key sent as a notification to those managers, gets the business label.
---@param senderType BillingSenderType
---@param senderId string
---@param notifyKey? string
function BillingHooks.pushBusiness(senderType, senderId, notifyKey)
    if senderType == "player" then return end
    ---@type table<string, boolean>
    local notified = {}
    for source in pairs(BillingService.loaded) do
        local session = BillingService.readySession(source)
        local sender = session and BillingAuth.resolveManaged(session, senderType, senderId)
        if session and sender then
            TriggerClientEvent("tgiann-phone:billingDelta", source, { type = "business", business = BillingBusiness.overview(sender) })
            if notifyKey and not notified[session.citizenid] then
                notified[session.citizenid] = true
                BillingService.notify(session.citizenid, nil, t(notifyKey, sender.label), nil --[[@as number]], "business")
            end
        end
    end
end

---@param payload { keyName?: string }
local function onMembershipChanged(payload)
    if type(payload) ~= "table" or type(payload.keyName) ~= "string" then return end
    BillingService.pushBusinessSenders("ownable", payload.keyName)
end

CreateThread(function()
    for _, event in ipairs({ "businessBought", "businessOwnerChanged", "businessEmployeeAdded", "businessEmployeeRemoved", "businessClosed" }) do
        exports["tgiann-lib"]:RegisterOwnableHook(event, onMembershipChanged)
    end
end)
