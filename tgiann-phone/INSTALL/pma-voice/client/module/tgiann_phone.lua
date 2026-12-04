-- tgiann-phone call audio: the phone decides who hears whom on its own
-- (Mumble natives); pma-voice only has to keep the phone's send targets in
-- the voice target across its proximity refresh, exactly like a pma call.
RegisterNetEvent("tgiann-phone:voiceTargets")
AddEventHandler("tgiann-phone:voiceTargets", function(targets)
    callData = targets
    if radioPressed then
        addVoiceTargets(radioData, callData)
    end
end)
