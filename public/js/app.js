// Main Application Controller, Auth Gate, Hash Router, Global Search, Notifications, Theme & SSE
window.IoTApp = (() => {
  const THEME_KEY = 'geoiot_theme';
  let currentPageModule = null;
  let sseSource = null;

  function setTheme(theme) {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    localStorage.setItem(THEME_KEY, theme);
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'light';
    setTheme(saved);
  }

  function updateShellChrome() {
    const user = IoTState.state.user;
    const settings = IoTState.state.settings;
    const brandEl = document.getElementById('brand-name');
    if (brandEl && settings.appName) brandEl.textContent = settings.appName;

    if (user) {
      document.getElementById('user-avatar').textContent = (user.name || user.username || 'U')[0].toUpperCase();
      document.getElementById('user-display-name').textContent = user.name || user.username;
      document.getElementById('user-display-role').textContent = user.role;
      document.getElementById('dropdown-user-name').textContent = user.name;
      document.getElementById('dropdown-user-email').textContent = `${user.username} • ${user.role}`;
    }

    const addBtn = document.getElementById('topbar-add-device-btn');
    if (addBtn) {
      if (IoTState.canEdit()) addBtn.classList.remove('hidden');
      else addBtn.classList.add('hidden');
    }

    const mapBadge = document.getElementById('nav-map-badge');
    if (mapBadge) mapBadge.textContent = IoTState.state.devices.filter(d => d.is_active).length;

    IoTMqttClient.updateNavMqttDot();
    renderNotifications();
  }

  function renderNotifications() {
    const listEl = document.getElementById('notif-list');
    const dotEl = document.getElementById('notif-dot');
    if (!listEl) return;

    if (IoTState.state.unreadNotifications > 0) dotEl.classList.remove('hidden');
    else dotEl.classList.add('hidden');

    const esc = IoTState.escapeHtml;
    const acts = IoTState.state.activities.slice(0, 12);
    listEl.innerHTML = acts.length ? acts.map(a => `
      <div class="px-4 py-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50">
        <div class="text-[#0F172A] dark:text-slate-200">${esc(a.message)}</div>
        <div class="text-[11px] font-mono text-[#64748B] mt-0.5">${IoTState.timeAgo(a.timestamp)}</div>
      </div>
    `).join('') : `<div class="p-4 text-center text-xs text-[#64748B]">No recent notifications</div>`;
  }

  function setActiveNav(routeKey) {
    document.querySelectorAll('.nav-link').forEach(link => {
      const target = link.getAttribute('data-nav');
      if (target === routeKey) link.classList.add('active');
      else link.classList.remove('active');
    });
  }

  async function renderCurrentRoute() {
    const hash = window.location.hash || '#overview';
    const [rawPath, queryStr] = hash.slice(1).split('?');
    const parts = rawPath.split('/').filter(Boolean);
    const route = parts[0] || 'overview';
    const param = parts[1] || null;
    const query = new URLSearchParams(queryStr || '');

    if (currentPageModule && currentPageModule.destroy) {
      currentPageModule.destroy();
    }

    const main = document.getElementById('main-content');
    IoTState.state.currentRoute = route;
    IoTState.state.selectedDeviceId = param;

    if (route === 'map') {
      setActiveNav('map');
      currentPageModule = IoTPages.map;
      currentPageModule.render(main);
      const focusId = query.get('focus');
      if (focusId) currentPageModule.focusDeviceOnLoad(focusId);
    } else if (route === 'devices' && param) {
      setActiveNav('devices');
      currentPageModule = IoTPages.deviceDetail;
      await currentPageModule.render(main, param);
    } else if (route === 'devices') {
      setActiveNav('devices');
      currentPageModule = IoTPages.devices;
      currentPageModule.render(main);
    } else if (route === 'mqtt') {
      setActiveNav('mqtt');
      currentPageModule = IoTPages.mqtt;
      await currentPageModule.render(main);
    } else if (route === 'settings') {
      setActiveNav('settings');
      currentPageModule = IoTPages.settings;
      await currentPageModule.render(main);
    } else {
      setActiveNav('overview');
      currentPageModule = IoTPages.overview;
      currentPageModule.render(main);
    }

    // Close mobile sidebar on navigate
    closeMobileSidebar();
  }

  function openMobileSidebar() {
    document.getElementById('sidebar').classList.remove('-translate-x-full');
    document.getElementById('sidebar-backdrop').classList.remove('hidden');
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.add('-translate-x-full');
    document.getElementById('sidebar-backdrop').classList.add('hidden');
  }

  function startRealtimeStream() {
    if (sseSource) { try { sseSource.close(); } catch {} }
    sseSource = IoTApi.connectEvents(async (evtName) => {
      if (['devices_updated', 'telemetry_received', 'brokers_updated', 'settings_updated', 'unrecognized_message'].includes(evtName)) {
        if (evtName === 'telemetry_received' || evtName === 'unrecognized_message') {
          IoTState.state.unreadNotifications++;
        }
        try {
          await IoTState.refreshAll();
          const syncEl = document.getElementById('sidebar-last-sync');
          if (syncEl) syncEl.textContent = `Synced ${IoTState.formatTime(new Date().toISOString())}`;
          // Re-render current page smoothly without destroying active map if supported
          if (!document.getElementById('modal-root').innerHTML.trim()) {
            if (currentPageModule && currentPageModule.refreshDevices) {
              currentPageModule.refreshDevices();
            } else {
              renderCurrentRoute();
            }
          }
        } catch {}
      }
    }, (isOnline) => {
      IoTState.state.sseConnected = isOnline;
      const badge = document.getElementById('sse-badge');
      if (badge) {
        badge.innerHTML = isOnline
          ? `<span class="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse"></span> Live`
          : `<span class="w-2 h-2 rounded-full bg-[#EAB308]"></span> Reconnecting`;
        badge.className = isOnline ? 'inline-flex items-center gap-1.5 font-medium text-[#16A34A]' : 'inline-flex items-center gap-1.5 font-medium text-[#EAB308]';
      }
    });
  }

  function showAuthScreen() {
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    if (sseSource) { try { sseSource.close(); } catch {}; sseSource = null; }
    IoTMqttClient.disconnectAll();
  }

  async function enterDashboard(user) {
    IoTState.state.user = user;
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    await IoTState.refreshAll();
    updateShellChrome();
    startRealtimeStream();
    IoTMqttClient.connectAllActive();
    await renderCurrentRoute();
  }

  function bindGlobalUi() {
    // Login form
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('login-error');
      errEl.classList.add('hidden');
      const u = document.getElementById('login-username').value.trim();
      const p = document.getElementById('login-password').value;
      try {
        const res = await IoTApi.login(u, p);
        IoTApi.setToken(res.token);
        await enterDashboard(res.user);
        IoTState.showToast(`Welcome, ${res.user.name}`, 'success');
      } catch (err) {
        errEl.textContent = err.message || 'Sign in failed';
        errEl.classList.remove('hidden');
      }
    });

    document.querySelectorAll('.demo-login-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('login-username').value = btn.getAttribute('data-demo-user');
        document.getElementById('login-password').value = btn.getAttribute('data-demo-pass');
        document.getElementById('login-form').requestSubmit();
      });
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', async () => {
      await IoTApi.logout();
      IoTApi.setToken('');
      IoTState.state.user = null;
      document.getElementById('user-dropdown').classList.add('hidden');
      showAuthScreen();
    });

    // Sidebar mobile
    document.getElementById('sidebar-open-btn').addEventListener('click', openMobileSidebar);
    document.getElementById('sidebar-close-btn').addEventListener('click', closeMobileSidebar);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    // Theme
    document.getElementById('theme-toggle-btn').addEventListener('click', () => {
      const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      setTheme(next);
    });

    // Topbar Add Device
    document.getElementById('topbar-add-device-btn').addEventListener('click', () => IoTModals.openDeviceModal());

    // Dropdown toggles
    document.getElementById('user-menu-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('user-dropdown').classList.toggle('hidden');
      document.getElementById('notif-dropdown').classList.add('hidden');
    });
    document.getElementById('notif-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('notif-dropdown').classList.toggle('hidden');
      document.getElementById('user-dropdown').classList.add('hidden');
    });
    document.getElementById('notif-clear-btn').addEventListener('click', () => {
      IoTState.state.unreadNotifications = 0;
      renderNotifications();
    });
    document.addEventListener('click', () => {
      document.getElementById('user-dropdown').classList.add('hidden');
      document.getElementById('notif-dropdown').classList.add('hidden');
      document.getElementById('global-search-results').classList.add('hidden');
    });

    // Global Search (debounced)
    const searchInput = document.getElementById('global-search-input');
    const searchResults = document.getElementById('global-search-results');
    searchInput.addEventListener('input', IoTState.debounce(() => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) { searchResults.classList.add('hidden'); return; }
      const matches = IoTState.state.devices.filter(d =>
        `${d.device_id} ${d.name} ${d.address || ''} ${d.primary_topic || ''}`.toLowerCase().includes(q)
      ).slice(0, 6);
      const esc = IoTState.escapeHtml;
      searchResults.innerHTML = matches.length ? matches.map(d => {
        const sm = IoTState.getStatusMeta(d.status);
        return `
          <div class="p-3 hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-800 last:border-0 flex items-center justify-between gap-2 cursor-pointer global-search-hit" data-id="${esc(d.id)}">
            <div class="min-w-0">
              <div class="text-xs font-semibold text-[#0F172A] dark:text-white truncate">${esc(d.name)}</div>
              <div class="font-mono text-[11px] text-[#2563EB]">${esc(d.device_id)}</div>
            </div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold border ${sm.bgClass}">${sm.label}</span>
          </div>
        `;
      }).join('') : `<div class="p-4 text-xs text-[#64748B] text-center">No matching devices</div>`;
      searchResults.classList.remove('hidden');
      searchResults.querySelectorAll('.global-search-hit').forEach(el => {
        el.addEventListener('click', () => {
          searchResults.classList.add('hidden');
          window.location.hash = `#devices/${el.getAttribute('data-id')}`;
        });
      });
    }, 200));

    // State subscriber
    IoTState.subscribe((st, topic) => {
      updateShellChrome();
      if ((topic === 'brokers' || topic === 'mqtt_message') && IoTState.state.currentRoute === 'mqtt' && currentPageModule && currentPageModule.refreshLive) {
        currentPageModule.refreshLive();
      }
    });

    // Hash routing
    window.addEventListener('hashchange', () => {
      if (IoTState.state.user) renderCurrentRoute();
    });

    // Unauthorized event
    window.addEventListener('iot:unauthorized', () => {
      IoTApi.setToken('');
      IoTState.state.user = null;
      showAuthScreen();
    });
  }

  async function init() {
    initTheme();
    bindGlobalUi();
    if (window.lucide) lucide.createIcons();

    const token = IoTApi.getToken();
    if (token) {
      try {
        const me = await IoTApi.me();
        await enterDashboard(me.user);
        return;
      } catch {
        IoTApi.setToken('');
      }
    }
    showAuthScreen();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { setTheme };
})();
