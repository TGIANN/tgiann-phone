Editable = {}

-- Called after a new phone account row is created
---@param account PhoneAccount
---@diagnostic disable-next-line: unused-local
function Editable.onAccountCreated(account)
end

-- Called when a player finishes the setup wizard (settings already saved)
---@param session PhoneSession
---@param settings table
---@diagnostic disable-next-line: unused-local
function Editable.onSetupCompleted(session, settings)
end

-- Called after a locked phone signs in to its account again (every other phone on that account is now locked)
---@param session PhoneSession
---@param account PhoneAccount
---@diagnostic disable-next-line: unused-local
function Editable.onDeviceSignedIn(session, account)
end

-- Called after a locked phone is erased (the account link is removed, the account itself stays untouched)
---@param session PhoneSession
---@param account PhoneAccount the account that was removed from the phone
---@diagnostic disable-next-line: unused-local
function Editable.onDeviceErased(session, account)
end

-- Called after a SIM card is inserted into a phone (number is already active)
---@param session PhoneSession
---@param number string
---@diagnostic disable-next-line: unused-local
function Editable.onSimInserted(session, number)
end

-- Called after a SIM card is removed from a phone (item is already given back)
---@param session PhoneSession
---@param number string
---@diagnostic disable-next-line: unused-local
function Editable.onSimRemoved(session, number)
end

-- Called after a player buys a new SIM card at the store (item is already in the inventory)
---@param xPlayer table
---@param number string
---@param price number
---@param moneyType "cash"|"bank"
---@diagnostic disable-next-line: unused-local
function Editable.onSimPurchased(xPlayer, number, price, moneyType)
end

-- Called after a player replaces a lost SIM at the store (older copies of the number are disabled)
---@param xPlayer table
---@param number string
---@param generation number
---@param price number
---@param moneyType "cash"|"bank"
---@diagnostic disable-next-line: unused-local
function Editable.onSimReplaced(xPlayer, number, generation, price, moneyType)
end

-- Called after a player buys a phone at the store (item is already in the inventory)
---@param xPlayer table
---@param itemName string
---@param price number
---@param moneyType "cash"|"bank"
---@diagnostic disable-next-line: unused-local
function Editable.onPhonePurchased(xPlayer, itemName, price, moneyType)
end

-- Called after a contact is created or updated
---@param session PhoneSession
---@param contact PhoneContact
---@diagnostic disable-next-line: unused-local
function Editable.onContactSaved(session, contact)
end

-- Called after a contact is deleted
---@param session PhoneSession
---@param id number
---@diagnostic disable-next-line: unused-local
function Editable.onContactDeleted(session, id)
end

-- Called after a chat message is sent (app: "sms" for the Messages app)
---@param app string
---@param session PhoneSession
---@param message PhoneMessage
---@diagnostic disable-next-line: unused-local
function Editable.onMessageSent(app, session, message)
end

-- Called when a call starts ringing (call = PhoneCall: id, owner number, participants)
---@param call PhoneCall
---@diagnostic disable-next-line: unused-local
function Editable.onCallStarted(call)
end

-- Called when a call ended for everyone (call.endReason: ended, cancelled, declined, noAnswer)
---@param call PhoneCall
---@diagnostic disable-next-line: unused-local
function Editable.onCallEnded(call)
end

-- Called after an TDrop was accepted and the contact saved to the receiver
---@param fromSession PhoneSession sender
---@param toSession PhoneSession receiver
---@param number string shared number
---@param name string shared display name
---@diagnostic disable-next-line: unused-local
function Editable.onTDropShared(fromSession, toSession, number, name)
end

-- Called after an TDrop note was accepted and copied to the receiver's notebook
---@param fromSession PhoneSession sender
---@param toSession PhoneSession receiver
---@param title string note title
---@diagnostic disable-next-line: unused-local
function Editable.onTDropNoteShared(fromSession, toSession, title)
end

-- Vehicles a character owns, for the "Owned vehicle" city tax. Change the query if your garage script
-- keeps vehicles in another table
---@param citizenid string
---@return number
function Editable.countVehicles(citizenid)
    return tgiCore.Vehicles.count(citizenid)
end

-- Houses a character owns, for the "Owned house" city tax. tgiann-house-old and esx_property are read
-- when they are installed, otherwise it returns 0. Add your own house script here
---@param citizenid string
---@return number
function Editable.countHouses(citizenid)
    if GetResourceState("esx_property") ~= "missing" then
        local properties = exports.esx_property:GetPlayerProperties(citizenid)
        local count = 0
        for _ in pairs(properties or {}) do count = count + 1 end
        return count
    end
    return 0
end

-- Grades of a framework job for the Billing app's Business tab (permissions and commission per grade)
---@param jobName string
---@return { grade: number, label: string }[]
function Editable.getJobGrades(jobName)
    return tgiCore.GetJobGrades(jobName)
end
