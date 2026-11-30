import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';

const DB_FILE = '/tmp/kmtek_db.json';
const TOKEN_SECRET = process.env.AUTH_SECRET || 'kmtek_vercel_secret_key_v1_2026';

function uuid() {
  return crypto.randomUUID();
}

function isoNow() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function sha256(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex');
}

function encryptSecret(plainText) {
  if (!plainText) return '';
  return Buffer.from('iotmap_sec_v1:' + plainText, 'utf8').toString('base64');
}

function signToken(user) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    role: user.role,
    exp: Date.now() + 7 * 24 * 3600 * 1000
  }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.exp && Date.now() > data.exp) return null;
    return { id: data.id, username: data.username, name: data.name, email: data.email, role: data.role };
  } catch {
    return null;
  }
}

function createSeedDatabase() {
  const now = Date.now();
  const isoOffset = (ms) => new Date(now + ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const t15s = isoOffset(-15 * 1000);
  const t45s = isoOffset(-45 * 1000);
  const t70s = isoOffset(-70 * 1000);
  const t12m = isoOffset(-12 * 60 * 1000);
  const t5d = isoOffset(-5 * 86400 * 1000);

  const catWeather = uuid();
  const catAgri = uuid();
  const catWater = uuid();
  const catAir = uuid();
  const catInd = uuid();
  const catEnergy = uuid();
  const catOther = uuid();

  const brokerEmqx = uuid();
  const brokerHive = uuid();

  const devAws = uuid();
  const devArr = uuid();
  const devFarm = uuid();
  const devWater = uuid();
  const devAir = uuid();
  const devEnergy = uuid();
  const devInd = uuid();

  const topAwsSub = uuid();
  const topAwsPub = uuid();
  const topArrSub = uuid();
  const topFarmSub = uuid();
  const topWaterSub = uuid();
  const topAirSub = uuid();
  const topEnergySub = uuid();
  const topIndSub = uuid();

  return {
    settings: {
      appName: 'Dashboard KMTek',
      offlineTimeoutSeconds: 120,
      telemetryRetentionDays: 90,
      mapDefaultLat: -2.5489,
      mapDefaultLng: 113.9213,
      mapDefaultZoom: 5,
      mapDefaultLayer: 'osm',
      defaultTheme: 'light'
    },
    users: [
      { id: uuid(), username: 'admin', name: 'System Administrator', email: 'admin@kmtek.id', role: 'Administrator', passwordHash: sha256('admin123'), isActive: true, created_at: t5d },
      { id: uuid(), username: 'operator', name: 'Field Operator', email: 'operator@kmtek.id', role: 'Operator', passwordHash: sha256('operator123'), isActive: true, created_at: t5d },
      { id: uuid(), username: 'viewer', name: 'Monitoring Viewer', email: 'viewer@kmtek.id', role: 'Viewer', passwordHash: sha256('viewer123'), isActive: true, created_at: t5d }
    ],
    device_categories: [
      { id: catWeather, name: 'Weather Station', description: 'Automatic weather and meteorological stations', icon: 'cloud-sun', created_at: t5d },
      { id: catAgri, name: 'Agriculture', description: 'Smart farming, soil moisture, and microclimate nodes', icon: 'sprout', created_at: t5d },
      { id: catWater, name: 'Water Monitoring', description: 'Hydrology, river level, and water quality sensors', icon: 'droplets', created_at: t5d },
      { id: catAir, name: 'Air Quality', description: 'PM2.5, CO2, and ambient gas monitoring units', icon: 'wind', created_at: t5d },
      { id: catInd, name: 'Industrial IoT', description: 'Factory telemetry, vibration, and PLC gateways', icon: 'cpu', created_at: t5d },
      { id: catEnergy, name: 'Energy Monitoring', description: 'Solar inverter, smart meter, and grid sensors', icon: 'zap', created_at: t5d },
      { id: catOther, name: 'Other', description: 'General purpose IoT nodes', icon: 'radio', created_at: t5d }
    ],
    mqtt_brokers: [
      { id: brokerEmqx, name: 'EMQX Public Broker', host: 'broker.emqx.io', port: 8084, protocol: 'WSS', wsPath: '/mqtt', username: 'emqx_client', password: encryptSecret('public_demo_key'), client_id: 'kmtek-hub-01', is_active: true, status: 'connected', created_at: t5d },
      { id: brokerHive, name: 'HiveMQ Cloud Cluster', host: 'broker.hivemq.com', port: 8884, protocol: 'WSS', wsPath: '/mqtt', username: 'hivemq_node', password: encryptSecret('hive_secret'), client_id: 'kmtek-hub-02', is_active: false, status: 'disconnected', created_at: t5d }
    ],
    devices: [
      { id: devAws, device_id: 'AWS-001', name: 'AWS Mini Yogyakarta', description: 'Automatic Weather Station measuring ambient temperature, humidity, wind speed, and rainfall.', category_id: catWeather, manufacturer: 'Mertani Tech', latitude: -7.79558, longitude: 110.36949, address: 'Jl. Malioboro, Kota Yogyakarta, DIY', installation_date: '2026-08-14', is_active: true, is_archived: false, created_at: t5d, updated_at: t15s, last_config_change: t5d },
      { id: devArr, device_id: 'MERTANI-ARR-001', name: 'Automatic Rain Recorder Sleman', description: 'Tipping bucket rain gauge monitoring precipitation intensity in northern Sleman basin.', category_id: catWeather, manufacturer: 'Mertani Tech', latitude: -7.6852, longitude: 110.3821, address: 'Ngaglik, Kabupaten Sleman, DIY', installation_date: '2026-09-02', is_active: true, is_archived: false, created_at: t5d, updated_at: t45s, last_config_change: t5d },
      { id: devFarm, device_id: 'FARM-001', name: 'Smart Farming Lembang', description: 'Soil moisture, EC, and NPK telemetry node for precision horticulture.', category_id: catAgri, manufacturer: 'AgriSense', latitude: -6.8114, longitude: 107.6177, address: 'Lembang, Kabupaten Bandung Barat, Jawa Barat', installation_date: '2026-09-18', is_active: true, is_archived: false, created_at: t5d, updated_at: t70s, last_config_change: t5d },
      { id: devWater, device_id: 'WATER-001', name: 'Water Monitoring Kalimas', description: 'Ultrasonic river level and pH/turbidity sensor station.', category_id: catWater, manufacturer: 'HydroNode', latitude: -7.257472, longitude: 112.75209, address: 'Jembatan Merah, Surabaya, Jawa Timur', installation_date: '2026-10-01', is_active: true, is_archived: false, created_at: t5d, updated_at: t12m, last_config_change: t5d },
      { id: devAir, device_id: 'AIR-001', name: 'Air Quality Sudirman', description: 'Urban ambient PM2.5, PM10, and CO2 monitoring station.', category_id: catAir, manufacturer: 'EnviroPulse', latitude: -6.208763, longitude: 106.845599, address: 'Jl. Jend. Sudirman, Jakarta Pusat', installation_date: '2026-10-12', is_active: true, is_archived: false, created_at: t5d, updated_at: t45s, last_config_change: t5d },
      { id: devEnergy, device_id: 'ENERGY-001', name: 'Solar Microgrid Denpasar', description: 'PV inverter and battery bank telemetry node.', category_id: catEnergy, manufacturer: 'SunGrid IoT', latitude: -8.670458, longitude: 115.212629, address: 'Renon, Denpasar, Bali', installation_date: '2026-11-01', is_active: true, is_archived: false, created_at: t5d, updated_at: t5d, last_config_change: t5d },
      { id: devInd, device_id: 'ESP32-SENSOR-001', name: 'Gateway Cold Storage Makassar', description: 'Industrial ESP32 gateway monitoring cold-chain warehouse temperature.', category_id: catInd, manufacturer: 'Espressif Custom', latitude: -5.147665, longitude: 119.432732, address: 'Kawasan Industri Makassar, Sulawesi Selatan', installation_date: '2026-11-10', is_active: true, is_archived: false, created_at: t5d, updated_at: t15s, last_config_change: t5d }
    ],
    device_topics: [
      { id: topAwsSub, device_id: devAws, broker_id: brokerEmqx, topic: 'iot/aws/AWS-001/data', topic_type: 'Subscribe', payload_format: 'JSON', created_at: t5d },
      { id: topAwsPub, device_id: devAws, broker_id: brokerEmqx, topic: 'iot/aws/AWS-001/command', topic_type: 'Publish', payload_format: 'JSON', created_at: t5d },
      { id: topArrSub, device_id: devArr, broker_id: brokerEmqx, topic: 'mertani/arr/sleman/data', topic_type: 'Subscribe', payload_format: 'JSON', created_at: t5d },
      { id: topFarmSub, device_id: devFarm, broker_id: brokerEmqx, topic: 'agrisense/lembang/soil', topic_type: 'Subscribe', payload_format: 'JSON', created_at: t5d },
      { id: topWaterSub, device_id: devWater, broker_id: brokerEmqx, topic: 'hydronode/kalimas/telemetry', topic_type: 'Subscribe', payload_format: 'JSON', created_at: t5d },
      { id: topAirSub, device_id: devAir, broker_id: brokerHive, topic: 'enviropulse/jakarta/air', topic_type: 'Subscribe', payload_format: 'JSON', created_at: t5d },
      { id: topEnergySub, device_id: devEnergy, broker_id: brokerEmqx, topic: 'sungrid/bali/inverter', topic_type: 'Subscribe', payload_format: 'JSON', created_at: t5d },
      { id: topIndSub, device_id: devInd, broker_id: brokerEmqx, topic: 'coldchain/makassar/gateway', topic_type: 'Subscribe', payload_format: 'JSON', created_at: t5d }
    ],
    device_status: [
      { id: uuid(), device_id: devAws, status: 'Online', last_seen: t15s, last_payload: { device_id: 'AWS-001', temperature: 29.4, humidity: 76, rainfall: 0.0, wind_speed: 3.2, battery: 94, timestamp: t15s }, updated_at: t15s },
      { id: uuid(), device_id: devArr, status: 'Online', last_seen: t45s, last_payload: { device_id: 'MERTANI-ARR-001', rainfall_mm: 4.6, intensity: 'Light', battery: 88, timestamp: t45s }, updated_at: t45s },
      { id: uuid(), device_id: devFarm, status: 'Warning', last_seen: t70s, last_payload: { device_id: 'FARM-001', soil_moisture: 21.5, soil_temp: 24.8, ph: 6.3, battery: 14, alert: 'Low Battery', timestamp: t70s }, updated_at: t70s },
      { id: uuid(), device_id: devWater, status: 'Offline', last_seen: t12m, last_payload: { device_id: 'WATER-001', water_level_cm: 142, ph: 7.1, turbidity_ntu: 18.4, battery: 61, timestamp: t12m }, updated_at: t12m },
      { id: uuid(), device_id: devAir, status: 'Warning', last_seen: t45s, last_payload: { device_id: 'AIR-001', pm25: 68.4, co2_ppm: 540, temperature: 31.2, alert: 'Elevated PM2.5', timestamp: t45s }, updated_at: t45s },
      { id: uuid(), device_id: devEnergy, status: 'Unknown', last_seen: null, last_payload: null, updated_at: t5d },
      { id: uuid(), device_id: devInd, status: 'Online', last_seen: t15s, last_payload: { device_id: 'ESP32-SENSOR-001', chamber_temp: -18.4, compressor_status: 'Running', rssi: -64, timestamp: t15s }, updated_at: t15s }
    ],
    device_telemetry: [
      { id: uuid(), device_id: devAws, topic_id: topAwsSub, payload: { device_id: 'AWS-001', temperature: 28.9, humidity: 79, rainfall: 0.2, wind_speed: 2.8 }, received_at: isoOffset(-600000), device_timestamp: isoOffset(-600000) },
      { id: uuid(), device_id: devAws, topic_id: topAwsSub, payload: { device_id: 'AWS-001', temperature: 29.1, humidity: 77, rainfall: 0.0, wind_speed: 3.0 }, received_at: isoOffset(-300000), device_timestamp: isoOffset(-300000) },
      { id: uuid(), device_id: devAws, topic_id: topAwsSub, payload: { device_id: 'AWS-001', temperature: 29.4, humidity: 76, rainfall: 0.0, wind_speed: 3.2, battery: 94 }, received_at: t15s, device_timestamp: t15s },
      { id: uuid(), device_id: devArr, topic_id: topArrSub, payload: { device_id: 'MERTANI-ARR-001', rainfall_mm: 3.2, intensity: 'Light', battery: 89 }, received_at: isoOffset(-360000), device_timestamp: isoOffset(-360000) },
      { id: uuid(), device_id: devArr, topic_id: topArrSub, payload: { device_id: 'MERTANI-ARR-001', rainfall_mm: 4.6, intensity: 'Light', battery: 88 }, received_at: t45s, device_timestamp: t45s },
      { id: uuid(), device_id: devFarm, topic_id: topFarmSub, payload: { device_id: 'FARM-001', soil_moisture: 21.5, soil_temp: 24.8, ph: 6.3, battery: 14, alert: 'Low Battery' }, received_at: t70s, device_timestamp: t70s },
      { id: uuid(), device_id: devWater, topic_id: topWaterSub, payload: { device_id: 'WATER-001', water_level_cm: 142, ph: 7.1, turbidity_ntu: 18.4, battery: 61 }, received_at: t12m, device_timestamp: t12m },
      { id: uuid(), device_id: devAir, topic_id: topAirSub, payload: { device_id: 'AIR-001', pm25: 68.4, co2_ppm: 540, temperature: 31.2, alert: 'Elevated PM2.5' }, received_at: t45s, device_timestamp: t45s },
      { id: uuid(), device_id: devInd, topic_id: topIndSub, payload: { device_id: 'ESP32-SENSOR-001', chamber_temp: -18.4, compressor_status: 'Running', rssi: -64 }, received_at: t15s, device_timestamp: t15s }
    ],
    activity_logs: [
      { id: uuid(), type: 'telemetry', device_id: 'AWS-001', message: 'Telemetry received on iot/aws/AWS-001/data', severity: 'info', timestamp: t15s },
      { id: uuid(), type: 'warning', device_id: 'FARM-001', message: 'Alert triggered: Low Battery (14%)', severity: 'warning', timestamp: t70s },
      { id: uuid(), type: 'warning', device_id: 'AIR-001', message: 'Alert triggered: Elevated PM2.5 (68.4 ug/m3)', severity: 'warning', timestamp: t45s },
      { id: uuid(), type: 'status', device_id: 'WATER-001', message: 'Device went Offline (timeout exceeded)', severity: 'danger', timestamp: t12m },
      { id: uuid(), type: 'system', device_id: null, message: 'Dashboard KMTek initialized with 7 IoT devices', severity: 'info', timestamp: isoNow() }
    ],
    unrecognized_messages: []
  };
}

function getDb() {
  if (globalThis.__kmtekDb) return globalThis.__kmtekDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      globalThis.__kmtekDb = parsed;
      return parsed;
    }
  } catch {}
  const seed = createSeedDatabase();
  saveDb(seed);
  return seed;
}

