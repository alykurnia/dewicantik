param(
    [int]$Port = 8080
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Web
Add-Type -AssemblyName System.Web.Extensions

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PublicDir = Join-Path $RootDir "public"
$DataDir = Join-Path $RootDir "data"
$DbPath = Join-Path $DataDir "db.json"

if (!(Test-Path $DataDir)) { New-Item -ItemType Directory -Path $DataDir -Force | Out-Null }
if (!(Test-Path $PublicDir)) { New-Item -ItemType Directory -Path $PublicDir -Force | Out-Null }

function New-Uuid {
    return [guid]::NewGuid().ToString()
}

function Get-IsoNow {
    return (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
}

function Get-Sha256([string]$Text) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($Text)
    $hash = $sha.ComputeHash($bytes)
    return ([System.BitConverter]::ToString($hash) -replace '-', '').ToLower()
}

function Encrypt-Secret([string]$PlainText) {
    if ([string]::IsNullOrEmpty($PlainText)) { return "" }
    $bytes = [System.Text.Encoding]::UTF8.GetBytes("iotmap_sec_v1:" + $PlainText)
    return [Convert]::ToBase64String($bytes)
}

function Create-SeedDatabase {
    $now = Get-Date
    $nowIso = $now.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    $t15s = $now.AddSeconds(-18).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    $t45s = $now.AddSeconds(-45).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    $t70s = $now.AddSeconds(-70).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    $t12m = $now.AddMinutes(-12).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    $t5d  = $now.AddDays(-5).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")

    $catWeather = New-Uuid
    $catAgri    = New-Uuid
    $catWater   = New-Uuid
    $catAir     = New-Uuid
    $catInd     = New-Uuid
    $catEnergy  = New-Uuid
    $catOther   = New-Uuid

    $brokerEmqx   = New-Uuid
    $brokerHive   = New-Uuid

    $devAws    = New-Uuid
    $devArr    = New-Uuid
    $devFarm   = New-Uuid
    $devWater  = New-Uuid
    $devAir    = New-Uuid
    $devEnergy = New-Uuid
    $devInd    = New-Uuid

    $topAwsSub   = New-Uuid
    $topAwsPub   = New-Uuid
    $topArrSub   = New-Uuid
    $topFarmSub  = New-Uuid
    $topWaterSub = New-Uuid
    $topAirSub   = New-Uuid
    $topEnergySub= New-Uuid
    $topIndSub   = New-Uuid

    $db = @{
        settings = @{
            appName = "Dashboard KMTek"
            offlineTimeoutSeconds = 120
            telemetryRetentionDays = 90
            mapDefaultLat = -2.5489
            mapDefaultLng = 113.9213
            mapDefaultZoom = 5
            mapDefaultLayer = "osm"
            defaultTheme = "light"
        }
        users = @(
            @{
                id = (New-Uuid)
                username = "admin"
                name = "System Administrator"
                email = "admin@geoiot.local"
                role = "Administrator"
                passwordHash = (Get-Sha256 "admin123")
                isActive = $true
                created_at = $t5d
            },
            @{
                id = (New-Uuid)
                username = "operator"
                name = "Field Operator"
                email = "operator@geoiot.local"
                role = "Operator"
                passwordHash = (Get-Sha256 "operator123")
                isActive = $true
                created_at = $t5d
            },
            @{
                id = (New-Uuid)
                username = "viewer"
                name = "Monitoring Viewer"
                email = "viewer@geoiot.local"
                role = "Viewer"
                passwordHash = (Get-Sha256 "viewer123")
                isActive = $true
                created_at = $t5d
            }
        )
        device_categories = @(
            @{ id = $catWeather; name = "Weather Station"; description = "Automatic weather and meteorological stations"; icon = "cloud-sun"; created_at = $t5d },
            @{ id = $catAgri; name = "Agriculture"; description = "Smart farming, soil moisture, and microclimate nodes"; icon = "sprout"; created_at = $t5d },
            @{ id = $catWater; name = "Water Monitoring"; description = "Hydrology, river level, and water quality sensors"; icon = "droplets"; created_at = $t5d },
            @{ id = $catAir; name = "Air Quality"; description = "PM2.5, CO2, and ambient gas monitoring units"; icon = "wind"; created_at = $t5d },
            @{ id = $catInd; name = "Industrial IoT"; description = "Factory telemetry, vibration, and PLC gateways"; icon = "cpu"; created_at = $t5d },
            @{ id = $catEnergy; name = "Energy Monitoring"; description = "Solar inverter, smart meter, and grid sensors"; icon = "zap"; created_at = $t5d },
            @{ id = $catOther; name = "Other"; description = "General purpose IoT nodes"; icon = "radio"; created_at = $t5d }
        )
        mqtt_brokers = @(
            @{
                id = $brokerEmqx
                name = "EMQX Public Broker"
                host = "broker.emqx.io"
                port = 8084
                protocol = "WSS"
                wsPath = "/mqtt"
                username = "emqx_client"
                password = (Encrypt-Secret "public_demo_key")
                client_id = "geoiot-hub-01"
                is_active = $true
                status = "connected"
                created_at = $t5d
            },
            @{
                id = $brokerHive
                name = "HiveMQ Cloud Cluster"
                host = "broker.hivemq.com"
                port = 8884
                protocol = "WSS"
                wsPath = "/mqtt"
                username = "hivemq_node"
                password = (Encrypt-Secret "hive_secret")
                client_id = "geoiot-hub-02"
                is_active = $false
                status = "disconnected"
                created_at = $t5d
            }
        )
        devices = @(
            @{
                id = $devAws
                device_id = "AWS-001"
                name = "AWS Mini Yogyakarta"
                description = "Automatic Weather Station measuring ambient temperature, humidity, wind speed, and rainfall."
                category_id = $catWeather
                manufacturer = "Mertani Tech"
                latitude = -7.795580
                longitude = 110.369490
                address = "Jl. Malioboro, Kota Yogyakarta, DIY"
                installation_date = "2026-08-14"
                is_active = $true
                is_archived = $false
                created_at = $t5d
                updated_at = $t15s
                last_config_change = $t5d
            },
            @{
                id = $devArr
                device_id = "MERTANI-ARR-001"
                name = "Automatic Rain Recorder Sleman"
                description = "Tipping bucket rain gauge monitoring precipitation intensity in northern Sleman basin."
                category_id = $catWeather
                manufacturer = "Mertani Tech"
                latitude = -7.685200
                longitude = 110.382100
                address = "Ngaglik, Kabupaten Sleman, DIY"
                installation_date = "2026-09-02"
                is_active = $true
                is_archived = $false
                created_at = $t5d
                updated_at = $t45s
                last_config_change = $t5d
            },
            @{
                id = $devFarm
                device_id = "FARM-001"
                name = "Smart Farming Lembang"
                description = "Soil moisture, EC, and NPK telemetry node for precision horticulture."
                category_id = $catAgri
                manufacturer = "AgriSense"
                latitude = -6.811400
                longitude = 107.617700
                address = "Lembang, Kabupaten Bandung Barat, Jawa Barat"
                installation_date = "2026-09-18"
                is_active = $true
                is_archived = $false
                created_at = $t5d
                updated_at = $t70s
                last_config_change = $t5d
            },
            @{
                id = $devWater
                device_id = "WATER-001"
                name = "Water Monitoring Kalimas"
                description = "Ultrasonic river level and pH/turbidity sensor station."
                category_id = $catWater
                manufacturer = "HydroNode"
                latitude = -7.257472
                longitude = 112.752090
                address = "Jembatan Merah, Surabaya, Jawa Timur"
                installation_date = "2026-10-01"
                is_active = $true
                is_archived = $false
                created_at = $t5d
                updated_at = $t12m
                last_config_change = $t5d
            },
            @{
                id = $devAir
                device_id = "AIR-001"
                name = "Air Quality Sudirman"
                description = "Urban ambient PM2.5, PM10, and CO2 monitoring station."
                category_id = $catAir
                manufacturer = "EnviroPulse"
                latitude = -6.208763
                longitude = 106.845599
                address = "Jl. Jend. Sudirman, Jakarta Pusat"
                installation_date = "2026-10-12"
                is_active = $true
                is_archived = $false
                created_at = $t5d
                updated_at = $t45s
                last_config_change = $t5d
            },
            @{
                id = $devEnergy
                device_id = "ENERGY-001"
                name = "Solar Microgrid Denpasar"
                description = "PV inverter and battery bank telemetry node."
                category_id = $catEnergy
                manufacturer = "SunGrid IoT"
                latitude = -8.670458
                longitude = 115.212629
                address = "Renon, Denpasar, Bali"
                installation_date = "2026-11-01"
                is_active = $true
                is_archived = $false
                created_at = $t5d
                updated_at = $t5d
                last_config_change = $t5d
            },
            @{
                id = $devInd
                device_id = "ESP32-SENSOR-001"
                name = "Gateway Cold Storage Makassar"
                description = "Industrial ESP32 gateway monitoring cold-chain warehouse temperature."
                category_id = $catInd
                manufacturer = "Espressif Custom"
                latitude = -5.147665
                longitude = 119.432732
                address = "Kawasan Industri Makassar, Sulawesi Selatan"
                installation_date = "2026-11-10"
                is_active = $true
                is_archived = $false
                created_at = $t5d
                updated_at = $t15s
                last_config_change = $t5d
            }
        )
        device_topics = @(
            @{ id = $topAwsSub; device_id = $devAws; broker_id = $brokerEmqx; topic = "mertani/aws/data"; topic_type = "Subscribe"; payload_format = "JSON"; created_at = $t5d },
            @{ id = $topAwsPub; device_id = $devAws; broker_id = $brokerEmqx; topic = "mertani/aws/command"; topic_type = "Publish"; payload_format = "JSON"; created_at = $t5d },
            @{ id = $topArrSub; device_id = $devArr; broker_id = $brokerEmqx; topic = "mertani/arr/sleman/data"; topic_type = "Subscribe"; payload_format = "JSON"; created_at = $t5d },
            @{ id = $topFarmSub; device_id = $devFarm; broker_id = $brokerEmqx; topic = "agrisense/lembang/soil"; topic_type = "Subscribe"; payload_format = "JSON"; created_at = $t5d },
            @{ id = $topWaterSub; device_id = $devWater; broker_id = $brokerEmqx; topic = "hydronode/kalimas/telemetry"; topic_type = "Subscribe"; payload_format = "JSON"; created_at = $t5d },
            @{ id = $topAirSub; device_id = $devAir; broker_id = $brokerHive; topic = "enviropulse/jakarta/air"; topic_type = "Subscribe"; payload_format = "JSON"; created_at = $t5d },
            @{ id = $topEnergySub; device_id = $devEnergy; broker_id = $brokerEmqx; topic = "sungrid/bali/inverter"; topic_type = "Subscribe"; payload_format = "JSON"; created_at = $t5d },
            @{ id = $topIndSub; device_id = $devInd; broker_id = $brokerEmqx; topic = "coldchain/makassar/gateway"; topic_type = "Subscribe"; payload_format = "JSON"; created_at = $t5d }
        )
        device_status = @(
            @{
                id = (New-Uuid)
                device_id = $devAws
                status = "Online"
                last_seen = $t15s
                last_payload = @{ device_id = "AWS-001"; temperature = 29.4; humidity = 76; rainfall = 0.0; wind_speed = 3.2; battery = 94; timestamp = $t15s }
                updated_at = $t15s
            },
            @{
                id = (New-Uuid)
                device_id = $devArr
                status = "Online"
                last_seen = $t45s
                last_payload = @{ device_id = "MERTANI-ARR-001"; rainfall_mm = 4.6; intensity = "Light"; battery = 88; timestamp = $t45s }
                updated_at = $t45s
            },
            @{
                id = (New-Uuid)
                device_id = $devFarm
                status = "Warning"
                last_seen = $t70s
                last_payload = @{ device_id = "FARM-001"; soil_moisture = 21.5; soil_temp = 24.8; ph = 6.3; battery = 14; alert = "Low Battery"; timestamp = $t70s }
                updated_at = $t70s
            },
            @{
                id = (New-Uuid)
                device_id = $devWater
                status = "Offline"
                last_seen = $t12m
                last_payload = @{ device_id = "WATER-001"; water_level_cm = 142; ph = 7.1; turbidity_ntu = 18.4; battery = 61; timestamp = $t12m }
                updated_at = $t12m
            },
            @{
                id = (New-Uuid)
                device_id = $devAir
                status = "Warning"
                last_seen = $t45s
                last_payload = @{ device_id = "AIR-001"; pm25 = 68.4; co2_ppm = 540; temperature = 31.2; alert = "Elevated PM2.5"; timestamp = $t45s }
                updated_at = $t45s
            },
            @{
                id = (New-Uuid)
                device_id = $devEnergy
                status = "Unknown"
                last_seen = $null
                last_payload = $null
                updated_at = $t5d
            },
            @{
                id = (New-Uuid)
                device_id = $devInd
                status = "Online"
                last_seen = $t15s
                last_payload = @{ device_id = "ESP32-SENSOR-001"; chamber_temp = -18.4; compressor_status = "Running"; rssi = -64; timestamp = $t15s }
                updated_at = $t15s
            }
        )
        device_telemetry = @(
            @{ id = (New-Uuid); device_id = $devAws; topic_id = $topAwsSub; payload = @{ device_id = "AWS-001"; temperature = 28.9; humidity = 79; rainfall = 0.2; wind_speed = 2.8 }; received_at = $now.AddMinutes(-10).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"); device_timestamp = $now.AddMinutes(-10).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ") },
            @{ id = (New-Uuid); device_id = $devAws; topic_id = $topAwsSub; payload = @{ device_id = "AWS-001"; temperature = 29.1; humidity = 77; rainfall = 0.0; wind_speed = 3.0 }; received_at = $now.AddMinutes(-5).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"); device_timestamp = $now.AddMinutes(-5).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ") },
            @{ id = (New-Uuid); device_id = $devAws; topic_id = $topAwsSub; payload = @{ device_id = "AWS-001"; temperature = 29.4; humidity = 76; rainfall = 0.0; wind_speed = 3.2; battery = 94 }; received_at = $t15s; device_timestamp = $t15s },
            @{ id = (New-Uuid); device_id = $devArr; topic_id = $topArrSub; payload = @{ device_id = "MERTANI-ARR-001"; rainfall_mm = 3.2; intensity = "Light"; battery = 89 }; received_at = $now.AddMinutes(-6).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"); device_timestamp = $now.AddMinutes(-6).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ") },
            @{ id = (New-Uuid); device_id = $devArr; topic_id = $topArrSub; payload = @{ device_id = "MERTANI-ARR-001"; rainfall_mm = 4.6; intensity = "Light"; battery = 88 }; received_at = $t45s; device_timestamp = $t45s },
            @{ id = (New-Uuid); device_id = $devFarm; topic_id = $topFarmSub; payload = @{ device_id = "FARM-001"; soil_moisture = 21.5; soil_temp = 24.8; ph = 6.3; battery = 14; alert = "Low Battery" }; received_at = $t70s; device_timestamp = $t70s },
            @{ id = (New-Uuid); device_id = $devWater; topic_id = $topWaterSub; payload = @{ device_id = "WATER-001"; water_level_cm = 142; ph = 7.1; turbidity_ntu = 18.4; battery = 61 }; received_at = $t12m; device_timestamp = $t12m },
            @{ id = (New-Uuid); device_id = $devAir; topic_id = $topAirSub; payload = @{ device_id = "AIR-001"; pm25 = 68.4; co2_ppm = 540; temperature = 31.2; alert = "Elevated PM2.5" }; received_at = $t45s; device_timestamp = $t45s },
            @{ id = (New-Uuid); device_id = $devInd; topic_id = $topIndSub; payload = @{ device_id = "ESP32-SENSOR-001"; chamber_temp = -18.4; compressor_status = "Running"; rssi = -64 }; received_at = $t15s; device_timestamp = $t15s }
        )
        activity_logs = @(
            @{ id = (New-Uuid); type = "telemetry"; device_id = "AWS-001"; message = "Telemetry received on mertani/aws/data"; severity = "info"; timestamp = $t15s },
            @{ id = (New-Uuid); type = "warning"; device_id = "FARM-001"; message = "Alert triggered: Low Battery (14%)"; severity = "warning"; timestamp = $t70s },
            @{ id = (New-Uuid); type = "warning"; device_id = "AIR-001"; message = "Alert triggered: Elevated PM2.5 (68.4 ug/m3)"; severity = "warning"; timestamp = $t45s },
            @{ id = (New-Uuid); type = "status"; device_id = "WATER-001"; message = "Device went Offline (timeout exceeded)"; severity = "danger"; timestamp = $t12m },
            @{ id = (New-Uuid); type = "system"; device_id = $null; message = "System initialized with 7 IoT devices"; severity = "info"; timestamp = $nowIso }
        )
        unrecognized_messages = @()
    }
    return $db
}

