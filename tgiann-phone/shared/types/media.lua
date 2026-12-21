---Camera app tuning (admin panel, App settings).
---@class (exact) PhoneCameraConfig
---@field maxVideoSeconds number hard limit for a single recording
---@field voice { active: boolean, radius: number, bitrate: number, transferBps: number } nearby-voice capture (tgiann-voice-lib)

---Voice Recorder app tuning (configs/config.lua).
---@class (exact) PhoneVoiceRecorderConfig
---@field active boolean
---@field radius number meters around the player whose voices get recorded
---@field bitrate number opus bitrate of the recording
---@field maxSeconds number hard limit for a single recording
---@field maxRecordings number recordings a phone can keep

---A saved voice memo (Voice Recorder app).
---@class (exact) PhoneVoiceMemo
---@field id number
---@field name string
---@field url string hosted voice file
---@field duration number ms
---@field folderId? number
---@field createdAt number epoch ms

---@class (exact) PhoneVoiceRecordStart : PhoneOkResult
---@field maxSeconds? number
