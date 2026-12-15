





---@class MapPoint
---@field x number
---@field y number

---@class MapPosition : MapPoint
---@field heading number compass bearing in degrees, clockwise from north (0 = north, 90 = east)
---@field street? string
---@field zone? string
---@field postal? string
---@field speed? number m/s

---@class MapPlace
---@field id string "blip:<sprite>:<n>" or "pin:<pin id>"
---@field name string
---@field x number
---@field y number
---@field category? string
---@field description? string
---@field icon? string lucide icon name, image url or "blip:<radar name>"
---@field color? string "#rrggbb" blip colour
---@field source MapPlaceSource

---@class SavedPlace
---@field id number
---@field name string
---@field x number
---@field y number
---@field icon? string
---@field note? string
---@field createdAt number epoch ms

---@class RouteInfo
---@field active boolean
---@field x? number waypoint
---@field y? number waypoint
---@field distance? number metres by road (straight line when approximate)
---@field approximate? boolean
---@field eta? number seconds
---@field street? string street the player is on
---@field turn? MapTurn
---@field turnDistance? number metres to the next junction
---@field arrived? boolean
---@field path? number[][] { x, y } points along the game's GPS route
---@field pathId? number changes whenever the path is sampled again

---@class LocationShare
---@field id number
---@field number string
---@field name? string
---@field avatarUrl? string
---@field expiresAt number|nil epoch ms, nil = until stopped
---@field since number epoch ms

---@class ShareRequest
---@field id number
---@field number string
---@field name? string
---@field avatarUrl? string
---@field time number epoch ms

---@class PersonLocation
---@field number string
---@field x number
---@field y number
---@field heading? number
---@field updatedAt number epoch ms
---@field online boolean

---@class PhoneDeviceLostMode
---@field message string
---@field number? string

---@class PhoneDevice
---@field deviceId string
---@field label string
---@field isThis boolean
---@field online boolean
---@field x? number
---@field y? number
---@field updatedAt? number epoch ms
---@field lostMode PhoneDeviceLostMode|nil

---@class ChatLocationAttachment
---@field kind "location"
---@field x number
---@field y number
---@field label? string

---Postal row from data/postals.json: { code, x, y }.


---@class MapsBootData
---@field position MapPosition
---@field waypoint MapPoint|nil
---@field places MapPlace[] map blips + pins
---@field postals MapPostal[]
---@field tileUrl string|nil
---@field maxNativeZoom number
---@field styles MapStyle[]
---@field maxSavedPlaces number
---@field lostModeMessageMax number

---@class MapInfoAt
---@field street? string
---@field zone? string
---@field postal? string

---AddMapPin / UpdateMapPin input.
---@class MapPinInput
---@field x number
---@field y number
---@field label string
---@field description? string
---@field icon? string lucide icon name or image url
---@field category? string

---@class MapPin
---@field owner string resource that added the pin
---@field place MapPlace

---Debounce state of GenerateDirectionsToCoord turn hints.
---@class MapsTurnState
---@field committed? MapTurn
---@field pending? MapTurn
---@field count number

---Known blip sprite: lang key of its name and the place category.
---@class MapBlipLabel
---@field labelKey string
---@field category MapPlaceCategory

---@class PhoneMapsDeviceSoundConfig
---@field name string GTA sound name
---@field set string GTA sound set
---@field duration number seconds

---@class PhoneMapsConfig
---@field tileUrl? string tile url template with {style} {z} {x} {y}, nil = built-in tiles
---@field maxNativeZoom number
---@field maxSavedPlaces number
---@field peopleUpdateInterval number ms
---@field shareDurations MapShareDuration[]
---@field lostModeMessageMax number
---@field deviceSound PhoneMapsDeviceSoundConfig
-- built from maps.tlua by cfx-lua-ls