function Load-Database {
    if (!(Test-Path $DbPath)) {
        $seed = Create-SeedDatabase
        Save-Database $seed
        return $seed
    }
    $raw = Get-Content -Path $DbPath -Raw -Encoding UTF8
    $js = New-Object System.Web.Script.Serialization.JavaScriptSerializer
    $js.MaxJsonLength = 67108864
    return $js.DeserializeObject($raw)
}

function Save-Database($db) {
    $json = ConvertTo-Json -InputObject $db -Depth 15 -Compress
    [System.IO.File]::WriteAllText($DbPath, $json, [System.Text.UTF8Encoding]::new($false))
}

$script:Db = Load-Database
$script:Sessions = @{}
$script:SseClients = New-Object System.Collections.ArrayList

# Create default admin session token option? No, require login OR allow demo quick-login via UI, wait:
# Let's check Section 12: "Gunakan autentikasi untuk mengakses dashboard."
# Let's provide a clean Login screen with pre-filled demo credentials hint AND an authenticated API!
# Let's also allow GET /api/auth/session-check so frontend knows if a valid token is stored.

function To-Json($obj) {
    return (ConvertTo-Json -InputObject $obj -Depth 15 -Compress)
}

function From-Json([string]$text) {
    if ([string]::IsNullOrWhiteSpace($text)) { return $null }
    $js = New-Object System.Web.Script.Serialization.JavaScriptSerializer
    $js.MaxJsonLength = 67108864
    return $js.DeserializeObject($text)
}