function saveDb(db) {
  globalThis.__kmtekDb = db;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db), 'utf8');
  } catch {}
}

function addActivityLog(db, type, deviceId, message, severity = 'info') {
  db.activity_logs.unshift({ id: uuid(), type, device_id: deviceId, message, severity, timestamp: isoNow() });
  if (db.activity_logs.length > 100) db.activity_logs.length = 100;
}

function recomputeStatuses(db) {
  const timeoutSec = Number(db.settings?.offlineTimeoutSeconds) || 120;
  const nowMs = Date.now();
  let changed = false;
  for (const st of db.device_status) {
    if (!st.last_seen) {
      if (st.status !== 'Unknown') { st.status = 'Unknown'; changed = true; }
      continue;
    }
    const diffSec = (nowMs - Date.parse(st.last_seen)) / 1000;
    if (!Number.isNaN(diffSec) && diffSec > timeoutSec) {
      if (st.status !== 'Offline') {
        st.status = 'Offline';
        st.updated_at = isoNow();
        changed = true;
      }
    } else if (st.status !== 'Offline') {
      const lp = st.last_payload;
      const hasWarn = Boolean(lp && typeof lp === 'object' && ((lp.alert && String(lp.alert).trim()) || (typeof lp.battery === 'number' && lp.battery < 20) || lp.status === 'Warning'));
      const target = hasWarn ? 'Warning' : 'Online';
      if (st.status !== target) { st.status = target; changed = true; }
    }
  }
  if (changed) saveDb(db);
}

