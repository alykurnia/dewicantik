// API Client & Realtime SSE Bridge
window.IoTApi = (() => {
  const TOKEN_KEY = 'geoiot_auth_token';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }

  async function request(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(path, {
      ...options,
      headers
    });

    let data = null;
    const text = await res.text();
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: text || 'Invalid server response' };
    }

    if (!res.ok) {
      if (res.status === 401 && !path.includes('/api/auth/login')) {
        window.dispatchEvent(new CustomEvent('iot:unauthorized'));
      }
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  return {
    getToken,
    setToken,
    // Auth
    login: (username, password) => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    logout: () => request('/api/auth/logout', { method: 'POST' }).catch(() => {}),
    me: () => request('/api/auth/me'),

    // Overview
    getOverview: () => request('/api/overview'),

    // Devices
    getDevices: (includeArchived = false) => request(`/api/devices?archived=${includeArchived}`),
    getMapDevices: (includeInactive = false) => request(`/api/devices/map?includeInactive=${includeInactive}`),
    getDevice: (id) => request(`/api/devices/${encodeURIComponent(id)}`),
    createDevice: (payload) => request('/api/devices', { method: 'POST', body: JSON.stringify(payload) }),
    updateDevice: (id, payload) => request(`/api/devices/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteDevice: (id, permanent = false) => request(`/api/devices/${encodeURIComponent(id)}${permanent ? '?permanent=true' : ''}`, { method: 'DELETE' }),
    restoreDevice: (id) => request(`/api/devices/${encodeURIComponent(id)}/restore`, { method: 'POST' }),
    getTelemetry: (id, limit = 50) => request(`/api/devices/${encodeURIComponent(id)}/telemetry?limit=${limit}`),
    getLatestData: (id) => request(`/api/devices/${encodeURIComponent(id)}/latest`),

    // Categories
    getCategories: () => request('/api/categories'),
    createCategory: (payload) => request('/api/categories', { method: 'POST', body: JSON.stringify(payload) }),
    updateCategory: (id, payload) => request(`/api/categories/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteCategory: (id) => request(`/api/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }),

    // Brokers & MQTT
    getBrokers: () => request('/api/brokers'),
    createBroker: (payload) => request('/api/brokers', { method: 'POST', body: JSON.stringify(payload) }),
    updateBroker: (id, payload) => request(`/api/brokers/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteBroker: (id) => request(`/api/brokers/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    testBroker: (id) => request(`/api/brokers/${encodeURIComponent(id)}/test`, { method: 'POST' }),
    setBrokerStatus: (id, status) => request(`/api/brokers/${encodeURIComponent(id)}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
    ingestMqtt: (topic, payload) => request('/api/mqtt/ingest', { method: 'POST', body: JSON.stringify({ topic, payload }) }),
    getUnrecognized: () => request('/api/mqtt/unrecognized'),
    clearUnrecognized: () => request('/api/mqtt/unrecognized', { method: 'DELETE' }),

    // Settings & Users
    getSettings: () => request('/api/settings'),
    updateSettings: (payload) => request('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),
    getUsers: () => request('/api/users'),
    createUser: (payload) => request('/api/users', { method: 'POST', body: JSON.stringify(payload) }),
    updateUser: (id, payload) => request(`/api/users/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteUser: (id) => request(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),

    // SSE Stream
    connectEvents(onEvent, onStateChange) {
      const token = getToken();
      if (!token) return null;
      const es = new EventSource(`/api/events?token=${encodeURIComponent(token)}`);
      es.onopen = () => onStateChange && onStateChange(true);
      es.onerror = () => onStateChange && onStateChange(false);
      ['connected', 'devices_updated', 'telemetry_received', 'brokers_updated', 'unrecognized_message', 'settings_updated'].forEach(evt => {
        es.addEventListener(evt, (e) => {
          try {
            const parsed = JSON.parse(e.data);
            onEvent(evt, parsed);
          } catch {}
        });
      });
      return es;
    }
  };
})();