function Broadcast-Sse([string]$EventName, $Payload) {
    if ($script:SseClients.Count -eq 0) { return }
    $msgObj = @{ event = $EventName; data = $Payload; timestamp = (Get-IsoNow) }
    $line = "event: $EventName`ndata: $(To-Json $msgObj)`n`n"
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($line)
    $dead = @()
    foreach ($client in $script:SseClients) {
        try {
            $client.OutputStream.Write($bytes, 0, $bytes.Length)
            $client.OutputStream.Flush()
        } catch {
            $dead += $client
        }
    }
    foreach ($d in $dead) {
        try { $d.Close() } catch {}
        $script:SseClients.Remove($d) | Out-Null
    }
}

function Add-ActivityLog([string]$Type, [string]$DeviceId, [string]$Message, [string]$Severity = "info") {
    $entry = @{
        id = (New-Uuid)
        type = $Type
        device_id = $DeviceId
        message = $Message
        severity = $Severity
        timestamp = (Get-IsoNow)
    }
    $list = New-Object System.Collections.ArrayList
    $list.Add($entry) | Out-Null
    foreach ($item in $script:Db["activity_logs"]) {
        if ($list.Count -lt 100) { $list.Add($item) | Out-Null }
    }
    $script:Db["activity_logs"] = @($list)
}

function Recompute-DeviceStatuses {
    $timeoutSec = 120
    if ($script:Db["settings"] -and $script:Db["settings"]["offlineTimeoutSeconds"]) {
        $timeoutSec = [int]$script:Db["settings"]["offlineTimeoutSeconds"]
    }
    $nowUtc = (Get-Date).ToUniversalTime()
    $changed = $false
    foreach ($st in $script:Db["device_status"]) {
        $lastSeenStr = $st["last_seen"]
        if ([string]::IsNullOrWhiteSpace($lastSeenStr)) {
            if ($st["status"] -ne "Unknown") {
                $st["status"] = "Unknown"
                $changed = $true
            }
            continue
        }
        try {
            $dt = [DateTime]::Parse($lastSeenStr).ToUniversalTime()
            $diff = ($nowUtc - $dt).TotalSeconds
            if ($diff -gt $timeoutSec) {
                if ($st["status"] -ne "Offline") {
                    $st["status"] = "Offline"
                    $st["updated_at"] = (Get-IsoNow)
                    $dev = $script:Db["devices"] | Where-Object { $_["id"] -eq $st["device_id"] } | Select-Object -First 1
                    if ($dev -and (-not $dev["is_archived"])) {
                        Add-ActivityLog "status" $dev["device_id"] "Device $($dev['device_id']) went Offline (no data > ${timeoutSec}s)" "danger"
                    }
                    $changed = $true
                }
            } else {
                # Check if payload had alert/warning or low battery
                $hasWarn = $false
                $lp = $st["last_payload"]
                if ($lp -is [System.Collections.IDictionary]) {
                    if ($lp.ContainsKey("alert") -and -not [string]::IsNullOrWhiteSpace([string]$lp["alert"])) { $hasWarn = $true }
                    if ($lp.ContainsKey("battery") -and ([double]$lp["battery"] -lt 20)) { $hasWarn = $true }
                    if ($lp.ContainsKey("status") -and ([string]$lp["status"] -eq "Warning")) { $hasWarn = $true }
                }
                $targetStatus = if ($hasWarn) { "Warning" } else { "Online" }
                if ($st["status"] -ne $targetStatus -and $st["status"] -ne "Offline") {
                    # keep warning/online synced
                    $st["status"] = $targetStatus
                    $changed = $true
                }
            }
        } catch {}
    }
    if ($changed) {
        Save-Database $script:Db
        Broadcast-Sse "devices_updated" @{ reason = "status_recomputed" }
    }
}

function Build-EnrichedDevice($dev) {
    $cat = $script:Db["device_categories"] | Where-Object { $_["id"] -eq $dev["category_id"] } | Select-Object -First 1
    $st  = $script:Db["device_status"] | Where-Object { $_["device_id"] -eq $dev["id"] } | Select-Object -First 1
    $topics = @()
    foreach ($t in $script:Db["device_topics"]) {
        if ($t["device_id"] -eq $dev["id"]) {
            $brk = $script:Db["mqtt_brokers"] | Where-Object { $_["id"] -eq $t["broker_id"] } | Select-Object -First 1
            $topics += @{
                id = $t["id"]
                broker_id = $t["broker_id"]
                broker_name = if ($brk) { $brk["name"] } else { "Unassigned" }
                topic = $t["topic"]
                topic_type = $t["topic_type"]
                payload_format = $t["payload_format"]
            }
        }
    }
    return @{
        id = $dev["id"]
        device_id = $dev["device_id"]
        name = $dev["name"]
        description = $dev["description"]
        category_id = $dev["category_id"]
        category_name = if ($cat) { $cat["name"] } else { "Other" }
        category_icon = if ($cat) { $cat["icon"] } else { "radio" }
        manufacturer = $dev["manufacturer"]
        latitude = [double]$dev["latitude"]
        longitude = [double]$dev["longitude"]
        address = $dev["address"]
        installation_date = $dev["installation_date"]
        is_active = [bool]$dev["is_active"]
        is_archived = [bool]$dev["is_archived"]
        status = if ($st) { $st["status"] } else { "Unknown" }
        last_seen = if ($st) { $st["last_seen"] } else { $null }
        last_payload = if ($st) { $st["last_payload"] } else { $null }
        topics = $topics
        primary_topic = if ($topics.Count -gt 0) { $topics[0]["topic"] } else { $null }
        created_at = $dev["created_at"]
        updated_at = $dev["updated_at"]
        last_config_change = $dev["last_config_change"]
    }
}

function Send-Json($res, [int]$StatusCode, $Obj) {
    $res.StatusCode = $StatusCode
    $res.ContentType = "application/json; charset=utf-8"
    $res.Headers.Add("Cache-Control", "no-store")
    $json = To-Json $Obj
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
    $res.OutputStream.Close()
}

function Read-Body($req) {
    if (-not $req.HasEntityBody) { return $null }
    $sr = New-Object System.IO.StreamReader($req.InputStream, $req.ContentEncoding)
    $raw = $sr.ReadToEnd()
    $sr.Close()
    return From-Json $raw
}

function Get-AuthUser($req) {
    $auth = $req.Headers["Authorization"]
    $token = $null
    if ($auth -and $auth.StartsWith("Bearer ")) {
        $token = $auth.Substring(7).Trim()
    } elseif ($req.QueryString["token"]) {
        $token = $req.QueryString["token"]
    }
    if ($token -and $script:Sessions.ContainsKey($token)) {
        return $script:Sessions[$token]
    }
    return $null
}

function Require-Role($req, $res, [string[]]$AllowedRoles) {
    $u = Get-AuthUser $req
    if (-not $u) {
        Send-Json $res 401 @{ error = "Authentication required" }
        return $null
    }
    if ($AllowedRoles -and ($AllowedRoles -notcontains $u["role"])) {
        Send-Json $res 403 @{ error = "Insufficient permissions for role: $($u['role'])" }
        return $null
    }
    return $u
}

function Validate-MqttTopic([string]$Topic) {
    if ([string]::IsNullOrWhiteSpace($Topic)) { return $false }
    if ($Topic.Contains(" ") -or $Topic.StartsWith("/") -or $Topic.EndsWith("/")) { return $false }
    if ($Topic.Contains("//")) { return $false }
    return $true
}