function buildEnrichedDevice(db, dev) {
  const cat = db.device_categories.find(c => c.id === dev.category_id);
  const st = db.device_status.find(s => s.device_id === dev.id);
  const topics = db.device_topics.filter(t => t.device_id === dev.id).map(t => {
    const brk = db.mqtt_brokers.find(b => b.id === t.broker_id);
    return {
      id: t.id,
      broker_id: t.broker_id,
      broker_name: brk ? brk.name : 'Unassigned',
      topic: t.topic,
      topic_type: t.topic_type,
      payload_format: t.payload_format
    };
  });
  return {
    id: dev.id,
    device_id: dev.device_id,
    name: dev.name,
    description: dev.description,
    category_id: dev.category_id,
    category_name: cat ? cat.name : 'Other',
    category_icon: cat ? cat.icon : 'radio',
    manufacturer: dev.manufacturer,
    latitude: Number(dev.latitude),
    longitude: Number(dev.longitude),
    address: dev.address,
    installation_date: dev.installation_date,
    is_active: Boolean(dev.is_active),
    is_archived: Boolean(dev.is_archived),
    status: st ? st.status : 'Unknown',
    last_seen: st ? st.last_seen : null,
    last_payload: st ? st.last_payload : null,
    topics,
    primary_topic: topics.length ? topics[0].topic : null,
    created_at: dev.created_at,
    updated_at: dev.updated_at,
    last_config_change: dev.last_config_change
  };
}

