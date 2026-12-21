---Maps: position/route stream, waypoint, area lookups, postals, pins and Find hooks.

Maps = {}

local TRACK_INTERVAL = 500
local ROUTE_EVERY = 2
local MIN_MOVE = 1.0
local MIN_HEADING = 3.0
local AREA_MOVE = 5.0
local ARRIVE_DISTANCE = 25.0
local ETA_MIN_SPEED = 13.4
local TURN_CONFIRM = 2
local UTURN_CONFIRM = 3
local PIN_LABEL_MAX = 60
local PIN_TEXT_MAX = 200
local STYLES = { "day", "night" }

---@type table<integer, MapTurn>
local TURN_BY_DIRECTION = { "uturn", "straight", "left", "right", "straight", "left", "right" }

local CATEGORY_ICONS = {
    health = "hospital",
    police = "shield",
    fire = "flame",
    gas = "fuel",
    bank = "landmark",
    shop = "shopping-bag",
    food = "utensils",
    services = "wrench",
    entertainment = "ticket",
    transport = "plane",
    government = "building-2",
}

---@param value number
---@return number
local function round1(value)
    return math.floor(value * 10 + 0.5) / 10
end

---@param value any
---@return boolean
local function isFiniteNumber(value)
    return type(value) == "number" and value == value and value ~= math.huge and value ~= -math.huge
end

---@param value any
---@param max number
---@return string?
local function optText(value, max)
    if type(value) ~= "string" then return nil end
    value = tgiLib.trim(value)
    if value == "" then return nil end
    return value:sub(1, max)
end

---@type MapPostal[]
local postals = {}
local postalsRaw = LoadResourceFile(cache.resource, "data/postals.json")
local postalsDecoded = postalsRaw and json.decode(postalsRaw)
if type(postalsDecoded) == "table" then postals = postalsDecoded end

---@param x number
---@param y number
---@param list? MapPostal[]
---@return string?
function Maps.nearestPostal(x, y, list)
    list = list or postals
    local best, bestDist = nil, nil
    for i = 1, #list do
        local row = list[i]
        local dx, dy = row[2] - x, row[3] - y
        local dist = dx * dx + dy * dy
        if not bestDist or dist < bestDist then
            best, bestDist = row[1], dist
        end
    end
    return best
end

---@param a number
---@param b number
---@return number
function Maps.headingDelta(a, b)
    local delta = math.abs(a - b) % 360
    return delta > 180 and 360 - delta or delta
end

---`distance`: metres.
---`speed`: m/s.
---Returns `seconds`.
---@param distance number
---@param speed? number
---@return integer
function Maps.eta(distance, speed)
    local pace = speed or 0
    if pace < ETA_MIN_SPEED then pace = ETA_MIN_SPEED end
    return math.floor(distance / pace + 0.5)
end

---GenerateDirectionsToCoord flickers: 0/8 (recalculating) keep the last hint and a
---new hint needs a few samples in a row before it replaces the shown one.
---@param state MapsTurnState
---@param direction? integer
---@return MapTurn?
function Maps.debounceTurn(state, direction)
    local turn = direction and TURN_BY_DIRECTION[direction]
    if turn == nil then return state.committed end
    if turn == state.committed then
        state.pending = nil
        state.count = 0
        return state.committed
    end
    if turn == state.pending then
        state.count = state.count + 1
    else
        state.pending = turn
        state.count = 1
    end
    if state.count >= (turn == "uturn" and UTURN_CONFIRM or TURN_CONFIRM) then
        state.committed = turn
        state.pending = nil
        state.count = 0
    end
    return state.committed
end

---@param prev? MapPosition
---@param next MapPosition
---@return boolean
function Maps.positionChanged(prev, next)
    if not prev then return true end
    local dx, dy = next.x - prev.x, next.y - prev.y
    if dx * dx + dy * dy > MIN_MOVE * MIN_MOVE then return true end
    if Maps.headingDelta(prev.heading, next.heading) > MIN_HEADING then return true end
    return prev.street ~= next.street or prev.zone ~= next.zone or prev.postal ~= next.postal
end

local ROUTE_FIELDS = { "x", "y", "distance", "approximate", "eta", "street", "turn", "turnDistance", "arrived", "pathId" }

