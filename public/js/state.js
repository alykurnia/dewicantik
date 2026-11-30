// Shared Application State Store (Single Source of Truth synced with Backend)
window.IoTState = (() => {
  const listeners = new Set();

  const state = {
    user: null,
    settings: {
      appName: 'Dashboard KMTek',
      offlineTimeoutSeconds: 120,
      mapDefaultLat: -2.5489,
      mapDefaultLng: 113.9213,
      mapDefaultZoom: 5,
      mapDefaultLayer: 'osm',
      defaultTheme: 'light'
    },
    devices: [],
    categories: [],
    brokers: [],
    activities: [],
    unrecognized: [],
    unreadNotifications: 0,
    liveMqttMessages: [],
    currentRoute: 'overview',
    selectedDeviceId: null,
    sseConnected: false
  };

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function notify(topic = 'all') {
    listeners.forEach(fn => {
      try { fn(state, topic); } catch (e) { console.error(e); }
    });
  }

  async function refreshAll() {
    const [devRes, catRes, brkRes, ovRes, setRes] = await Promise.all([
      IoTApi.getDevices(false),
      IoTApi.getCategories(),
      IoTApi.getBrokers(),
      IoTApi.getOverview(),
      IoTApi.getSettings()
    ]);
    state.devices = devRes.devices || [];
    state.categories = catRes.categories || [];
    state.brokers = brkRes.brokers || [];
    state.activities = ovRes.activities || [];
    state.settings = Object.assign(state.settings, setRes.settings || {});
    notify('all');
  }

  function canEdit() {
    return state.user && (state.user.role === 'Administrator' || state.user.role === 'Operator');
  }

  function isAdmin() {
    return state.user && state.user.role === 'Administrator';
  }

  // Utilities
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(iso) {
    if (!iso) return 'Never';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString([], { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function timeAgo(iso) {
    if (!iso) return 'Never';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const sec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
    if (sec < 60) return `${sec}s ago`;
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    return `${Math.floor(sec / 86400)}d ago`;
  }

  function getStatusMeta(status) {
    switch (status) {
      case 'Online':
        return { label: 'ONLINE', color: '#16A34A', bgClass: 'bg-emerald-50 dark:bg-emerald-950/50 text-[#16A34A] border-emerald-200 dark:border-emerald-800', dotClass: 'bg-[#16A34A]', markerClass: 'iot-marker-online' };
      case 'Offline':
        return { label: 'OFFLINE', color: '#DC2626', bgClass: 'bg-red-50 dark:bg-red-950/50 text-[#DC2626] border-red-200 dark:border-red-800', dotClass: 'bg-[#DC2626]', markerClass: 'iot-marker-offline' };
      case 'Warning':
        return { label: 'WARNING', color: '#EAB308', bgClass: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-[#EAB308] border-amber-200 dark:border-amber-800', dotClass: 'bg-[#EAB308]', markerClass: 'iot-marker-warning' };
      default:
        return { label: 'UNKNOWN', color: '#64748B', bgClass: 'bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-slate-300 border-slate-200 dark:border-slate-700', dotClass: 'bg-[#64748B]', markerClass: 'iot-marker-unknown' };
    }
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const styles = {
      success: 'bg-emerald-600 text-white border-emerald-700',
      error: 'bg-[#DC2626] text-white border-red-700',
      warning: 'bg-amber-500 text-slate-950 border-amber-600',
      info: 'bg-slate-900 dark:bg-slate-800 text-white border-slate-700'
    };
    const iconName = type === 'success' ? 'check-circle-2' : type === 'error' ? 'alert-circle' : type === 'warning' ? 'alert-triangle' : 'info';
    const el = document.createElement('div');
    el.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium transition-all duration-200 ${styles[type] || styles.info}`;
    el.innerHTML = `<i data-lucide="${iconName}" class="w-4 h-4 shrink-0"></i><span class="flex-1">${escapeHtml(message)}</span>`;
    container.appendChild(el);
    if (window.lucide) lucide.createIcons({ nodes: [el] });
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  function debounce(fn, ms = 250) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  return {
    state,
    subscribe,
    notify,
    refreshAll,
    canEdit,
    isAdmin,
    escapeHtml,
    formatTime,
    formatDateTime,
    timeAgo,
    getStatusMeta,
    showToast,
    debounce
  };
})();