function Serve-Static($res, [string]$RelPath) {
    if ($RelPath -eq "/" -or [string]::IsNullOrWhiteSpace($RelPath)) { $RelPath = "/index.html" }
    $clean = $RelPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
    if ($clean.Contains("..")) {
        $res.StatusCode = 403
        $res.Close()
        return
    }
    $full = Join-Path $PublicDir $clean
    if (!(Test-Path $full -PathType Leaf)) {
        # SPA fallback to index.html for unknown non-api non-asset routes
        $ext = [System.IO.Path]::GetExtension($full)
        if ([string]::IsNullOrEmpty($ext)) {
            $full = Join-Path $PublicDir "index.html"
        } else {
            $res.StatusCode = 404
            $res.Close()
            return
        }
    }
    $ext = [System.IO.Path]::GetExtension($full).ToLower()
    $mime = switch ($ext) {
        ".html" { "text/html; charset=utf-8" }
        ".css"  { "text/css; charset=utf-8" }
        ".js"   { "application/javascript; charset=utf-8" }
        ".json" { "application/json; charset=utf-8" }
        ".svg"  { "image/svg+xml" }
        ".png"  { "image/png" }
        ".jpg"  { "image/jpeg" }
        ".jpeg" { "image/jpeg" }
        ".ico"  { "image/x-icon" }
        default { "application/octet-stream" }
    }
    $bytes = [System.IO.File]::ReadAllBytes($full)
    $res.StatusCode = 200
    $res.ContentType = $mime
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
    $res.OutputStream.Close()
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " IoT Device Mapping & Management System" -ForegroundColor Green
Write-Host " Server listening at: $prefix" -ForegroundColor White
Write-Host " Database file:       $DbPath" -ForegroundColor Gray
Write-Host " Demo accounts:       admin / admin123 | operator / operator123 | viewer / viewer123" -ForegroundColor Yellow
Write-Host " Press Ctrl+C to stop" -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan

$lastWatchdog = Get-Date
$lastSsePing = Get-Date
$ctxTask = $null

try {
    while ($listener.IsListening) {
        if ($null -eq $ctxTask) {
            $ctxTask = $listener.GetContextAsync()
        }
        $completed = $ctxTask.Wait(1500)
        $now = Get-Date

        if (($now - $lastWatchdog).TotalSeconds -ge 10) {
            $lastWatchdog = $now
            Recompute-DeviceStatuses
        }
        if (($now - $lastSsePing).TotalSeconds -ge 15) {
            $lastSsePing = $now
            if ($script:SseClients.Count -gt 0) {
                $pingBytes = [System.Text.Encoding]::UTF8.GetBytes(": ping`n`n")
                $dead = @()
                foreach ($c in $script:SseClients) {
                    try { $c.OutputStream.Write($pingBytes, 0, $pingBytes.Length); $c.OutputStream.Flush() } catch { $dead += $c }
                }
                foreach ($d in $dead) { try { $d.Close() } catch {}; $script:SseClients.Remove($d) | Out-Null }
            }
        }

        if (-not $completed) { continue }

        $ctx = $ctxTask.Result
        $ctxTask = $null
        $req = $ctx.Request
        $res = $ctx.Response
        $path = $req.Url.AbsolutePath
        $method = $req.HttpMethod.ToUpper()

        try {
            # CORS headers for local dev convenience
            $res.Headers.Add("Access-Control-Allow-Origin", "*")
            $res.Headers.Add("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
            $res.Headers.Add("Access-Control-Allow-Headers", "Content-Type, Authorization")
            if ($method -eq "OPTIONS") {
                $res.StatusCode = 204
                $res.Close()
                continue
            }

            if (-not $path.StartsWith("/api/")) {
                Serve-Static $res $path
                continue
            }

            # SSE Stream
            if ($method -eq "GET" -and $path -eq "/api/events") {
                $u = Get-AuthUser $req
                if (-not $u) { Send-Json $res 401 @{ error = "Authentication required" }; continue }
                $res.StatusCode = 200
                $res.ContentType = "text/event-stream; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.Headers.Add("Connection", "keep-alive")
                $initBytes = [System.Text.Encoding]::UTF8.GetBytes("event: connected`ndata: {`"ok`":true}`n`n")
                $res.OutputStream.Write($initBytes, 0, $initBytes.Length)
                $res.OutputStream.Flush()
                $script:SseClients.Add($res) | Out-Null
                continue
            }

            # AUTH ENDPOINTS
            if ($method -eq "POST" -and $path -eq "/api/auth/login") {
                $body = Read-Body $req
                if (-not $body -or [string]::IsNullOrWhiteSpace($body["username"]) -or [string]::IsNullOrWhiteSpace($body["password"])) {
                    Send-Json $res 400 @{ error = "Username and password are required" }
                    continue
                }
                $uname = $body["username"].ToString().Trim().ToLower()
                $phash = Get-Sha256 $body["password"].ToString()
                $user = $script:Db["users"] | Where-Object { $_["username"].ToLower() -eq $uname -and $_["passwordHash"] -eq $phash -and $_["isActive"] } | Select-Object -First 1
                if (-not $user) {
                    Send-Json $res 401 @{ error = "Invalid username or password" }
                    continue
                }
                $token = (New-Uuid) + "-" + (New-Uuid)
                $safeUser = @{
                    id = $user["id"]
                    username = $user["username"]
                    name = $user["name"]
                    email = $user["email"]
                    role = $user["role"]
                }
                $script:Sessions[$token] = $safeUser
                Add-ActivityLog "auth" $null "User $($user['username']) ($($user['role'])) signed in" "info"
                Save-Database $script:Db
                Send-Json $res 200 @{ token = $token; user = $safeUser }
                continue
            }

            if ($method -eq "POST" -and $path -eq "/api/auth/logout") {
                $auth = $req.Headers["Authorization"]
                if ($auth -and $auth.StartsWith("Bearer ")) {
                    $tok = $auth.Substring(7).Trim()
                    $script:Sessions.Remove($tok)
                }
                Send-Json $res 200 @{ ok = $true }
                continue
            }

            if ($method -eq "GET" -and $path -eq "/api/auth/me") {
                $u = Require-Role $req $res $null
                if (-not $u) { continue }
                Send-Json $res 200 @{ user = $u }
                continue
            }

            # OVERVIEW & ACTIVITY
            if ($method -eq "GET" -and $path -eq "/api/overview") {
                $u = Require-Role $req $res $null
                if (-not $u) { continue }
                Recompute-DeviceStatuses
                $activeDevs = @($script:Db["devices"] | Where-Object { -not $_["is_archived"] })
                $enriched = @($activeDevs | ForEach-Object { Build-EnrichedDevice $_ })
                $online  = @($enriched | Where-Object { $_["status"] -eq "Online" }).Count
                $offline = @($enriched | Where-Object { $_["status"] -eq "Offline" }).Count
                $warning = @($enriched | Where-Object { $_["status"] -eq "Warning" }).Count
                $unknown = @($enriched | Where-Object { $_["status"] -eq "Unknown" }).Count

                $catSummary = @()
                foreach ($c in $script:Db["device_categories"]) {
                    $cnt = @($enriched | Where-Object { $_["category_id"] -eq $c["id"] }).Count
                    $catSummary += @{ id = $c["id"]; name = $c["name"]; icon = $c["icon"]; count = $cnt }
                }

                Send-Json $res 200 @{
                    stats = @{
                        total = $enriched.Count
                        online = $online
                        offline = $offline
                        warning = $warning
                        unknown = $unknown
                        last_updated = (Get-IsoNow)
                    }
                    categories = $catSummary
                    activities = @($script:Db["activity_logs"] | Select-Object -First 25)
                    brokers_connected = @($script:Db["mqtt_brokers"] | Where-Object { $_["status"] -eq "connected" }).Count
                    brokers_total = @($script:Db["mqtt_brokers"]).Count
                }
                continue
            }

            # DEVICES MAP ENDPOINT
            if ($method -eq "GET" -and $path -eq "/api/devices/map") {
                $u = Require-Role $req $res $null
                if (-not $u) { continue }
                Recompute-DeviceStatuses
                $includeInactive = ($req.QueryString["includeInactive"] -eq "true")
                $list = @()
                foreach ($d in $script:Db["devices"]) {
                    if ($d["is_archived"]) { continue }
                    if ((-not $includeInactive) -and (-not $d["is_active"])) { continue }
                    $lat = [double]$d["latitude"]
                    $lng = [double]$d["longitude"]
                    if ($lat -lt -90 -or $lat -gt 90 -or $lng -lt -180 -or $lng -gt 180) { continue }
                    $list += (Build-EnrichedDevice $d)
                }
                Send-Json $res 200 @{ devices = $list }
                continue
            }

            # GET ALL DEVICES
            if ($method -eq "GET" -and $path -eq "/api/devices") {
                $u = Require-Role $req $res $null
                if (-not $u) { continue }
                Recompute-DeviceStatuses
                $includeArchived = ($req.QueryString["archived"] -eq "true")
                $list = @()
                foreach ($d in $script:Db["devices"]) {
                    if ((-not $includeArchived) -and $d["is_archived"]) { continue }
                    $list += (Build-EnrichedDevice $d)
                }
                Send-Json $res 200 @{ devices = $list }
                continue
            }

            # CREATE DEVICE
            if ($method -eq "POST" -and $path -eq "/api/devices") {
                $u = Require-Role $req $res @("Administrator", "Operator")
                if (-not $u) { continue }
                $body = Read-Body $req
                if (-not $body) { Send-Json $res 400 @{ error = "Invalid request body" }; continue }

                $devId = ([string]$body["device_id"]).Trim()
                $name  = ([string]$body["name"]).Trim()
                $catId = ([string]$body["category_id"]).Trim()

                if ([string]::IsNullOrWhiteSpace($devId)) { Send-Json $res 400 @{ error = "Device ID is required" }; continue }
                if ([string]::IsNullOrWhiteSpace($name)) { Send-Json $res 400 @{ error = "Device Name is required" }; continue }
                if ([string]::IsNullOrWhiteSpace($catId)) { Send-Json $res 400 @{ error = "Category is required" }; continue }

                $dup = $script:Db["devices"] | Where-Object { (-not $_["is_archived"]) -and ($_["device_id"].ToLower() -eq $devId.ToLower()) } | Select-Object -First 1
                if ($dup) { Send-Json $res 409 @{ error = "Device ID already exists" }; continue }

                try {
                    $lat = [double]$body["latitude"]
                    $lng = [double]$body["longitude"]
                } catch {
                    Send-Json $res 400 @{ error = "Please enter valid coordinates" }; continue
                }
                if ($lat -lt -90 -or $lat -gt 90 -or $lng -lt -180 -or $lng -gt 180 -or [double]::IsNaN($lat) -or [double]::IsNaN($lng)) {
                    Send-Json $res 400 @{ error = "Please enter valid coordinates" }; continue
                }

                # Validate topics if provided
                $topicsInput = $body["topics"]
                $validTopics = @()
                if ($topicsInput) {
                    foreach ($t in $topicsInput) {
                        $tStr = ([string]$t["topic"]).Trim()
                        if ([string]::IsNullOrWhiteSpace($tStr)) { continue }
                        if (-not (Validate-MqttTopic $tStr)) {
                            Send-Json $res 400 @{ error = "Invalid MQTT Topic" }; $validTopics = $null; break
                        }
                        $validTopics += $t
                    }
                    if ($null -eq $validTopics) { continue }
                }

                $nowIso = Get-IsoNow
                $uuid = New-Uuid
                $newDev = @{
                    id = $uuid
                    device_id = $devId
                    name = $name
                    description = [string]$body["description"]
                    category_id = $catId
                    manufacturer = [string]$body["manufacturer"]
                    latitude = $lat
                    longitude = $lng
                    address = [string]$body["address"]
                    installation_date = [string]$body["installation_date"]
                    is_active = if ($null -ne $body["is_active"]) { [bool]$body["is_active"] } else { $true }
                    is_archived = $false
                    created_at = $nowIso
                    updated_at = $nowIso
                    last_config_change = $nowIso
                }

                $devArr = New-Object System.Collections.ArrayList
                $devArr.AddRange($script:Db["devices"])
                $devArr.Add($newDev) | Out-Null
                $script:Db["devices"] = @($devArr)

                $topArr = New-Object System.Collections.ArrayList
                $topArr.AddRange($script:Db["device_topics"])
                foreach ($vt in $validTopics) {
                    $topArr.Add(@{
                        id = (New-Uuid)
                        device_id = $uuid
                        broker_id = [string]$vt["broker_id"]
                        topic = ([string]$vt["topic"]).Trim()
                        topic_type = if ($vt["topic_type"]) { [string]$vt["topic_type"] } else { "Subscribe" }
                        payload_format = if ($vt["payload_format"]) { [string]$vt["payload_format"] } else { "JSON" }
                        created_at = $nowIso
                    }) | Out-Null
                }
                $script:Db["device_topics"] = @($topArr)

                $stArr = New-Object System.Collections.ArrayList
                $stArr.AddRange($script:Db["device_status"])
                $stArr.Add(@{
                    id = (New-Uuid)
                    device_id = $uuid
                    status = "Unknown"
                    last_seen = $null
                    last_payload = $null
                    updated_at = $nowIso
                }) | Out-Null
                $script:Db["device_status"] = @($stArr)

                Add-ActivityLog "device" $devId "Device $name ($devId) registered by $($u['username'])" "info"
                Save-Database $script:Db
                $enriched = Build-EnrichedDevice $newDev
                Broadcast-Sse "devices_updated" @{ action = "created"; device = $enriched }
                Send-Json $res 201 @{ device = $enriched }
                continue
            }

            # SINGLE DEVICE & SUBRESOURCES: /api/devices/:id...
            if ($path -match "^/api/devices/([^/]+)(?:/(telemetry|latest|history|restore))?$") {
                $targetId = $Matches[1]
                $sub = $Matches[2]
                $u = Require-Role $req $res $null
                if (-not $u) { continue }

                $dev = $script:Db["devices"] | Where-Object { $_["id"] -eq $targetId -or $_["device_id"] -eq $targetId } | Select-Object -First 1
                if (-not $dev) { Send-Json $res 404 @{ error = "Device not found" }; continue }

                if ($sub -eq "telemetry" -or $sub -eq "history") {
                    $limit = 50
                    if ($req.QueryString["limit"]) { $limit = [Math]::Min(200, [int]$req.QueryString["limit"]) }
                    $rows = @($script:Db["device_telemetry"] | Where-Object { $_["device_id"] -eq $dev["id"] } | Sort-Object { $_["received_at"] } -Descending | Select-Object -First $limit)
                    Send-Json $res 200 @{ telemetry = $rows; device_id = $dev["device_id"] }
                    continue
                }

                if ($sub -eq "latest") {
                    $st = $script:Db["device_status"] | Where-Object { $_["device_id"] -eq $dev["id"] } | Select-Object -First 1
                    Send-Json $res 200 @{ status = $st; device_id = $dev["device_id"] }
                    continue
                }

                if ($method -eq "GET") {
                    Recompute-DeviceStatuses
                    $enriched = Build-EnrichedDevice $dev
                    $logs = @($script:Db["activity_logs"] | Where-Object { $_["device_id"] -eq $dev["device_id"] } | Select-Object -First 20)
                    Send-Json $res 200 @{ device = $enriched; activity = $logs }
                    continue
                }

                if ($method -eq "PUT") {
                    $u = Require-Role $req $res @("Administrator", "Operator")
                    if (-not $u) { continue }
                    $body = Read-Body $req
                    if (-not $body) { Send-Json $res 400 @{ error = "Invalid request body" }; continue }

                    $oldDevId = $dev["device_id"]
                    $newDevId = if ($body["device_id"]) { ([string]$body["device_id"]).Trim() } else { $oldDevId }
                    if ([string]::IsNullOrWhiteSpace($newDevId)) { Send-Json $res 400 @{ error = "Device ID cannot be empty" }; continue }

                    if ($newDevId.ToLower() -ne $oldDevId.ToLower()) {
                        $dup = $script:Db["devices"] | Where-Object { (-not $_["is_archived"]) -and ($_["id"] -ne $dev["id"]) -and ($_["device_id"].ToLower() -eq $newDevId.ToLower()) } | Select-Object -First 1
                        if ($dup) { Send-Json $res 409 @{ error = "Device ID already exists" }; continue }
                    }

                    if ($null -ne $body["latitude"] -and $null -ne $body["longitude"]) {
                        try {
                            $lat = [double]$body["latitude"]
                            $lng = [double]$body["longitude"]
                        } catch { Send-Json $res 400 @{ error = "Please enter valid coordinates" }; continue }
                        if ($lat -lt -90 -or $lat -gt 90 -or $lng -lt -180 -or $lng -gt 180) {
                            Send-Json $res 400 @{ error = "Please enter valid coordinates" }; continue
                        }
                        $dev["latitude"] = $lat
                        $dev["longitude"] = $lng
                    }

                    if ($null -ne $body["name"]) {
                        $n = ([string]$body["name"]).Trim()
                        if ([string]::IsNullOrWhiteSpace($n)) { Send-Json $res 400 @{ error = "Device Name is required" }; continue }
                        $dev["name"] = $n
                    }
                    if ($null -ne $body["description"]) { $dev["description"] = [string]$body["description"] }
                    if ($null -ne $body["category_id"]) { $dev["category_id"] = [string]$body["category_id"] }
                    if ($null -ne $body["manufacturer"]) { $dev["manufacturer"] = [string]$body["manufacturer"] }
                    if ($null -ne $body["address"]) { $dev["address"] = [string]$body["address"] }
                    if ($null -ne $body["installation_date"]) { $dev["installation_date"] = [string]$body["installation_date"] }
                    if ($null -ne $body["is_active"]) { $dev["is_active"] = [bool]$body["is_active"] }

                    if ($body.ContainsKey("topics")) {
                        $validTopics = @()
                        foreach ($t in $body["topics"]) {
                            $tStr = ([string]$t["topic"]).Trim()
                            if ([string]::IsNullOrWhiteSpace($tStr)) { continue }
                            if (-not (Validate-MqttTopic $tStr)) {
                                Send-Json $res 400 @{ error = "Invalid MQTT Topic" }; $validTopics = $null; break
                            }
                            $validTopics += $t
                        }
                        if ($null -eq $validTopics) { continue }

                        $keptTopics = @($script:Db["device_topics"] | Where-Object { $_["device_id"] -ne $dev["id"] })
                        $topArr = New-Object System.Collections.ArrayList
                        $topArr.AddRange($keptTopics)
                        $nowIso = Get-IsoNow
                        foreach ($vt in $validTopics) {
                            $topArr.Add(@{
                                id = if ($vt["id"]) { [string]$vt["id"] } else { New-Uuid }
                                device_id = $dev["id"]
                                broker_id = [string]$vt["broker_id"]
                                topic = ([string]$vt["topic"]).Trim()
                                topic_type = if ($vt["topic_type"]) { [string]$vt["topic_type"] } else { "Subscribe" }
                                payload_format = if ($vt["payload_format"]) { [string]$vt["payload_format"] } else { "JSON" }
                                created_at = $nowIso
                            }) | Out-Null
                        }
                        $script:Db["device_topics"] = @($topArr)
                    }

                    $nowIso = Get-IsoNow
                    $dev["device_id"] = $newDevId
                    $dev["updated_at"] = $nowIso
                    $dev["last_config_change"] = $nowIso

                    Add-ActivityLog "config" $newDevId "Device configuration updated by $($u['username'])" "info"
                    Save-Database $script:Db
                    $enriched = Build-EnrichedDevice $dev
                    Broadcast-Sse "devices_updated" @{ action = "updated"; device = $enriched }
                    Send-Json $res 200 @{ device = $enriched }
                    continue
                }

                if ($sub -eq "restore" -and $method -eq "POST") {
                    $u = Require-Role $req $res @("Administrator", "Operator")
                    if (-not $u) { continue }
                    $dev["is_archived"] = $false
                    $dev["is_active"] = $true
                    $dev["updated_at"] = Get-IsoNow
                    Add-ActivityLog "device" $dev["device_id"] "Device $($dev['name']) ($($dev['device_id'])) restored from archive by $($u['username'])" "info"
                    Save-Database $script:Db
                    $enriched = Build-EnrichedDevice $dev
                    Broadcast-Sse "devices_updated" @{ action = "restored"; device = $enriched }
                    Send-Json $res 200 @{ ok = $true; device = $enriched }
                    continue
                }

                if ($method -eq "DELETE") {
                    $u = Require-Role $req $res @("Administrator", "Operator")
                    if (-not $u) { continue }
                    $isPermanent = ($req.QueryString["permanent"] -eq "true")
                    if ($isPermanent) {
                        $uuid = $dev["id"]
                        $devCode = $dev["device_id"]
                        $devName = $dev["name"]
                        $script:Db["devices"] = @($script:Db["devices"] | Where-Object { $_["id"] -ne $uuid })
                        $script:Db["device_topics"] = @($script:Db["device_topics"] | Where-Object { $_["device_id"] -ne $uuid })
                        $script:Db["device_status"] = @($script:Db["device_status"] | Where-Object { $_["device_id"] -ne $uuid })
                        $script:Db["device_telemetry"] = @($script:Db["device_telemetry"] | Where-Object { $_["device_id"] -ne $uuid })
                        Add-ActivityLog "device" $devCode "Device $devName ($devCode) permanently deleted by $($u['username'])" "danger"
                        Save-Database $script:Db
                        Broadcast-Sse "devices_updated" @{ action = "deleted"; device_id = $uuid }
                        Send-Json $res 200 @{ ok = $true; permanent = $true; device_id = $devCode }
                        continue
                    }
                    # Soft delete / archive (Section 9.4: preserve historical telemetry)
                    $dev["is_archived"] = $true
                    $dev["is_active"] = $false
                    $dev["updated_at"] = Get-IsoNow
                    Add-ActivityLog "archive" $dev["device_id"] "Device $($dev['name']) ($($dev['device_id'])) archived by $($u['username']); historical telemetry preserved" "warning"
                    Save-Database $script:Db
                    Broadcast-Sse "devices_updated" @{ action = "archived"; device_id = $dev["id"] }
                    Send-Json $res 200 @{ ok = $true; archived = $true; device_id = $dev["device_id"] }
                    continue
                }
            }

            # CATEGORIES API
            if ($path -eq "/api/categories") {
                $u = Require-Role $req $res $null
                if (-not $u) { continue }
                if ($method -eq "GET") {
                    Send-Json $res 200 @{ categories = $script:Db["device_categories"] }
                    continue
                }
                if ($method -eq "POST") {
                    $u = Require-Role $req $res @("Administrator")
                    if (-not $u) { continue }
                    $body = Read-Body $req
                    $cname = ([string]$body["name"]).Trim()
                    if ([string]::IsNullOrWhiteSpace($cname)) { Send-Json $res 400 @{ error = "Category name is required" }; continue }
                    $cat = @{
                        id = (New-Uuid)
                        name = $cname
                        description = [string]$body["description"]
                        icon = if ($body["icon"]) { [string]$body["icon"] } else { "radio" }
                        created_at = (Get-IsoNow)
                    }
                    $arr = New-Object System.Collections.ArrayList
                    $arr.AddRange($script:Db["device_categories"])
                    $arr.Add($cat) | Out-Null
                    $script:Db["device_categories"] = @($arr)
                    Save-Database $script:Db
                    Send-Json $res 201 @{ category = $cat }
                    continue
                }
            }

            if ($path -match "^/api/categories/([^/]+)$") {
                $cid = $Matches[1]
                $u = Require-Role $req $res @("Administrator")
                if (-not $u) { continue }
                $cat = $script:Db["device_categories"] | Where-Object { $_["id"] -eq $cid } | Select-Object -First 1
                if (-not $cat) { Send-Json $res 404 @{ error = "Category not found" }; continue }
                if ($method -eq "PUT") {
                    $body = Read-Body $req
                    if ($body["name"]) { $cat["name"] = ([string]$body["name"]).Trim() }
                    if ($null -ne $body["description"]) { $cat["description"] = [string]$body["description"] }
                    if ($body["icon"]) { $cat["icon"] = [string]$body["icon"] }
                    Save-Database $script:Db
                    Send-Json $res 200 @{ category = $cat }
                    continue
                }
                if ($method -eq "DELETE") {
                    $inUse = $script:Db["devices"] | Where-Object { (-not $_["is_archived"]) -and ($_["category_id"] -eq $cid) } | Select-Object -First 1
                    if ($inUse) { Send-Json $res 409 @{ error = "Category is currently used by active devices" }; continue }
                    $script:Db["device_categories"] = @($script:Db["device_categories"] | Where-Object { $_["id"] -ne $cid })
                    Save-Database $script:Db
                    Send-Json $res 200 @{ ok = $true }
                    continue
                }
            }

            # MQTT BROKERS API (Never return password!)
            if ($path -eq "/api/brokers") {
                $u = Require-Role $req $res $null
                if (-not $u) { continue }
                if ($method -eq "GET") {
                    $safe = @()
                    foreach ($b in $script:Db["mqtt_brokers"]) {
                        $safe += @{
                            id = $b["id"]
                            name = $b["name"]
                            host = $b["host"]
                            port = [int]$b["port"]
                            protocol = $b["protocol"]
                            wsPath = if ($b["wsPath"]) { $b["wsPath"] } else { "/mqtt" }
                            username = $b["username"]
                            has_password = (-not [string]::IsNullOrEmpty($b["password"]))
                            client_id = $b["client_id"]
                            is_active = [bool]$b["is_active"]
                            status = $b["status"]
                            created_at = $b["created_at"]
                        }
                    }
                    Send-Json $res 200 @{ brokers = $safe }
                    continue
                }
                if ($method -eq "POST") {
                    $u = Require-Role $req $res @("Administrator", "Operator")
                    if (-not $u) { continue }
                    $body = Read-Body $req
                    if (-not $body -or [string]::IsNullOrWhiteSpace($body["name"]) -or [string]::IsNullOrWhiteSpace($body["host"])) {
                        Send-Json $res 400 @{ error = "Broker name and host are required" }; continue
                    }
                    $brk = @{
                        id = (New-Uuid)
                        name = ([string]$body["name"]).Trim()
                        host = ([string]$body["host"]).Trim()
                        port = if ($body["port"]) { [int]$body["port"] } else { 8084 }
                        protocol = if ($body["protocol"]) { [string]$body["protocol"] } else { "WSS" }
                        wsPath = if ($body["wsPath"]) { [string]$body["wsPath"] } else { "/mqtt" }
                        username = [string]$body["username"]
                        password = (Encrypt-Secret ([string]$body["password"]))
                        client_id = if ($body["client_id"]) { [string]$body["client_id"] } else { "geoiot-" + (Get-Random -Minimum 1000 -Maximum 9999) }
                        is_active = if ($null -ne $body["is_active"]) { [bool]$body["is_active"] } else { $true }
                        status = "disconnected"
                        created_at = (Get-IsoNow)
                    }
                    $arr = New-Object System.Collections.ArrayList
                    $arr.AddRange($script:Db["mqtt_brokers"])
                    $arr.Add($brk) | Out-Null
                    $script:Db["mqtt_brokers"] = @($arr)
                    Add-ActivityLog "mqtt" $null "MQTT Broker '$($brk['name'])' added" "info"
                    Save-Database $script:Db
                    $safeBrk = @{
                        id = $brk["id"]; name = $brk["name"]; host = $brk["host"]; port = [int]$brk["port"]
                        protocol = $brk["protocol"]; wsPath = $brk["wsPath"]; username = $brk["username"]
                        has_password = (-not [string]::IsNullOrEmpty($brk["password"]))
                        client_id = $brk["client_id"]; is_active = [bool]$brk["is_active"]
                        status = $brk["status"]; created_at = $brk["created_at"]
                    }
                    Send-Json $res 201 @{ broker = $safeBrk }
                    continue
                }
            }

            if ($path -match "^/api/brokers/([^/]+)(?:/(test|status))?$") {
                $bid = $Matches[1]
                $bsub = $Matches[2]
                $u = Require-Role $req $res $null
                if (-not $u) { continue }
                $brk = $script:Db["mqtt_brokers"] | Where-Object { $_["id"] -eq $bid } | Select-Object -First 1
                if (-not $brk) { Send-Json $res 404 @{ error = "Broker not found" }; continue }

                if ($bsub -eq "test" -and $method -eq "POST") {
                    # TCP / endpoint check
                    $ok = $false
                    $msg = ""
                    try {
                        $tcp = New-Object System.Net.Sockets.TcpClient
                        $iar = $tcp.BeginConnect($brk["host"], [int]$brk["port"], $null, $null)
                        $wait = $iar.AsyncWaitHandle.WaitOne(2500, $false)
                        if ($wait -and $tcp.Connected) {
                            $ok = $true
                            $msg = "TCP handshake succeeded to $($brk['host']):$($brk['port'])"
                        } else {
                            $msg = "Unable to connect to MQTT Broker ($($brk['host']):$($brk['port']))"
                        }
                        $tcp.Close()
                    } catch {
                        $msg = "Unable to connect to MQTT Broker: $($_.Exception.Message)"
                    }
                    $brk["status"] = if ($ok) { "connected" } else { "disconnected" }
                    Save-Database $script:Db
                    Broadcast-Sse "brokers_updated" @{ broker_id = $brk["id"]; status = $brk["status"] }
                    if ($ok) { Send-Json $res 200 @{ ok = $true; status = $brk["status"]; message = $msg } }
                    else { Send-Json $res 502 @{ ok = $false; status = $brk["status"]; error = $msg } }
                    continue
                }

                if ($bsub -eq "status" -and $method -eq "PUT") {
                    $body = Read-Body $req
                    if ($body -and $body["status"]) {
                        $brk["status"] = [string]$body["status"]
                        Save-Database $script:Db
                        Broadcast-Sse "brokers_updated" @{ broker_id = $brk["id"]; status = $brk["status"] }
                    }
                    Send-Json $res 200 @{ ok = $true; status = $brk["status"] }
                    continue
                }

                if ($method -eq "PUT") {
                    $u = Require-Role $req $res @("Administrator", "Operator")
                    if (-not $u) { continue }
                    $body = Read-Body $req
                    if ($body["name"]) { $brk["name"] = ([string]$body["name"]).Trim() }
                    if ($body["host"]) { $brk["host"] = ([string]$body["host"]).Trim() }
                    if ($body["port"]) { $brk["port"] = [int]$body["port"] }
                    if ($body["protocol"]) { $brk["protocol"] = [string]$body["protocol"] }
                    if ($null -ne $body["wsPath"]) { $brk["wsPath"] = [string]$body["wsPath"] }
                    if ($null -ne $body["username"]) { $brk["username"] = [string]$body["username"] }
                    if (-not [string]::IsNullOrEmpty($body["password"])) { $brk["password"] = Encrypt-Secret ([string]$body["password"]) }
                    if ($null -ne $body["client_id"]) { $brk["client_id"] = [string]$body["client_id"] }
                    if ($null -ne $body["is_active"]) { $brk["is_active"] = [bool]$body["is_active"] }
                    Save-Database $script:Db
                    $safeBrk = @{
                        id = $brk["id"]; name = $brk["name"]; host = $brk["host"]; port = [int]$brk["port"]
                        protocol = $brk["protocol"]; wsPath = $brk["wsPath"]; username = $brk["username"]
                        has_password = (-not [string]::IsNullOrEmpty($brk["password"]))
                        client_id = $brk["client_id"]; is_active = [bool]$brk["is_active"]
                        status = $brk["status"]; created_at = $brk["created_at"]
                    }
                    Send-Json $res 200 @{ broker = $safeBrk }
                    continue
                }

                if ($method -eq "DELETE") {
                    $u = Require-Role $req $res @("Administrator", "Operator")
                    if (-not $u) { continue }
                    $script:Db["mqtt_brokers"] = @($script:Db["mqtt_brokers"] | Where-Object { $_["id"] -ne $bid })
                    Save-Database $script:Db
                    Send-Json $res 200 @{ ok = $true }
                    continue
                }
            }

            # MQTT INGESTION & UNRECOGNIZED MESSAGES
            if ($method -eq "POST" -and $path -eq "/api/mqtt/ingest") {
                $u = Require-Role $req $res @("Administrator", "Operator")
                if (-not $u) { continue }
                $body = Read-Body $req
                if (-not $body) { Send-Json $res 400 @{ error = "Invalid payload" }; continue }

                $topic = [string]$body["topic"]
                $payload = $body["payload"]
                if ($payload -is [string]) {
                    try { $payload = From-Json $payload } catch { $payload = @{ raw = $payload } }
                }
                if (-not ($payload -is [System.Collections.IDictionary])) {
                    $payload = @{ value = $payload }
                }

                $nowIso = Get-IsoNow
                $dev = $null
                $matchedTopic = $null

                # 1. Identify by payload.device_id (Section 5.3)
                if ($payload.ContainsKey("device_id") -and -not [string]::IsNullOrWhiteSpace([string]$payload["device_id"])) {
                    $payloadDevId = ([string]$payload["device_id"]).Trim()
                    $dev = $script:Db["devices"] | Where-Object { (-not $_["is_archived"]) -and ($_["device_id"].ToLower() -eq $payloadDevId.ToLower()) } | Select-Object -First 1
                }
                # 2. Fallback: Identify by topic mapping if payload lacks device_id
                if (-not $dev -and -not [string]::IsNullOrWhiteSpace($topic)) {
                    $matchedTopic = $script:Db["device_topics"] | Where-Object { $_["topic"] -eq $topic -and $_["topic_type"] -eq "Subscribe" } | Select-Object -First 1
                    if ($matchedTopic) {
                        $dev = $script:Db["devices"] | Where-Object { (-not $_["is_archived"]) -and ($_["id"] -eq $matchedTopic["device_id"]) } | Select-Object -First 1
                    }
                } elseif ($dev -and -not [string]::IsNullOrWhiteSpace($topic)) {
                    $matchedTopic = $script:Db["device_topics"] | Where-Object { $_["device_id"] -eq $dev["id"] -and $_["topic"] -eq $topic } | Select-Object -First 1
                }

                if (-not $dev) {
                    # Record as unrecognized message (Section 5.3 / 9.3: never attach to another device)
                    $unrec = New-Object System.Collections.ArrayList
                    $unrec.Add(@{
                        id = (New-Uuid)
                        topic = $topic
                        payload = $payload
                        reason = "Device ID or topic mapping not found"
                        received_at = $nowIso
                    }) | Out-Null
                    foreach ($item in $script:Db["unrecognized_messages"]) {
                        if ($unrec.Count -lt 50) { $unrec.Add($item) | Out-Null }
                    }
                    $script:Db["unrecognized_messages"] = @($unrec)
                    Add-ActivityLog "mqtt_error" $null "Unrecognized MQTT message on topic '$topic'" "warning"
                    Save-Database $script:Db
                    Broadcast-Sse "unrecognized_message" @{ topic = $topic; payload = $payload; received_at = $nowIso }
                    Send-Json $res 422 @{ recognized = $false; error = "Unrecognized device_id or topic"; topic = $topic }
                    continue
                }

                # Valid device found -> store telemetry & update device_status
                $telEntry = @{
                    id = (New-Uuid)
                    device_id = $dev["id"]
                    topic_id = if ($matchedTopic) { $matchedTopic["id"] } else { $null }
                    payload = $payload
                    received_at = $nowIso
                    device_timestamp = if ($payload.ContainsKey("timestamp") -and $payload["timestamp"]) { [string]$payload["timestamp"] } else { $nowIso }
                }
                $telArr = New-Object System.Collections.ArrayList
                $telArr.AddRange($script:Db["device_telemetry"])
                $telArr.Add($telEntry) | Out-Null
                # Keep last 2000 telemetry records for clean performance
                if ($telArr.Count -gt 2000) {
                    $telArr = New-Object System.Collections.ArrayList -ArgumentList (,$telArr.GetRange($telArr.Count - 2000, 2000))
                }
                $script:Db["device_telemetry"] = @($telArr)

                $hasWarn = $false
                if ($payload.ContainsKey("alert") -and -not [string]::IsNullOrWhiteSpace([string]$payload["alert"])) { $hasWarn = $true }
                if ($payload.ContainsKey("battery") -and ([double]$payload["battery"] -lt 20)) { $hasWarn = $true }
                $newStatus = if ($hasWarn) { "Warning" } else { "Online" }

                $st = $script:Db["device_status"] | Where-Object { $_["device_id"] -eq $dev["id"] } | Select-Object -First 1
                if ($st) {
                    $st["status"] = $newStatus
                    $st["last_seen"] = $nowIso
                    $st["last_payload"] = $payload
                    $st["updated_at"] = $nowIso
                }
                $dev["updated_at"] = $nowIso

                Add-ActivityLog "telemetry" $dev["device_id"] "Telemetry received for $($dev['device_id']) ($newStatus)" $(if ($hasWarn) { "warning" } else { "info" })
                Save-Database $script:Db

                $enriched = Build-EnrichedDevice $dev
                Broadcast-Sse "telemetry_received" @{ device = $enriched; telemetry = $telEntry }
                Send-Json $res 200 @{ recognized = $true; device = $enriched; telemetry = $telEntry }
                continue
            }

            if ($method -eq "GET" -and $path -eq "/api/mqtt/unrecognized") {
                $u = Require-Role $req $res $null
                if (-not $u) { continue }
                Send-Json $res 200 @{ messages = $script:Db["unrecognized_messages"] }
                continue
            }

            if ($method -eq "DELETE" -and $path -eq "/api/mqtt/unrecognized") {
                $u = Require-Role $req $res @("Administrator", "Operator")
                if (-not $u) { continue }
                $script:Db["unrecognized_messages"] = @()
                Save-Database $script:Db
                Send-Json $res 200 @{ ok = $true }
                continue
            }

            # SETTINGS & USERS API
            if ($path -eq "/api/settings") {
                $u = Require-Role $req $res $null
                if (-not $u) { continue }
                if ($method -eq "GET") {
                    Send-Json $res 200 @{ settings = $script:Db["settings"] }
                    continue
                }
                if ($method -eq "PUT") {
                    $u = Require-Role $req $res @("Administrator")
                    if (-not $u) { continue }
                    $body = Read-Body $req
                    foreach ($k in $body.Keys) {
                        $script:Db["settings"][$k] = $body[$k]
                    }
                    Recompute-DeviceStatuses
                    Add-ActivityLog "settings" $null "Application settings updated by $($u['username'])" "info"
                    Save-Database $script:Db
                    Broadcast-Sse "settings_updated" $script:Db["settings"]
                    Send-Json $res 200 @{ settings = $script:Db["settings"] }
                    continue
                }
            }

            if ($path -eq "/api/users") {
                $u = Require-Role $req $res @("Administrator")
                if (-not $u) { continue }
                if ($method -eq "GET") {
                    $safeUsers = @($script:Db["users"] | ForEach-Object {
                        @{
                            id = $_["id"]
                            username = $_["username"]
                            name = $_["name"]
                            email = $_["email"]
                            role = $_["role"]
                            isActive = [bool]$_["isActive"]
                            created_at = $_["created_at"]
                        }
                    })
                    Send-Json $res 200 @{ users = $safeUsers }
                    continue
                }
                if ($method -eq "POST") {
                    $body = Read-Body $req
                    $uname = ([string]$body["username"]).Trim().ToLower()
                    $pwd   = [string]$body["password"]
                    if ([string]::IsNullOrWhiteSpace($uname) -or [string]::IsNullOrWhiteSpace($pwd)) {
                        Send-Json $res 400 @{ error = "Username and password are required" }; continue
                    }
                    $dup = $script:Db["users"] | Where-Object { $_["username"].ToLower() -eq $uname } | Select-Object -First 1
                    if ($dup) { Send-Json $res 409 @{ error = "Username already exists" }; continue }
                    $newU = @{
                        id = (New-Uuid)
                        username = $uname
                        name = if ($body["name"]) { [string]$body["name"] } else { $uname }
                        email = [string]$body["email"]
                        role = if (@("Administrator","Operator","Viewer") -contains $body["role"]) { $body["role"] } else { "Viewer" }
                        passwordHash = (Get-Sha256 $pwd)
                        isActive = $true
                        created_at = (Get-IsoNow)
                    }
                    $arr = New-Object System.Collections.ArrayList
                    $arr.AddRange($script:Db["users"])
                    $arr.Add($newU) | Out-Null
                    $script:Db["users"] = @($arr)
                    Save-Database $script:Db
                    $safeU = @{ id = $newU["id"]; username = $newU["username"]; name = $newU["name"]; email = $newU["email"]; role = $newU["role"]; isActive = [bool]$newU["isActive"]; created_at = $newU["created_at"] }
                    Send-Json $res 201 @{ user = $safeU }
                    continue
                }
            }

            if ($path -match "^/api/users/([^/]+)$") {
                $uid = $Matches[1]
                $u = Require-Role $req $res @("Administrator")
                if (-not $u) { continue }
                $target = $script:Db["users"] | Where-Object { $_["id"] -eq $uid } | Select-Object -First 1
                if (-not $target) { Send-Json $res 404 @{ error = "User not found" }; continue }
                if ($method -eq "PUT") {
                    $body = Read-Body $req
                    if ($body["name"]) { $target["name"] = [string]$body["name"] }
                    if ($null -ne $body["email"]) { $target["email"] = [string]$body["email"] }
                    if ($body["role"] -and (@("Administrator","Operator","Viewer") -contains $body["role"])) { $target["role"] = $body["role"] }
                    if ($null -ne $body["isActive"]) { $target["isActive"] = [bool]$body["isActive"] }
                    if (-not [string]::IsNullOrEmpty($body["password"])) { $target["passwordHash"] = Get-Sha256 ([string]$body["password"]) }
                    Save-Database $script:Db
                    $safeU = @{ id = $target["id"]; username = $target["username"]; name = $target["name"]; email = $target["email"]; role = $target["role"]; isActive = [bool]$target["isActive"]; created_at = $target["created_at"] }
                    Send-Json $res 200 @{ user = $safeU }
                    continue
                }
                if ($method -eq "DELETE") {
                    if ($target["id"] -eq $u["id"]) { Send-Json $res 400 @{ error = "Cannot delete currently logged in user" }; continue }
                    $script:Db["users"] = @($script:Db["users"] | Where-Object { $_["id"] -ne $uid })
                    Save-Database $script:Db
                    Send-Json $res 200 @{ ok = $true }
                    continue
                }
            }

            Send-Json $res 404 @{ error = "API endpoint not found" }
        } catch {
            try {
                Send-Json $res 500 @{ error = "Server error: $($_.Exception.Message)" }
            } catch {}
        }
    }
} finally {
    foreach ($c in $script:SseClients) { try { $c.Close() } catch {} }
    $listener.Stop()
    $listener.Close()
}