function validateTopic(topic) {
  if (!topic || !String(topic).trim()) return false;
  const s = String(topic).trim();
  return !s.includes(' ') && !s.startsWith('/') && !s.endsWith('/') && !s.includes('//');
}

function jsonResp(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  });
}

function getAuthUser(request, url) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : (url.searchParams.get('token') || '');
  return verifyToken(token);
}

function requireRole(request, url, roles) {
  const u = getAuthUser(request, url);
  if (!u) return { error: jsonResp({ error: 'Authentication required' }, 401) };
  if (roles && !roles.includes(u.role)) {
    return { error: jsonResp({ error: `Insufficient permissions for role: ${u.role}` }, 403) };
  }
  return { user: u };
}

function tcpProbe(host, port) {
  return new Promise((resolve) => {
    const sock = new net.Socket();
    let done = false;
    const finish = (ok, message) => {
      if (done) return;
      done = true;
      try { sock.destroy(); } catch {}
      resolve({ ok, message });
    };
    sock.setTimeout(2500);
    sock.connect(Number(port), host, () => finish(true, `TCP handshake succeeded to ${host}:${port}`));
    sock.on('timeout', () => finish(false, `Unable to connect to MQTT Broker (${host}:${port})`));
    sock.on('error', (err) => finish(false, `Unable to connect to MQTT Broker: ${err.message}`));
  });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function handleRequest(request) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const db = getDb();

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      }
    });
  }

  // SSE stream (short-lived serverless stream; EventSource auto-reconnects cleanly)
  if (method === 'GET' && path === '/api/events') {
    const u = getAuthUser(request, url);
    if (!u) return jsonResp({ error: 'Authentication required' }, 401);
    const body = `event: connected\ndata: {"ok":true}\n\n`;
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Retry-After': '10'
      }
    });
  }

  // AUTH
  if (method === 'POST' && path === '/api/auth/login') {
    const body = await readJson(request);
    if (!body?.username || !body?.password) return jsonResp({ error: 'Username and password are required' }, 400);
    const uname = String(body.username).trim().toLowerCase();
    const phash = sha256(body.password);
    const user = db.users.find(u => u.username.toLowerCase() === uname && u.passwordHash === phash && u.isActive);
    if (!user) return jsonResp({ error: 'Invalid username or password' }, 401);
    const safeUser = { id: user.id, username: user.username, name: user.name, email: user.email, role: user.role };
    const token = signToken(safeUser);
    addActivityLog(db, 'auth', null, `User ${user.username} (${user.role}) signed in`, 'info');
    saveDb(db);
    return jsonResp({ token, user: safeUser });
  }

  if (method === 'POST' && path === '/api/auth/logout') {
    return jsonResp({ ok: true });
  }

  if (method === 'GET' && path === '/api/auth/me') {
    const auth = requireRole(request, url, null);
    if (auth.error) return auth.error;
    return jsonResp({ user: auth.user });
  }

  // OVERVIEW
  if (method === 'GET' && path === '/api/overview') {
    const auth = requireRole(request, url, null);
    if (auth.error) return auth.error;
    recomputeStatuses(db);
    const activeDevs = db.devices.filter(d => !d.is_archived).map(d => buildEnrichedDevice(db, d));
    return jsonResp({
      stats: {
        total: activeDevs.length,
        online: activeDevs.filter(d => d.status === 'Online').length,
        offline: activeDevs.filter(d => d.status === 'Offline').length,
        warning: activeDevs.filter(d => d.status === 'Warning').length,
        unknown: activeDevs.filter(d => d.status === 'Unknown').length,
        last_updated: isoNow()
      },
      categories: db.device_categories.map(c => ({
        id: c.id,
        name: c.name,
        icon: c.icon,
        count: activeDevs.filter(d => d.category_id === c.id).length
      })),
      activities: db.activity_logs.slice(0, 25),
      brokers_connected: db.mqtt_brokers.filter(b => b.status === 'connected').length,
      brokers_total: db.mqtt_brokers.length
    });
  }

  // MAP DEVICES
  if (method === 'GET' && path === '/api/devices/map') {
    const auth = requireRole(request, url, null);
    if (auth.error) return auth.error;
    recomputeStatuses(db);
    const includeInactive = url.searchParams.get('includeInactive') === 'true';
    const list = db.devices
      .filter(d => !d.is_archived && (includeInactive || d.is_active))
      .filter(d => d.latitude >= -90 && d.latitude <= 90 && d.longitude >= -180 && d.longitude <= 180)
      .map(d => buildEnrichedDevice(db, d));
    return jsonResp({ devices: list });
  }

  // DEVICES COLLECTION
  if (path === '/api/devices') {
    if (method === 'GET') {
      const auth = requireRole(request, url, null);
      if (auth.error) return auth.error;
      recomputeStatuses(db);
      const includeArchived = url.searchParams.get('archived') === 'true';
      const list = db.devices.filter(d => includeArchived || !d.is_archived).map(d => buildEnrichedDevice(db, d));
      return jsonResp({ devices: list });
    }
    if (method === 'POST') {
      const auth = requireRole(request, url, ['Administrator', 'Operator']);
      if (auth.error) return auth.error;
      const body = await readJson(request);
      if (!body) return jsonResp({ error: 'Invalid request body' }, 400);
      const devId = String(body.device_id || '').trim();
      const name = String(body.name || '').trim();
      const catId = String(body.category_id || '').trim();
      if (!devId) return jsonResp({ error: 'Device ID is required' }, 400);
      if (!name) return jsonResp({ error: 'Device Name is required' }, 400);
      if (!catId) return jsonResp({ error: 'Category is required' }, 400);
      if (db.devices.some(d => !d.is_archived && d.device_id.toLowerCase() === devId.toLowerCase())) {
        return jsonResp({ error: 'Device ID already exists' }, 409);
      }
      const lat = Number(body.latitude);
      const lng = Number(body.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        return jsonResp({ error: 'Please enter valid coordinates' }, 400);
      }
      const validTopics = [];
      for (const t of (body.topics || [])) {
        const ts = String(t.topic || '').trim();
        if (!ts) continue;
        if (!validateTopic(ts)) return jsonResp({ error: 'Invalid MQTT Topic' }, 400);
        validTopics.push({ ...t, topic: ts });
      }
      const now = isoNow();
      const id = uuid();
      const newDev = {
        id,
        device_id: devId,
        name,
        description: String(body.description || ''),
        category_id: catId,
        manufacturer: String(body.manufacturer || ''),
        latitude: lat,
        longitude: lng,
        address: String(body.address || ''),
        installation_date: String(body.installation_date || ''),
        is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
        is_archived: false,
        created_at: now,
        updated_at: now,
        last_config_change: now
      };
      db.devices.push(newDev);
      for (const vt of validTopics) {
        db.device_topics.push({
          id: uuid(),
          device_id: id,
          broker_id: String(vt.broker_id || ''),
          topic: vt.topic,
          topic_type: vt.topic_type || 'Subscribe',
          payload_format: vt.payload_format || 'JSON',
          created_at: now
        });
      }
      db.device_status.push({ id: uuid(), device_id: id, status: 'Unknown', last_seen: null, last_payload: null, updated_at: now });
      addActivityLog(db, 'device', devId, `Device ${name} (${devId}) registered by ${auth.user.username}`, 'info');
      saveDb(db);
      return jsonResp({ device: buildEnrichedDevice(db, newDev) }, 201);
    }
  }

  // SINGLE DEVICE
  const devMatch = path.match(/^\/api\/devices\/([^/]+)(?:\/(telemetry|latest|history|restore))?$/);
  if (devMatch) {
    const targetId = decodeURIComponent(devMatch[1]);
    const sub = devMatch[2];
    const auth = requireRole(request, url, null);
    if (auth.error) return auth.error;
    const dev = db.devices.find(d => d.id === targetId || d.device_id === targetId);
    if (!dev) return jsonResp({ error: 'Device not found' }, 404);

    if (sub === 'telemetry' || sub === 'history') {
      const limit = Math.min(200, Number(url.searchParams.get('limit')) || 50);
      const rows = db.device_telemetry
        .filter(t => t.device_id === dev.id)
        .sort((a, b) => String(b.received_at).localeCompare(String(a.received_at)))
        .slice(0, limit);
      return jsonResp({ telemetry: rows, device_id: dev.device_id });
    }
    if (sub === 'latest') {
      const st = db.device_status.find(s => s.device_id === dev.id) || null;
      return jsonResp({ status: st, device_id: dev.device_id });
    }
    if (sub === 'restore' && method === 'POST') {
      const roleChk = requireRole(request, url, ['Administrator', 'Operator']);
      if (roleChk.error) return roleChk.error;
      dev.is_archived = false;
      dev.is_active = true;
      dev.updated_at = isoNow();
      addActivityLog(db, 'device', dev.device_id, `Device ${dev.name} (${dev.device_id}) restored by ${roleChk.user.username}`, 'info');
      saveDb(db);
      return jsonResp({ ok: true, device: buildEnrichedDevice(db, dev) });
    }
    if (method === 'GET') {
      recomputeStatuses(db);
      const logs = db.activity_logs.filter(a => a.device_id === dev.device_id).slice(0, 20);
      return jsonResp({ device: buildEnrichedDevice(db, dev), activity: logs });
    }
    if (method === 'PUT') {
      const roleChk = requireRole(request, url, ['Administrator', 'Operator']);
      if (roleChk.error) return roleChk.error;
      const body = await readJson(request);
      if (!body) return jsonResp({ error: 'Invalid request body' }, 400);
      const newDevId = body.device_id ? String(body.device_id).trim() : dev.device_id;
      if (!newDevId) return jsonResp({ error: 'Device ID cannot be empty' }, 400);
      if (newDevId.toLowerCase() !== dev.device_id.toLowerCase() && db.devices.some(d => !d.is_archived && d.id !== dev.id && d.device_id.toLowerCase() === newDevId.toLowerCase())) {
        return jsonResp({ error: 'Device ID already exists' }, 409);
      }
      if (body.latitude !== undefined && body.longitude !== undefined) {
        const lat = Number(body.latitude);
        const lng = Number(body.longitude);
        if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
          return jsonResp({ error: 'Please enter valid coordinates' }, 400);
        }
        dev.latitude = lat;
        dev.longitude = lng;
      }
      if (body.name !== undefined) {
        const n = String(body.name).trim();
        if (!n) return jsonResp({ error: 'Device Name is required' }, 400);
        dev.name = n;
      }
      if (body.description !== undefined) dev.description = String(body.description);
      if (body.category_id !== undefined) dev.category_id = String(body.category_id);
      if (body.manufacturer !== undefined) dev.manufacturer = String(body.manufacturer);
      if (body.address !== undefined) dev.address = String(body.address);
      if (body.installation_date !== undefined) dev.installation_date = String(body.installation_date);
      if (body.is_active !== undefined) dev.is_active = Boolean(body.is_active);
      if (Array.isArray(body.topics)) {
        const validTopics = [];
        for (const t of body.topics) {
          const ts = String(t.topic || '').trim();
          if (!ts) continue;
          if (!validateTopic(ts)) return jsonResp({ error: 'Invalid MQTT Topic' }, 400);
          validTopics.push({ ...t, topic: ts });
        }
        const now = isoNow();
        db.device_topics = db.device_topics.filter(t => t.device_id !== dev.id);
        for (const vt of validTopics) {
          db.device_topics.push({
            id: vt.id || uuid(),
            device_id: dev.id,
            broker_id: String(vt.broker_id || ''),
            topic: vt.topic,
            topic_type: vt.topic_type || 'Subscribe',
            payload_format: vt.payload_format || 'JSON',
            created_at: now
          });
        }
      }
      const now = isoNow();
      dev.device_id = newDevId;
      dev.updated_at = now;
      dev.last_config_change = now;
      addActivityLog(db, 'config', newDevId, `Device configuration updated by ${roleChk.user.username}`, 'info');
      saveDb(db);
      return jsonResp({ device: buildEnrichedDevice(db, dev) });
    }
    if (method === 'DELETE') {
      const roleChk = requireRole(request, url, ['Administrator', 'Operator']);
      if (roleChk.error) return roleChk.error;
      const isPermanent = url.searchParams.get('permanent') === 'true';
      if (isPermanent) {
        const id = dev.id;
        const code = dev.device_id;
        db.devices = db.devices.filter(d => d.id !== id);
        db.device_topics = db.device_topics.filter(t => t.device_id !== id);
        db.device_status = db.device_status.filter(s => s.device_id !== id);
        db.device_telemetry = db.device_telemetry.filter(t => t.device_id !== id);
        addActivityLog(db, 'device', code, `Device ${dev.name} (${code}) permanently deleted by ${roleChk.user.username}`, 'danger');
        saveDb(db);
        return jsonResp({ ok: true, permanent: true, device_id: code });
      }
      dev.is_archived = true;
      dev.is_active = false;
      dev.updated_at = isoNow();
      addActivityLog(db, 'archive', dev.device_id, `Device ${dev.name} (${dev.device_id}) archived by ${roleChk.user.username}`, 'warning');
      saveDb(db);
      return jsonResp({ ok: true, archived: true, device_id: dev.device_id });
    }
  }

  // CATEGORIES
  if (path === '/api/categories') {
    const auth = requireRole(request, url, null);
    if (auth.error) return auth.error;
    if (method === 'GET') return jsonResp({ categories: db.device_categories });
    if (method === 'POST') {
      const adm = requireRole(request, url, ['Administrator']);
      if (adm.error) return adm.error;
      const body = await readJson(request);
      const name = String(body?.name || '').trim();
      if (!name) return jsonResp({ error: 'Category name is required' }, 400);
      const cat = { id: uuid(), name, description: String(body.description || ''), icon: body.icon || 'radio', created_at: isoNow() };
      db.device_categories.push(cat);
      saveDb(db);
      return jsonResp({ category: cat }, 201);
    }
  }

  const catMatch = path.match(/^\/api\/categories\/([^/]+)$/);
  if (catMatch) {
    const cid = decodeURIComponent(catMatch[1]);
    const adm = requireRole(request, url, ['Administrator']);
    if (adm.error) return adm.error;
    const cat = db.device_categories.find(c => c.id === cid);
    if (!cat) return jsonResp({ error: 'Category not found' }, 404);
    if (method === 'PUT') {
      const body = await readJson(request);
      if (body?.name) cat.name = String(body.name).trim();
      if (body?.description !== undefined) cat.description = String(body.description);
      if (body?.icon) cat.icon = String(body.icon);
      saveDb(db);
      return jsonResp({ category: cat });
    }
    if (method === 'DELETE') {
      if (db.devices.some(d => !d.is_archived && d.category_id === cid)) {
        return jsonResp({ error: 'Category is currently used by active devices' }, 409);
      }
      db.device_categories = db.device_categories.filter(c => c.id !== cid);
      saveDb(db);
      return jsonResp({ ok: true });
    }
  }

  // BROKERS
  if (path === '/api/brokers') {
    const auth = requireRole(request, url, null);
    if (auth.error) return auth.error;
    if (method === 'GET') {
      const safe = db.mqtt_brokers.map(({ password, ...rest }) => ({ ...rest, has_password: Boolean(password) }));
      return jsonResp({ brokers: safe });
    }
    if (method === 'POST') {
      const roleChk = requireRole(request, url, ['Administrator', 'Operator']);
      if (roleChk.error) return roleChk.error;
      const body = await readJson(request);
      if (!body?.name || !body?.host) return jsonResp({ error: 'Broker name and host are required' }, 400);
      const brk = {
        id: uuid(),
        name: String(body.name).trim(),
        host: String(body.host).trim(),
        port: Number(body.port) || 8084,
        protocol: body.protocol || 'WSS',
        wsPath: body.wsPath || '/mqtt',
        username: String(body.username || ''),
        password: encryptSecret(body.password || ''),
        client_id: body.client_id || `kmtek-${Math.floor(1000 + Math.random() * 9000)}`,
        is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
        status: 'disconnected',
        created_at: isoNow()
      };
      db.mqtt_brokers.push(brk);
      addActivityLog(db, 'mqtt', null, `MQTT Broker '${brk.name}' added`, 'info');
      saveDb(db);
      const { password, ...safe } = brk;
      return jsonResp({ broker: { ...safe, has_password: Boolean(password) } }, 201);
    }
  }

  const brkMatch = path.match(/^\/api\/brokers\/([^/]+)(?:\/(test|status))?$/);
  if (brkMatch) {
    const bid = decodeURIComponent(brkMatch[1]);
    const bsub = brkMatch[2];
    const auth = requireRole(request, url, null);
    if (auth.error) return auth.error;
    const brk = db.mqtt_brokers.find(b => b.id === bid);
    if (!brk) return jsonResp({ error: 'Broker not found' }, 404);

    if (bsub === 'test' && method === 'POST') {
      const res = await tcpProbe(brk.host, brk.port);
      brk.status = res.ok ? 'connected' : 'disconnected';
      saveDb(db);
      return jsonResp({ ok: res.ok, status: brk.status, ...(res.ok ? { message: res.message } : { error: res.message }) }, res.ok ? 200 : 502);
    }
    if (bsub === 'status' && method === 'PUT') {
      const body = await readJson(request);
      if (body?.status) { brk.status = String(body.status); saveDb(db); }
      return jsonResp({ ok: true, status: brk.status });
    }
    if (method === 'PUT') {
      const roleChk = requireRole(request, url, ['Administrator', 'Operator']);
      if (roleChk.error) return roleChk.error;
      const body = await readJson(request);
      if (body?.name) brk.name = String(body.name).trim();
      if (body?.host) brk.host = String(body.host).trim();
      if (body?.port) brk.port = Number(body.port);
      if (body?.protocol) brk.protocol = String(body.protocol);
      if (body?.wsPath !== undefined) brk.wsPath = String(body.wsPath);
      if (body?.username !== undefined) brk.username = String(body.username);
      if (body?.password) brk.password = encryptSecret(String(body.password));
      if (body?.client_id !== undefined) brk.client_id = String(body.client_id);
      if (body?.is_active !== undefined) brk.is_active = Boolean(body.is_active);
      saveDb(db);
      const { password, ...safe } = brk;
      return jsonResp({ broker: { ...safe, has_password: Boolean(password) } });
    }
    if (method === 'DELETE') {
      const roleChk = requireRole(request, url, ['Administrator', 'Operator']);
      if (roleChk.error) return roleChk.error;
      db.mqtt_brokers = db.mqtt_brokers.filter(b => b.id !== bid);
      saveDb(db);
      return jsonResp({ ok: true });
    }
  }

  // MQTT INGEST
  if (method === 'POST' && path === '/api/mqtt/ingest') {
    const roleChk = requireRole(request, url, ['Administrator', 'Operator']);
    if (roleChk.error) return roleChk.error;
    const body = await readJson(request);
    if (!body) return jsonResp({ error: 'Invalid payload' }, 400);
    const topic = String(body.topic || '');
    let payload = body.payload;
    if (typeof payload === 'string') {
      try { payload = JSON.parse(payload); } catch { payload = { raw: payload }; }
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) payload = { value: payload };

    const now = isoNow();
    let dev = null;
    let matchedTopic = null;
    if (payload.device_id && String(payload.device_id).trim()) {
      const pid = String(payload.device_id).trim().toLowerCase();
      dev = db.devices.find(d => !d.is_archived && d.device_id.toLowerCase() === pid);
    }
    if (!dev && topic) {
      matchedTopic = db.device_topics.find(t => t.topic === topic && t.topic_type === 'Subscribe');
      if (matchedTopic) dev = db.devices.find(d => !d.is_archived && d.id === matchedTopic.device_id);
    } else if (dev && topic) {
      matchedTopic = db.device_topics.find(t => t.device_id === dev.id && t.topic === topic);
    }

    if (!dev) {
      db.unrecognized_messages.unshift({ id: uuid(), topic, payload, reason: 'Device ID or topic mapping not found', received_at: now });
      if (db.unrecognized_messages.length > 50) db.unrecognized_messages.length = 50;
      addActivityLog(db, 'mqtt_error', null, `Unrecognized MQTT message on topic '${topic}'`, 'warning');
      saveDb(db);
      return jsonResp({ recognized: false, error: 'Unrecognized device_id or topic', topic }, 422);
    }

    const telEntry = {
      id: uuid(),
      device_id: dev.id,
      topic_id: matchedTopic ? matchedTopic.id : null,
      payload,
      received_at: now,
      device_timestamp: payload.timestamp ? String(payload.timestamp) : now
    };
    db.device_telemetry.push(telEntry);
    if (db.device_telemetry.length > 2000) db.device_telemetry = db.device_telemetry.slice(-2000);

    const hasWarn = Boolean((payload.alert && String(payload.alert).trim()) || (typeof payload.battery === 'number' && payload.battery < 20));
    const newStatus = hasWarn ? 'Warning' : 'Online';
    const st = db.device_status.find(s => s.device_id === dev.id);
    if (st) {
      st.status = newStatus;
      st.last_seen = now;
      st.last_payload = payload;
      st.updated_at = now;
    }
    dev.updated_at = now;
    addActivityLog(db, 'telemetry', dev.device_id, `Telemetry received for ${dev.device_id} (${newStatus})`, hasWarn ? 'warning' : 'info');
    saveDb(db);
    return jsonResp({ recognized: true, device: buildEnrichedDevice(db, dev), telemetry: telEntry });
  }

  if (path === '/api/mqtt/unrecognized') {
    const auth = requireRole(request, url, null);
    if (auth.error) return auth.error;
    if (method === 'GET') return jsonResp({ messages: db.unrecognized_messages });
    if (method === 'DELETE') {
      const roleChk = requireRole(request, url, ['Administrator', 'Operator']);
      if (roleChk.error) return roleChk.error;
      db.unrecognized_messages = [];
      saveDb(db);
      return jsonResp({ ok: true });
    }
  }

  // SETTINGS
  if (path === '/api/settings') {
    const auth = requireRole(request, url, null);
    if (auth.error) return auth.error;
    if (method === 'GET') return jsonResp({ settings: db.settings });
    if (method === 'PUT') {
      const adm = requireRole(request, url, ['Administrator']);
      if (adm.error) return adm.error;
      const body = await readJson(request);
      Object.assign(db.settings, body || {});
      recomputeStatuses(db);
      addActivityLog(db, 'settings', null, `Application settings updated by ${adm.user.username}`, 'info');
      saveDb(db);
      return jsonResp({ settings: db.settings });
    }
  }

  // USERS
  if (path === '/api/users') {
    const adm = requireRole(request, url, ['Administrator']);
    if (adm.error) return adm.error;
    if (method === 'GET') {
      return jsonResp({ users: db.users.map(({ passwordHash, ...rest }) => rest) });
    }
    if (method === 'POST') {
      const body = await readJson(request);
      const uname = String(body?.username || '').trim().toLowerCase();
      const pwd = String(body?.password || '');
      if (!uname || !pwd) return jsonResp({ error: 'Username and password are required' }, 400);
      if (db.users.some(u => u.username.toLowerCase() === uname)) return jsonResp({ error: 'Username already exists' }, 409);
      const newU = {
        id: uuid(),
        username: uname,
        name: body.name ? String(body.name) : uname,
        email: String(body.email || ''),
        role: ['Administrator', 'Operator', 'Viewer'].includes(body.role) ? body.role : 'Viewer',
        passwordHash: sha256(pwd),
        isActive: true,
        created_at: isoNow()
      };
      db.users.push(newU);
      saveDb(db);
      const { passwordHash, ...safe } = newU;
      return jsonResp({ user: safe }, 201);
    }
  }

  const userMatch = path.match(/^\/api\/users\/([^/]+)$/);
  if (userMatch) {
    const uid = decodeURIComponent(userMatch[1]);
    const adm = requireRole(request, url, ['Administrator']);
    if (adm.error) return adm.error;
    const target = db.users.find(u => u.id === uid);
    if (!target) return jsonResp({ error: 'User not found' }, 404);
    if (method === 'PUT') {
      const body = await readJson(request);
      if (body?.name) target.name = String(body.name);
      if (body?.email !== undefined) target.email = String(body.email);
      if (['Administrator', 'Operator', 'Viewer'].includes(body?.role)) target.role = body.role;
      if (body?.isActive !== undefined) target.isActive = Boolean(body.isActive);
      if (body?.password) target.passwordHash = sha256(String(body.password));
      saveDb(db);
      const { passwordHash, ...safe } = target;
      return jsonResp({ user: safe });
    }
    if (method === 'DELETE') {
      if (target.id === adm.user.id) return jsonResp({ error: 'Cannot delete currently logged in user' }, 400);
      db.users = db.users.filter(u => u.id !== uid);
      saveDb(db);
      return jsonResp({ ok: true });
    }
  }

  return jsonResp({ error: 'API endpoint not found' }, 404);
}

export async function GET(request) { return handleRequest(request); }
export async function POST(request) { return handleRequest(request); }
export async function PUT(request) { return handleRequest(request); }
export async function DELETE(request) { return handleRequest(request); }
export async function OPTIONS(request) { return handleRequest(request); }