---@param prev? RouteInfo
---@param next RouteInfo
---@return boolean
function Maps.routeChanged(prev, next)
    if not prev then return true end
    if prev.active ~= next.active then return true end
    if not next.active then return false end
    for i = 1, #ROUTE_FIELDS do
        local key = ROUTE_FIELDS[i]
        if prev[key] ~= next[key] then return true end
    end
    return false
end

---@param x number
---@param y number
---@param z number
---@return MapInfoAt
local function areaAt(x, y, z)
    local streetHash = GetStreetNameAtCoord(x, y, z)
    local street = streetHash and streetHash ~= 0 and GetStreetNameFromHashKey(streetHash) or nil
    if street == "" then street = nil end
    local zoneCode = GetNameOfZone(x, y, z)
    local zone = nil
    if type(zoneCode) == "string" and zoneCode ~= "" then
        zone = GetFilenameForAudioConversation(zoneCode)
        if not zone or zone == "" or zone == "NULL" then zone = zoneCode end
    end
    return { street = street, zone = zone, postal = Maps.nearestPostal(x, y) }
end

---@type MapInfoAt
local area = {}
---@type vector3?
local areaCoords = nil

---`force`: refresh street/zone/postal even when the player barely moved.
---@param force boolean
---@return MapPosition
local function readPosition(force)
    local entity = cache.vehicle or cache.ped
    local coords = GetEntityCoords(entity)
    if force or not areaCoords or #(coords.xy - areaCoords.xy) > AREA_MOVE then
        area = areaAt(coords.x, coords.y, coords.z)
        areaCoords = coords
    end
    return {
        x = round1(coords.x),
        y = round1(coords.y),
        heading = math.floor((360.0 - GetEntityHeading(entity)) % 360.0 + 0.5) % 360,
        street = area.street,
        zone = area.zone,
        postal = area.postal,
        speed = round1(GetEntitySpeed(entity)),
    }
end

---@return vector3?
local function waypointCoords()
    if not IsWaypointActive() then return nil end
    local blip = GetFirstBlipInfoId(8)
    if not DoesBlipExist(blip) then return nil end
    return GetBlipInfoIdCoord(blip)
end

---@return MapPoint?
local function waypointPoint()
    local coords = waypointCoords()
    if not coords then return nil end
    return { x = round1(coords.x), y = round1(coords.y) }
end

---@type MapsTurnState
local turnState = { count = 0 }

-- The route line follows the game's own GPS route (the roads the minimap draws), sampled along its length
local PATH_POINTS = 120
local PATH_MIN_STEP = 10.0
local PATH_RESAMPLE = 20.0
---@type { target?: vector3, from?: vector3, path?: number[][], id: number }
local pathCache = { id = 0 }

-- GPS route kinds tried in order: the waypoint route, then the generic one
local PATH_KINDS = { 0, 1 }

