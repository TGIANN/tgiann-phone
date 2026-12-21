-- Checks of the Phone tab (data/phone.json) and of the item names of every panel feature.

---The fields of data/phone.json these rules read.
---@alias PhoneAdminPhoneRecord { openPhoneKey?: string, foldPhoneKey?: string, lookWhileOpen?: PhoneLookWhileOpenConfig, battery?: PhoneBatteryConfig }

---The fields of data/billing.json these rules read.
---@alias PhoneAdminBillingRecord { paperItem?: PhoneBillingPaperItem, pos?: PhoneBillingPos }

-- one key per phone action: two binds on one key would both fire
AdminPanel.Rule("phone",
    ---@param record? PhoneAdminPhoneRecord
    function(record)
        if not record then return true end
        local look = record.lookWhileOpen
        local hold = look and look.active and look.holdToLook and look.holdToLook.active and look.holdToLook.key or nil
        local keys = { record.openPhoneKey, record.foldPhoneKey, hold }
        for i = 1, #keys do
            for j = i + 1, #keys do
                if keys[i] and keys[i] == keys[j] then return false, "UI_ADMIN_ERR_KEY_TAKEN" end
            end
        end
        local battery, powerbank = record.battery, record.battery and record.battery.powerbank
        local item = battery and battery.active and powerbank and powerbank.active and powerbank.item or false
        if not UseableItemsFree({ batteryPowerbank = item }) then return false, "UI_ADMIN_ERR_ITEM_TAKEN" end
        return true
    end)

AdminPanel.Rule("billing",
    ---@param record? PhoneAdminBillingRecord
    function(record)
        if not record then return true end
        local paper, pos = record.paperItem, record.pos
        local wanted = { billingPaper = paper and paper.active and paper.itemName or false, billingPos = pos and pos.active and pos.itemName or false }
        if not UseableItemsFree(wanted) then return false, "UI_ADMIN_ERR_ITEM_TAKEN" end
        return true
    end)
