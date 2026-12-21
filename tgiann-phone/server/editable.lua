---@diagnostic disable: unused-local
Editable = {}

-- Called after a new phone account row is created
---@diagnostic disable-next-line: unused-local
---@param account PhoneAccount
function Editable.onAccountCreated(account)
end

-- Called when a player finishes the setup wizard (settings already saved)
---@diagnostic disable-next-line: unused-local
---@param session PhoneSession
---@param settings table
function Editable.onSetupCompleted(session, settings)
end

-- Called after a locked phone signs in to its account again (every other phone on that account is now locked)
---@diagnostic disable-next-line: unused-local
---@param session PhoneSession
---@param account PhoneAccount
function Editable.onDeviceSignedIn(session, account)
end

-- Called after a locked phone is erased (the account link is removed, the account itself stays untouched)
---`account`: the account that was removed from the phone.
---@diagnostic disable-next-line: unused-local
---@param session PhoneSession
---@param account PhoneAccount
function Editable.onDeviceErased(session, account)
end

-- Called after a SIM card is inserted into a phone (number is already active)
---@diagnostic disable-next-line: unused-local
---@param session PhoneSession
---@param number string
function Editable.onSimInserted(session, number)
end

-- Called after a SIM card is removed from a phone (item is already given back)
---@diagnostic disable-next-line: unused-local
---@param session PhoneSession
---@param number string
function Editable.onSimRemoved(session, number)
end

-- Called after a player buys a new SIM card at the store (item is already in the inventory)
---@diagnostic disable-next-line: unused-local
---@param xPlayer table
---@param number string
---@param price number
---@param moneyType "cash"|"bank"
function Editable.onSimPurchased(xPlayer, number, price, moneyType)
end

-- Called after a player replaces a lost SIM at the store (older copies of the number are disabled)
---@diagnostic disable-next-line: unused-local
---@param xPlayer table
---@param number string
---@param generation number
---@param price number
---@param moneyType "cash"|"bank"
function Editable.onSimReplaced(xPlayer, number, generation, price, moneyType)
end

-- Called after a player buys a phone at the store (item is already in the inventory)
---@diagnostic disable-next-line: unused-local
---@param xPlayer table
---@param itemName string
---@param price number
---@param moneyType "cash"|"bank"
function Editable.onPhonePurchased(xPlayer, itemName, price, moneyType)
end

-- Called after a contact is created or updated
---@diagnostic disable-next-line: unused-local
---@param session PhoneSession
---@param contact PhoneContact
function Editable.onContactSaved(session, contact)
end

-- Called after a contact is deleted
---@diagnostic disable-next-line: unused-local
---@param session PhoneSession
---@param id number
function Editable.onContactDeleted(session, id)
end

-- Called after a chat message is sent (app: "sms" for the Messages app)
---@diagnostic disable-next-line: unused-local
---@param app string
---@param session PhoneSession
---@param message PhoneMessage
function Editable.onMessageSent(app, session, message)
end

-- Called when a call starts ringing (call = PhoneCall: id, owner number, participants)
---@diagnostic disable-next-line: unused-local
---@param call PhoneCall
function Editable.onCallStarted(call)
end

-- Called when a call ended for everyone (call.endReason: ended, cancelled, declined, noAnswer)
---@diagnostic disable-next-line: unused-local
---@param call PhoneCall
function Editable.onCallEnded(call)
end

-- Called after an TDrop was accepted and the contact saved to the receiver
---`fromSession`: sender.
---`toSession`: receiver.
---`number`: shared number.
---`name`: shared display name.
---@diagnostic disable-next-line: unused-local
---@param fromSession PhoneSession
---@param toSession PhoneSession
---@param number string
---@param name string
function Editable.onTDropShared(fromSession, toSession, number, name)
end

-- Called after an TDrop note was accepted and copied to the receiver's notebook
---`fromSession`: sender.
---`toSession`: receiver.
---`title`: note title.
---@diagnostic disable-next-line: unused-local
---@param fromSession PhoneSession
---@param toSession PhoneSession
---@param title string
function Editable.onTDropNoteShared(fromSession, toSession, title)
end

-- Vehicles a character owns, for the "Owned vehicle" city tax. Change the query if your garage script
-- keeps vehicles in another table
---@param citizenid string
---@return number
function Editable.countVehicles(citizenid)
    return tgiLib.Vehicles.count(citizenid)
end

-- Houses a character owns, for the "Owned house" city tax. tgiann-house-old and esx_property are read
-- when they are installed, otherwise it returns 0. Add your own house script here
---@param citizenid string
---@return number
function Editable.countHouses(citizenid)
    if IsResourceStarted("esx_property") then
        ---@type table?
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
    return tgiLib.GetJobGrades(jobName)
end