---Points along the active GPS route, nil while the game has none (the map then draws a straight line).
---`length`: route length in metres.
---@param length number
---@return number[][]?
local function sampleGpsPath(length)
    local step = math.max(PATH_MIN_STEP, length / PATH_POINTS)
    for _, kind in ipairs(PATH_KINDS) do
        local points = {}
        local distance = 0.0
        while distance <= length do
            local found, pos = GetPosAlongGpsTypeRoute(true, distance, kind)
            if found and pos then points[#points + 1] = { round1(pos.x), round1(pos.y) } end
            distance = distance + step
        end
        if #points >= 2 then return points end
    end
    return nil
end

---Cached GPS path: sampled again when the waypoint changes or the player moved on.
---@param target vector3
---@param coords vector3
---@param length? number
---@return number[][]?, number
local function routePath(target, coords, length)
    local moved = not pathCache.from or #(coords.xy - pathCache.from.xy) > PATH_RESAMPLE
    local retarget = not pathCache.target or #(target.xy - pathCache.target.xy) > 1.0
    if not length then
        pathCache.path, pathCache.target, pathCache.from = nil, target, coords
    elseif moved or retarget then
        pathCache.path = sampleGpsPath(length)
        pathCache.target, pathCache.from = target, coords
        pathCache.id = pathCache.id + 1
    end
    return pathCache.path, pathCache.id
end

local function resetTurn()
    turnState.committed = nil
    turnState.pending = nil
    turnState.count = 0
end

---@return RouteInfo
local function buildRoute()
    local target = waypointCoords()
    if not target then
        resetTurn()
        return { active = false }
    end
    local entity = cache.vehicle or cache.ped
    local coords = GetEntityCoords(entity)
    local straight = #(coords.xy - target.xy)
    local point = { x = round1(target.x), y = round1(target.y) }
    if straight < ARRIVE_DISTANCE then
        SetWaypointOff()
        resetTurn()
        return { active = false, arrived = true, x = point.x, y = point.y }
    end

    local distance, approximate = nil, true
    if GetGpsBlipRouteFound() then
        local length = GetGpsBlipRouteLength()
        if length and length > 0 then
            distance = length
            approximate = false
        end
    end
    distance = math.floor(distance or straight + 0.5)

    local _, direction, _, junction = GenerateDirectionsToCoord(target.x, target.y, coords.z, true)
    local turn = Maps.debounceTurn(turnState, direction)
    local path, pathId = routePath(target, coords, not approximate and distance or nil)

    return {
        active = true,
        x = point.x,
        y = point.y,
        distance = distance,
        approximate = approximate,
        eta = Maps.eta(distance, GetEntitySpeed(entity)),
        street = area.street,
        turn = turn,
        turnDistance = turn and isFiniteNumber(junction) and math.floor(junction / 10 + 0.5) or nil,
        path = path,
        pathId = pathId,
    }
end

local trackWanted = false
local trackRunning = false
---@type MapPosition?
local lastPosition = nil
---@type RouteInfo?
local lastRoute = nil

---@return boolean
local function trackActive()
    return trackWanted and Phone.isOpen
end

local function startTracking()
    if trackRunning or not trackActive() then return end
    trackRunning = true
    CreateThread(function()
        local tick = 0
        while trackActive() do
            local position = readPosition(false)
            if Maps.positionChanged(lastPosition, position) then
                lastPosition = position
                UiUtility.sendNuiMessageAsync("mapsPosition", position)
            end
            if tick % ROUTE_EVERY == 0 then
                local route = buildRoute()
                if Maps.routeChanged(lastRoute, route) then
                    lastRoute = route
                    UiUtility.sendNuiMessageAsync("mapsRoute", route)
                end
            end
            tick = tick + 1
            Wait(TRACK_INTERVAL)
        end
        trackRunning = false
    end)
end

local BLIP_TYPE_COORD = 4
local BLIP_DEDUPE_DISTANCE = 10.0
local BLIP_VARIANT_COLOUR = 2
---Display modes that put a blip on the pause map.
local BLIP_MAIN_MAP_DISPLAY = { [2] = true, [3] = true, [4] = true, [6] = true, [8] = true, [10] = true }

---UI, player, vehicle and mission markers that never stand for a place.
local BLIP_DENY = {
    radar_higher = true,
    radar_level = true,
    radar_lower = true,
    radar_police_ped = true,
    radar_wanted_radius = true,
    radar_area_blip = true,
    radar_centre = true,
    radar_north = true,
    radar_waypoint = true,
    radar_radius_blip = true,
    radar_radius_outline_blip = true,
    radar_higher_ai = true,
    radar_lower_ai = true,
    radar_police_heli_spin = true,
    radar_police_plane_move = true,
    radar_empty = true,
    radar_script_objective = true,
    radar_police_chase = true,
    radar_police_heli = true,
    radar_cop_patrol = true,
    radar_cop_player = true,
    radar_cop_car = true,
    radar_enemy_heli_spin = true,
    radar_area_outline_blip = true,
    radar_centre_red = true,
    radar_centre_stroke = true,
    radar_level_inside = true,
    radar_bounty_hit_inside = true,
    radar_edge_pointer = true,
    radar_edge_crosstheline = true,
    radar_invisible = true,
    radar_creator = true,
    radar_creator_direction = true,
    radar_cratedrop_background = true,
    radar_passive = true,
    radar_usingmenu = true,
    radar_ai = true,
    radar_on_mission = true,
    radar_dead = true,
    radar_incapacitated = true,
    radar_aim = true,
    radar_friend = true,
    radar_random_character = true,
    radar_random_female = true,
    radar_random_male = true,
    radar_ped_r = true,
    radar_ped_e = true,
    radar_ped_gang_leader = true,
    radar_spawn_point_pickup = true,
    radar_tf_checkpoint = true,
    radar_placeholder_6 = true,
    radar_snitch = true,
    radar_snitch_red = true,
    radar_joyriders = true,
    radar_guncar = true,
}

local BLIP_DENY_PREFIXES = {
    "radar_numbered_", "radar_roulette_", "radar_weapon_", "radar_pickup_", "radar_objective_", "radar_mission_",
    "radar_onmission_", "radar_gang_", "radar_playerstate_", "radar_friend_", "radar_player_", "radar_mp_",
    "radar_capture_", "radar_target_", "radar_sm_wp", "radar_nhp_", "radar_bat_wp", "radar_acsr_wp",
    "radar_arena_trap_", "radar_corner_number_", "radar_temp_", "radar_ex_vech_", "radar_adversary",
    "radar_handcuff", "radar_custody_", "radar_green_and_", "radar_net_player", "radar_overlay_", "radar_cash_",
    "radar_crim_", "radar_driving_", "radar_shield_", "radar_property_takeover",
}

---Sprites with a known meaning; these win over the deny list.
---@type table<string, MapBlipLabel>
local BLIP_LABELS = {
    radar_hospital = { labelKey = "MAPS_BLIP_HOSPITAL", category = "health" },
    radar_weapon_health = { labelKey = "MAPS_BLIP_MEDICAL", category = "health" },
    radar_crim_drugs = { labelKey = "MAPS_BLIP_PHARMACY", category = "health" },
    radar_police_station = { labelKey = "MAPS_BLIP_POLICE", category = "police" },
    radar_police_station_blue = { labelKey = "MAPS_BLIP_POLICE", category = "police" },
    radar_fire_station = { labelKey = "MAPS_BLIP_FIRE", category = "fire" },
    radar_hot_property = { labelKey = "MAPS_BLIP_FIRE", category = "fire" },
    radar_fire = { labelKey = "MAPS_BLIP_FIRE", category = "fire" },
    radar_jerry_can = { labelKey = "MAPS_BLIP_GAS", category = "gas" },
    radar_financier_strand = { labelKey = "MAPS_BLIP_BANK", category = "bank" },
    radar_crim_holdups = { labelKey = "MAPS_BLIP_STORE", category = "shop" },
    radar_clothes_store = { labelKey = "MAPS_BLIP_CLOTHING", category = "shop" },
    radar_barber = { labelKey = "MAPS_BLIP_BARBER", category = "shop" },
    radar_tattoo = { labelKey = "MAPS_BLIP_TATTOO", category = "shop" },
    radar_gun_shop = { labelKey = "MAPS_BLIP_AMMUNATION", category = "shop" },
    radar_shootingrange_gunshop = { labelKey = "MAPS_BLIP_AMMUNATION", category = "shop" },
    radar_smoke_shop = { labelKey = "MAPS_BLIP_SMOKE_SHOP", category = "shop" },
    radar_getaway_car = { labelKey = "MAPS_BLIP_CAR_DEALER", category = "shop" },
    radar_vehicle_for_sale = { labelKey = "MAPS_BLIP_CAR_DEALER", category = "shop" },
    radar_car_showroom = { labelKey = "MAPS_BLIP_CAR_DEALER", category = "shop" },
    radar_car_showroom_simeon = { labelKey = "MAPS_BLIP_CAR_DEALER", category = "shop" },
    radar_luxury_car_showroom = { labelKey = "MAPS_BLIP_CAR_DEALER", category = "shop" },
    radar_burger_shot = { labelKey = "MAPS_BLIP_BURGER_SHOT", category = "food" },
    radar_cluckin_bell = { labelKey = "MAPS_BLIP_CLUCKIN_BELL", category = "food" },
    radar_pizza_this = { labelKey = "MAPS_BLIP_PIZZA", category = "food" },
    radar_restaurant = { labelKey = "MAPS_BLIP_RESTAURANT", category = "food" },
    radar_taco_van = { labelKey = "MAPS_BLIP_FOOD_TRUCK", category = "food" },
    radar_drive_thru = { labelKey = "MAPS_BLIP_DRIVE_THRU", category = "food" },
    radar_car_mod_shop = { labelKey = "MAPS_BLIP_LS_CUSTOMS", category = "services" },
    radar_bennys = { labelKey = "MAPS_BLIP_BENNYS", category = "services" },
    radar_repair = { labelKey = "MAPS_BLIP_MECHANIC", category = "services" },
    radar_car_wash = { labelKey = "MAPS_BLIP_CAR_WASH", category = "services" },
    radar_garage = { labelKey = "MAPS_BLIP_GARAGE", category = "services" },
    radar_multistorey_garage = { labelKey = "MAPS_BLIP_GARAGE", category = "services" },
    radar_tow_truck = { labelKey = "MAPS_BLIP_IMPOUND", category = "services" },
    radar_real_estate = { labelKey = "MAPS_BLIP_REAL_ESTATE", category = "services" },
    radar_payphone = { labelKey = "MAPS_BLIP_PAYPHONE", category = "services" },
    radar_casino = { labelKey = "MAPS_BLIP_CASINO", category = "entertainment" },
    radar_casino_table_games = { labelKey = "MAPS_BLIP_CASINO", category = "entertainment" },
    radar_bar = { labelKey = "MAPS_BLIP_BAR", category = "entertainment" },
    radar_biker_bar = { labelKey = "MAPS_BLIP_BAR", category = "entertainment" },
    radar_music_venue = { labelKey = "MAPS_BLIP_NIGHTCLUB", category = "entertainment" },
    radar_bat_club_property = { labelKey = "MAPS_BLIP_NIGHTCLUB", category = "entertainment" },
    radar_strip_club = { labelKey = "MAPS_BLIP_STRIP_CLUB", category = "entertainment" },
    radar_cinema = { labelKey = "MAPS_BLIP_CINEMA", category = "entertainment" },
    radar_comedy_club = { labelKey = "MAPS_BLIP_COMEDY_CLUB", category = "entertainment" },
    radar_gym = { labelKey = "MAPS_BLIP_GYM", category = "entertainment" },
    radar_arm_wrestling = { labelKey = "MAPS_BLIP_GYM", category = "entertainment" },
    radar_yoga = { labelKey = "MAPS_BLIP_YOGA", category = "entertainment" },
    radar_golf = { labelKey = "MAPS_BLIP_GOLF", category = "entertainment" },
    radar_tennis = { labelKey = "MAPS_BLIP_TENNIS", category = "entertainment" },
    radar_bowling = { labelKey = "MAPS_BLIP_BOWLING", category = "entertainment" },
    radar_arcade = { labelKey = "MAPS_BLIP_ARCADE", category = "entertainment" },
    radar_fairground = { labelKey = "MAPS_BLIP_FAIRGROUND", category = "entertainment" },
    radar_shooting_range = { labelKey = "MAPS_BLIP_SHOOTING_RANGE", category = "entertainment" },
    radar_airport = { labelKey = "MAPS_BLIP_AIRPORT", category = "transport" },
    radar_flight_school = { labelKey = "MAPS_BLIP_FLIGHT_SCHOOL", category = "transport" },
    radar_helipad = { labelKey = "MAPS_BLIP_HELIPAD", category = "transport" },
    radar_hangar = { labelKey = "MAPS_BLIP_HANGAR", category = "transport" },
    radar_boat = { labelKey = "MAPS_BLIP_BOATS", category = "transport" },
    radar_dock = { labelKey = "MAPS_BLIP_MARINA", category = "transport" },
    radar_bus = { labelKey = "MAPS_BLIP_BUS", category = "transport" },
    radar_taxi = { labelKey = "MAPS_BLIP_TAXI", category = "transport" },
    radar_downtown_cab = { labelKey = "MAPS_BLIP_TAXI", category = "transport" },
    radar_train = { labelKey = "MAPS_BLIP_TRAIN", category = "transport" },
    radar_train_subway = { labelKey = "MAPS_BLIP_TRAIN", category = "transport" },
    radar_cable_car = { labelKey = "MAPS_BLIP_CABLE_CAR", category = "transport" },
    radar_capture_the_usaflag = { labelKey = "MAPS_BLIP_CITY_HALL", category = "government" },
    radar_production_fake_id = { labelKey = "MAPS_BLIP_CITY_HALL", category = "government" },
    radar_info_icon = { labelKey = "MAPS_BLIP_JOB_CENTER", category = "government" },
    radar_handcuffs_closed_bikers = { labelKey = "MAPS_BLIP_PRISON", category = "government" },
    radar_handcuffs_closed_vagos = { labelKey = "MAPS_BLIP_PRISON", category = "government" },
}

---@param name string
---@return boolean
local function blipDenied(name)
    if BLIP_LABELS[name] then return false end
    if BLIP_DENY[name] then return true end
    for i = 1, #BLIP_DENY_PREFIXES do
        local prefix = BLIP_DENY_PREFIXES[i]
        if name:sub(1, #prefix) == prefix then return true end
    end
    return false
end

---"radar_bat_cargo" -> "Bat Cargo".
---@param name string
---@return string
function Maps.humanizeBlipName(name)
    local words = name:gsub("^radar_", ""):gsub("_", " ")
    return (words:gsub("(%w)(%w*)",
        ---@param first string
        ---@param rest string
        ---@return string
        function(first, rest) return first:upper() .. rest end))
end

---Sprite id -> radar name, only for sprites that can be a place.
---@type table<integer, string>
local blipScanSprites = {}
for name, ids in pairs(PhoneBlipSprites) do
    if not blipDenied(name) then
        for i = 1, #ids do blipScanSprites[ids[i]] = name end
    end
end

---@type table<integer, string>
local hudHexByIndex = {}
---@type table<integer, integer>
local hudIndexByColour = {}

---@param blip integer
---@return string
local function blipHex(blip)
    local colour = GetBlipColour(blip)
    local hudIndex = colour ~= BLIP_VARIANT_COLOUR and hudIndexByColour[colour] or nil
    if not hudIndex then
        hudIndex = GetBlipHudColour(blip)
        if colour ~= BLIP_VARIANT_COLOUR then hudIndexByColour[colour] = hudIndex end
    end
    local hex = hudHexByIndex[hudIndex]
    if not hex then
        local r, g, b = GetHudColour(hudIndex)
        hex = ("#%02x%02x%02x"):format(r, g, b)
        hudHexByIndex[hudIndex] = hex
    end
    return hex
end

---@param kept vector3[]
---@param coords vector3
---@return boolean
local function nearKept(kept, coords)
    for i = 1, #kept do
        local dx, dy = kept[i].x - coords.x, kept[i].y - coords.y
        if dx * dx + dy * dy < BLIP_DEDUPE_DISTANCE * BLIP_DEDUPE_DISTANCE then return true end
    end
    return false
end

---One pass over the blip pool: static coordinate blips shown on the pause map become places.
---@return MapPlace[]
function Maps.collectBlipPlaces()
    local places = {}
    for sprite, name in pairs(blipScanSprites) do
        ---@type vector3[]
        local kept = {}
        local blip = GetFirstBlipInfoId(sprite)
        while DoesBlipExist(blip) do
            if GetBlipInfoIdType(blip) == BLIP_TYPE_COORD
                and GetBlipInfoIdEntityIndex(blip) == 0
                and BLIP_MAIN_MAP_DISPLAY[GetBlipInfoIdDisplay(blip)] then
                local coords = GetBlipInfoIdCoord(blip)
                if isFiniteNumber(coords.x) and isFiniteNumber(coords.y) and not nearKept(kept, coords) then
                    kept[#kept + 1] = coords
                    local label = BLIP_LABELS[name]
                    places[#places + 1] = {
                        id = ("blip:%d:%d"):format(sprite, #kept),
                        name = label and t(label.labelKey) or Maps.humanizeBlipName(name),
                        x = round1(coords.x),
                        y = round1(coords.y),
                        category = label and label.category or "other",
                        icon = "blip:" .. name,
                        color = blipHex(blip),
                        source = "blip",
                    }
                end
            end
            blip = GetNextBlipInfoId(sprite)
        end
    end
    table.sort(places,
        ---@param a { id: string }
        ---@param b { id: string }
        ---@return boolean
        function(a, b) return a.id < b.id end)
    return places
end

---@type table<string, MapPin>
local pins = {}
local pinsQueued = false

---@return MapPlace[]
local function pinPlaces()
    ---@type MapPlace[]
    local list = {}
    for _, pin in pairs(pins) do
        list[#list + 1] = pin.place
    end
    table.sort(list,
        ---@param a { id: string }
        ---@param b { id: string }
        ---@return boolean
        function(a, b) return a.id < b.id end)
    return list
end

local function pushPins()
    if pinsQueued or not ClientState.uiLoaded then return end
    pinsQueued = true
    CreateThread(function()
        Wait(0)
        pinsQueued = false
        UiUtility.sendNuiMessage("mapsPins", { pins = pinPlaces() })
    end)
end

---@param id any
---@return string?
local function pinKey(id)
    if type(id) == "number" then id = tostring(id) end
    if type(id) ~= "string" or id == "" then return nil end
    return id:sub(1, 64)
end

---@param key string
---@param data table
---@return MapPlace?, string?
local function buildPin(key, data)
    if not isFiniteNumber(data.x) or not isFiniteNumber(data.y) then return nil, "invalid coords" end
    if math.abs(data.x) > 20000 or math.abs(data.y) > 20000 then return nil, "invalid coords" end
    local label = optText(data.label, PIN_LABEL_MAX)
    if not label then return nil, "missing label" end
    local category = optText(data.category, 40)
    return {
        id = "pin:" .. key,
        name = label,
        x = data.x + 0.0,
        y = data.y + 0.0,
        category = category,
        description = optText(data.description, PIN_TEXT_MAX),
        icon = optText(data.icon, PIN_TEXT_MAX) or (category and CATEGORY_ICONS[category]),
        source = "pin",
    }
end

---Returns `ok`, `err`.
---@param id string|number
---@param data MapPinInput
---@param resource string
---@return boolean, string?
function Maps.addPin(id, data, resource)
    local key = pinKey(id)
    if not key then return false, "missing id" end
    if type(data) ~= "table" then return false, "missing data" end
    local existing = pins[key]
    if existing and existing.owner ~= resource then return false, "id used by another resource" end
    local place, err = buildPin(key, data)
    if not place then return false, err end
    pins[key] = { owner = resource, place = place }
    pushPins()
    return true
end

---Returns `ok`, `err`.
---@param id string|number
---@param patch table
---@param resource string
---@return boolean, string?
function Maps.updatePin(id, patch, resource)
    local key = pinKey(id)
    local existing = key and pins[key]
    if not key or not existing then return false, "pin not found" end
    if existing.owner ~= resource then return false, "pin owned by another resource" end
    if type(patch) ~= "table" then return false, "missing data" end
    local current = existing.place
    -- `patch` comes from another resource: any field it gives replaces the place's.
    ---@type table<string, any>
    local merged = {
        x = current.x,
        y = current.y,
        label = current.name,
        description = current.description,
        icon = current.icon,
        category = current.category,
    }
    for field in pairs(merged) do
        if patch[field] ~= nil then merged[field] = patch[field] end
    end
    local place, err = buildPin(key, merged)
    if not place then return false, err end
    existing.place = place
    pushPins()
    return true
end

---Returns `ok`, `err`.
---@param id string|number
---@param resource string
---@return boolean, string?
function Maps.removePin(id, resource)
    local key = pinKey(id)
    local existing = key and pins[key]
    if not key or not existing then return false, "pin not found" end
    if existing.owner ~= resource then return false, "pin owned by another resource" end
    pins[key] = nil
    pushPins()
    return true
end

AddEventHandler("onResourceStop", function(resource)
    if resource == cache.resource then return end
    local removed = false
    for key, pin in pairs(pins) do
        if pin.owner == resource then
            pins[key] = nil
            removed = true
        end
    end
    if removed then pushPins() end
end)

---@param data any
---@return number?, number?
local function readPoint(data)
    if type(data) ~= "table" then return nil, nil end
    local x, y = tonumber(data.x), tonumber(data.y)
    if not x or not y then return nil, nil end
    if not isFiniteNumber(x) or not isFiniteNumber(y) then return nil, nil end
    if math.abs(x) > 20000 or math.abs(y) > 20000 then return nil, nil end
    return x, y
end

---@return MapPlace[]
local function allPlaces()
    local places = Maps.collectBlipPlaces()
    local pinList = pinPlaces()
    for i = 1, #pinList do
        places[#places + 1] = pinList[i]
    end
    return places
end

RegisterNuiCallback("mapsPlaces", function(_, cb)
    cb({ places = allPlaces() })
end)

RegisterNuiCallback("mapsBoot", function(_, cb)
    local position = readPosition(true)
    lastPosition = position
    lastRoute = nil
    ---@type MapsBootData
    local boot = {
        position = position,
        waypoint = waypointPoint(),
        places = allPlaces(),
        postals = postals,
        tileUrl = config.maps.tileUrl ~= "" and config.maps.tileUrl or nil,
        maxNativeZoom = config.maps.maxNativeZoom or 5,
        styles = STYLES,
        maxSavedPlaces = config.maps.maxSavedPlaces or 50,
        lostModeMessageMax = config.maps.lostModeMessageMax or 120,
    }
    if boot.waypoint == nil then boot.waypoint = json.null end
    if boot.tileUrl == nil then boot.tileUrl = json.null end
    cb(boot)
end)

RegisterNuiCallback("mapsTrack", function(data, cb)
    trackWanted = type(data) == "table" and data.on == true
    if trackWanted then
        lastPosition = nil
        lastRoute = nil
        startTracking()
    end
    cb({ ok = true })
end)

RegisterNuiCallback("mapsSetWaypoint", function(data, cb)
    local x, y = readPoint(data)
    if not x or not y then return cb({ ok = false }) end
    SetNewWaypoint(x + 0.0, y + 0.0)
    resetTurn()
    lastRoute = nil
    cb({ ok = true })
end)

RegisterNuiCallback("mapsClearWaypoint", function(_, cb)
    if IsWaypointActive() then SetWaypointOff() end
    resetTurn()
    lastRoute = { active = false }
    UiUtility.sendNuiMessageAsync("mapsRoute", lastRoute)
    cb({ ok = true })
end)

RegisterNuiCallback("mapsHere", function(_, cb)
    local coords = GetEntityCoords(cache.ped)
    local info = areaAt(coords.x, coords.y, coords.z)
    cb({ x = coords.x, y = coords.y, street = info.street, zone = info.zone })
end)

RegisterNuiCallback("mapsInfoAt", function(data, cb)
    local x, y = readPoint(data)
    if not x or not y then return cb({}) end
    local found, z = GetGroundZFor_3dCoord(x + 0.0, y + 0.0, 1000.0, false)
    if not found then z = 30.0 end
    cb(areaAt(x + 0.0, y + 0.0, z))
end)

local peopleWanted = false
local peopleWatching = false

---Keeps the server people stream in step with the UI's wish and the phone being open.
local function syncPeopleWatch()
    local on = peopleWanted and Phone.isOpen
    if on == peopleWatching then return end
    peopleWatching = on
    lib.callback.await("tgiann-phone:mapsPeopleWatch", false, { on = on })
end

RegisterNuiCallback("mapsPeopleWatch", function(data, cb)
    peopleWanted = type(data) == "table" and data.on == true
    peopleWatching = peopleWanted and Phone.isOpen
    cb(lib.callback.await("tgiann-phone:mapsPeopleWatch", false, { on = peopleWatching }))
end)

AddEventHandler("tgiann-phone:hook:visibility", function(open)
    if open then startTracking() end
    CreateThread(syncPeopleWatch)
end)

local SERVER_CALLBACKS = {
    "mapsSavedList",
    "mapsSavedAdd",
    "mapsSavedUpdate",
    "mapsSavedDelete",
    "mapsPeopleBoot",
    "mapsShareStart",
    "mapsShareStop",
    "mapsShareRequest",
    "mapsShareRespond",
    "mapsDevicesBoot",
    "mapsDevicePlaySound",
    "mapsDeviceLostMode",
}

for i = 1, #SERVER_CALLBACKS do
    local name = SERVER_CALLBACKS[i]
    RegisterNuiCallback(name, function(data, cb)
        cb(lib.callback.await("tgiann-phone:" .. name, false, data))
    end)
end

RegisterNetEvent("tgiann-phone:mapsPeople")
AddEventHandler("tgiann-phone:mapsPeople", function(people)
    UiUtility.sendNuiMessageAsync("mapsPeople", { people = type(people) == "table" and people or {} })
end)

RegisterNetEvent("tgiann-phone:mapsSharesChanged")
AddEventHandler("tgiann-phone:mapsSharesChanged", function()
    UiUtility.sendNuiMessageAsync("mapsSharesChanged", {})
end)

RegisterNetEvent("tgiann-phone:lostModeChanged")
AddEventHandler("tgiann-phone:lostModeChanged", function(lostMode)
    UiUtility.sendNuiMessageAsync("lostModeChanged", { lostMode = type(lostMode) == "table" and lostMode or json.null })
end)

local soundUntil = 0
local soundPlaying = false

RegisterNetEvent("tgiann-phone:mapsDeviceSound")
AddEventHandler("tgiann-phone:mapsDeviceSound", function()
    local sound = config.maps.deviceSound
    soundUntil = GetGameTimer() + (sound.duration or 10) * 1000
    if soundPlaying then return end
    soundPlaying = true
    CreateThread(function()
        local soundId = GetSoundId()
        PlaySoundFromEntity(soundId, sound.name, cache.ped, sound.set, true, 0)
        while GetGameTimer() < soundUntil do
            if HasSoundFinished(soundId) then
                PlaySoundFromEntity(soundId, sound.name, cache.ped, sound.set, true, 0)
            end
            Wait(250)
        end
        StopSound(soundId)
        ReleaseSoundId(soundId)
        soundPlaying = false
    end)
end)
