---@alias PhoneVehicleState "garaged"|"out"|"impounded"

---@class (exact) PhoneVehicleGarage
---@field key string
---@field label string
---@field x number
---@field y number

---@class (exact) PhoneVehicleImpound
---@field reason? string
---@field fee number
---@field until? number epoch ms the police fine ends
---@field garage? PhoneVehicleGarage impound lot

---Vehicle as Garage shows it (garageList, GetPhoneVehicles export).
---@class (exact) PhoneVehicle
---@field plate string trimmed upper case
---@field model string spawn name ("" when the server can not resolve it)
---@field hash number signed model hash
---@field label? string display name when the framework knows it
---@field brand? string
---@field class? string
---@field state PhoneVehicleState
---@field garage? PhoneVehicleGarage
---@field fuel number 0-100
---@field engine number 0-100
---@field body number 0-100
---@field tank? number 0-100
---@field mileage? number km
---@field insurance? { daysLeft: number, towing: number }
---@field impound? PhoneVehicleImpound
---@field shared? { owner: string } shared with me, owner name
---@field sharedWith? { cid: string, name: string }[] my vehicle shared with others
---@field job? string
---@field nickname? string
---@field favorite boolean
---@field colors? { primary: number[] } rgb

---Server-side vehicle record: the UI shape plus what spawning and locating need.
---@class (exact) GarageEntry
---@field vehicle PhoneVehicle
---@field props table decoded vehicle properties (never sent to the UI)
---@field ownerCid string
---@field rawPlate? string plate exactly as the framework table stores it
---@field parked? { x: number, y: number } parked slot position (realparking)
---@field lastCoords? { x: number, y: number } last saved position (qbx)
---@field vehicleId? number qbx player_vehicles id
---@field entity? number live entity when the vehicle is out
---@field modelClass? number GTA vehicle class reported by the owner client during a valet check

---@class (exact) GarageLocation
---@field key string
---@field label string
---@field x number
---@field y number
---@field impound boolean
---@field fee? number
---@field kind "car"|"air"|"boat"|"any"
---@field jobs? string[]

---@class (exact) GarageBackend
---@field list fun(citizenid: string, job?: string, from?: vector3):GarageEntry[]
---@field canTakeOut fun():boolean
---@field takeOut fun(entry: GarageEntry, entity: number):boolean
---@field spawn? fun(source: number, entry: GarageEntry, point: { x: number, y: number, z: number, h: number }):number? backends that spawn the vehicle themselves (look, fuel, keys)

---@class (exact) PhoneGarageValetConfig
---@field enabled boolean
---@field basePrice number
---@field perKm number
---@field maxDistance number meters, 0 = no limit
---@field cooldownSeconds number
---@field spawnDistanceMin number meters
---@field spawnDistanceMax number meters
---@field allowImpounded boolean
---@field allowShared boolean

---@class (exact) PhoneGarageRemoteConfig
---@field enabled boolean
---@field range number meters
---@field actions { lock: boolean, lights: boolean, engine: boolean }
---@field lockSound? { name: string, volume?: number, maxDistance?: number } lock/unlock beep file (tgiann-sounds or interact-sound)

---@alias PhoneGarageKeySystem "auto"|"tgiann-hotwire"|"qbx_vehiclekeys"|"qb-vehiclekeys"|"wasabi_carlock"|"none"

---@class (exact) PhoneGarageConfig
---@field keys PhoneGarageKeySystem
---@field valet PhoneGarageValetConfig
---@field remote PhoneGarageRemoteConfig
---@field useTgiannRealparking boolean
