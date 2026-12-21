---Calls (configs/config.lua).
---@class (exact) PhoneCallsConfig
---@field ringSeconds number how long a call rings before it counts as missed
---@field maxParticipants number group call size limit
---@field summaryNotification boolean notification with the call length after every finished call
---@field sounds PhoneCallSounds
---@field voice PhoneCallVoiceConfig
---@field voicemail { active: boolean, maxSeconds: number, bitrate: number }
---@field recording { active: boolean, notifyOthers: boolean, radius: number, bitrate: number }
---@field fixedLines? PhoneFixedLine[] filled from the admin panel (shared/admin/lines.lua)
---@field keys { accept: PhoneCallKey, decline: PhoneCallKey }

---How one voice is heard by a phone (server/callVoice.lua → client/voice.lua).
---@class (exact) PhoneVoiceHear
---@field volume number
---@field submix "call"|"speaker"
---@field holder? number speaker phone source the voice comes out of (bystanders only)

---@class (exact) PhoneCallVoiceConfig
---@field callVolume number
---@field speakerRadius number
---@field speakerVolume number
---@field speakerBidirectional boolean players near a speaker phone are heard by the other side
---@field speakerSettings { fullVolumeDistance: number, edgeVolume: number, panStrength: number, effect: boolean, effectOverride?: table<string, number> }
---@field effect PhoneCallVoiceEffect

---Radio fx on the other side's voice; unknown keys are ignored.
---@class (exact) PhoneCallVoiceEffect
---@field active boolean false = call submix without the radio fx
---@field freq_low? number
---@field freq_hi? number
---@field rm_mod_freq? number
---@field rm_mix? number
---@field fudge? number
---@field o_freq_lo? number
---@field o_freq_hi? number

---One call sound effect.
---@class (exact) PhoneCallSound
---@field active boolean
---@field file string file name inside sounds/, must match ^[%w_%-]+%.ogg$
---@field volume number multiplier on the player's ringtone volume

---Incoming ring: the tone is the player's pick, only on/off and volume here.
---@class (exact) PhoneCallRingtoneSound
---@field active boolean
---@field volume number

---@class (exact) PhoneCallSounds
---@field ringtone PhoneCallRingtoneSound
---@field ringback PhoneCallSound
---@field connect PhoneCallSound
---@field ended PhoneCallSound
---@field busy PhoneCallSound
---@field operatorBusy PhoneCallSound
---@field operatorUnavailable PhoneCallSound
---@field voicemailGreeting PhoneCallSound
---@field voicemailBeep PhoneCallSound

---Call sounds sent to the UI: file is the name without .ogg.
---@alias PhoneCallSoundsUi table<string, { active: boolean, file?: string, volume: number }>

---Key and command answering the phone without the screen.
---@class (exact) PhoneCallKey
---@field key string default key (players rebind it in GTA settings)
---@field command string chat command doing the same

---Video calls (configs/apps/configCalls.lua).
---@class (exact) PhoneVideoCallsConfig
---@field active boolean
---@field maxParticipants number video streams between at most this many people
---@field effects { active: boolean, fps: number } face effects (on-device face tracker)
---@field quality { width: number, height: number, fps: number, maxBitrate: number }

---A WebRTC signaling message between two participants.
---@class (exact) PhoneVideoSignal
---@field from string sender's number
---@field type "offer"|"answer"|"ice"
---@field payload table

---@class (exact) PhoneFixedLine
---@field number string dialed number
---@field label string shown instead of a contact name
---@field jobs string[]
---@field onDuty? boolean only on-duty players ring
---@field showInContacts? boolean pinned at the top of the contacts list
---@field calls boolean players can call the line
---@field messages boolean players can text the line (job members answer in the Messages app's line tab)
---@field revealName boolean members see the caller's name (calls and messages)
---@field revealNumber boolean members see the caller's number (calls and messages)

---@alias PhoneCallStatus "ringing"|"active"|"voicemail"|"ended"
---@alias PhoneCallEndReason "ended"|"cancelled"|"declined"|"noAnswer"|"missed"|"taken"
---@alias PhoneCallParticipantState "ringing"|"joined"|"left"|"declined"|"missed"|"blocked"

---@class (exact) PhoneCallParticipant
---@field number string dialed number (fixed line: the line number)
---@field sources number[] phones ringing for this seat
---@field source? number the phone that holds the seat once joined
---@field answeredBy? string real number of the player who answered a fixed line
---@field line? PhoneFixedLine set when this seat is a fixed line
---@field invitedBy? string number that added this seat to a live call
---@field rang? table<number, true> fixed line: every phone it rang on (final state goes to them masked)
---@field state PhoneCallParticipantState
---@field muted boolean
---@field hold boolean
---@field speaker boolean
---@field video boolean camera on (WebRTC stream offered to the others)
---@field ringStartedAt number epoch ms
---@field joinedAt? number epoch ms
---@field endedAt? number epoch ms

---@class (exact) PhoneCallRecording
---@field by string recorder's seat number (fixed line: the line number)
---@field logNumber string number whose log row gets the url (fixed line: the member who answered)
---@field source number
---@field startedAt number
---@field url? string saved recording, filled in when it is uploaded

---Call state as one phone sees it (NUI "callState").
---@class (exact) PhoneCallView
---@field id number
---@field status PhoneCallStatus
---@field owner? string
---@field me? string this phone's number
---@field direction? "incoming"|"outgoing"
---@field invite? { by: string, count: number } this phone rings for an invite into a live call: who added it and how many are talking
---@field participants? { number: string, state: PhoneCallParticipantState, muted: boolean, hold: boolean, speaker: boolean, video: boolean, source?: number, avatarUrl?: string }[]
---@field video? boolean placed as a video call (cameras turn on when it connects)
---@field startedAt? number
---@field answeredAt? number
---@field endedAt? number
---@field endReason? PhoneCallEndReason
---@field phoneWasOpen? boolean client-side: the phone was already open when the state arrived
---@field answerBlocked? boolean client-side: this player is dead and config.dead.blockAnswer is on
---@field fixedLine? string label of the dialed fixed line
---@field lineCaller? { number: string, label: string } line member view: the caller's number as shown (alias when hidden) and name or "Caller"
---@field recording? { by: string }
---@field voicemail? { recording: boolean } caller side: greeting playing, then recording the message
---@field localCall? boolean client-side: a call that runs on this client only (lb-phone custom numbers)

---A message left for a number (tgiann_phone_voicemails).
---@class (exact) PhoneVoicemail
---@field id number
---@field number string who left it
---@field url string
---@field duration number ms
---@field time number epoch ms
---@field listened boolean

---One recents row (tgiann_phone_calls).
---@class (exact) PhoneCallLog
---@field id number
---@field number string the other side
---@field direction "incoming"|"outgoing"|"missed"|"blocked"
---@field time number epoch ms
---@field duration? number seconds talked (missed: seconds it rang)
---@field recordingUrl? string
