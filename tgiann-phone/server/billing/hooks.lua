local __tlua_m = {} __tlua = __tlua or {} __tlua['tgiann-phone/server/billing/hooks'] = __tlua_m; ---Live refreshes that come from outside the app: ownable membership changes and admin logo reviews.
local BillingService = __tlua['tgiann-phone/server/billing/service'].BillingService;

local BillingBusiness = __tlua['tgiann-phone/server/billing/business'].BillingBusiness;

local BillingAuth = __tlua['tgiann-phone/server/billing/auth'].BillingAuth;

local BillingHooks = {} __tlua_m.BillingHooks = BillingHooks;

---Sends the Business tab data of one business to every loaded phone that manages it.
---@param notifyKey? string lang key sent as a notification to those managers, gets the business label
function BillingHooks.pushBusiness(senderType, senderId, notifyKey)
    if senderType == "player" then return end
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

local function onMembershipChanged(payload)
    if type(payload) ~= "table" or type(payload.keyName) ~= "string" then return end
    BillingService.pushBusinessSenders("ownable", payload.keyName)
end

CreateThread(function()
    for _, event in ipairs({ "businessBought", "businessOwnerChanged", "businessEmployeeAdded", "businessEmployeeRemoved", "businessClosed" }) do
        exports["tgiann-lib"]:RegisterOwnableHook(event, onMembershipChanged)
    end
end)
-- built from hooks.tlua by cfx-lua-ls
