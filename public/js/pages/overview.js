// Page: Overview Dashboard
window.IoTPages = window.IoTPages || {};

window.IoTPages.overview = (() => {
  let mapInstance = null;
  let catChart = null;

  function render(container) {
    const esc = IoTState.escapeHtml;
    const devices = IoTState.state.devices;
    const categories = IoTState.state.categories;
    const activities = IoTState.state.activities;

    const total = devices.length;
    const online = devices.filter(d => d.status === 'Online').length;
    const offline = devices.filter(d => d.status === 'Offline').length;
    const warning = devices.filter(d => d.status === 'Warning').length;
    const unknown = devices.filter(d => d.status === 'Unknown').length;

    const catCounts = categories.map(c => ({
      name: c.name,
      icon: c.icon,
      count: devices.filter(d => d.category_id === c.id).length
    }));

    container.innerHTML = `
      <div class="p-4 lg:p-6 max-w-[1600px] mx-auto space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 class="font-display font-bold text-2xl text-[#0F172A] dark:text-white">Dashboard Overview</h1>
            <p class="text-sm text-[#64748B] dark:text-slate-400">Real-time geographic telemetry and fleet health summary</p>
          </div>
          <div class="flex items-center gap-2.5 text-xs text-[#64748B] dark:text-slate-400">
            <i data-lucide="clock" class="w-4 h-4"></i>
            <span>Last Updated: <strong id="ov-last-updated" class="font-mono text-[#0F172A] dark:text-white">${IoTState.formatTime(new Date().toISOString())}</strong></span>
            <a href="#map" class="ml-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition">
              <i data-lucide="maximize-2" class="w-3.5 h-3.5 text-[#2563EB]"></i>
              Open Full Map
            </a>
          </div>
        </div>

        <!-- KPI Stats Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-2xs">
            <div class="flex items-center justify-between text-xs font-medium text-[#64748B] dark:text-slate-400 mb-2">
              <span>Total Devices</span>
              <span class="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] flex items-center justify-center"><i data-lucide="cpu" class="w-4 h-4"></i></span>
            </div>
            <div id="ov-stat-total" class="font-display font-bold text-2xl text-[#0F172A] dark:text-white">${total}</div>
            <div class="text-[11px] text-[#64748B] mt-1">${categories.length} categories configured</div>
          </div>

          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-2xs">
            <div class="flex items-center justify-between text-xs font-medium text-[#64748B] dark:text-slate-400 mb-2">
              <span>Online Devices</span>
              <span class="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-[#16A34A] flex items-center justify-center"><i data-lucide="wifi" class="w-4 h-4"></i></span>
            </div>
            <div id="ov-stat-online" class="font-display font-bold text-2xl text-[#16A34A]">${online}</div>
            <div class="text-[11px] text-[#64748B] mt-1">${total ? Math.round((online / total) * 100) : 0}% of fleet active</div>
          </div>

          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-2xs">
            <div class="flex items-center justify-between text-xs font-medium text-[#64748B] dark:text-slate-400 mb-2">
              <span>Warning</span>
              <span class="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-[#EAB308] flex items-center justify-center"><i data-lucide="alert-triangle" class="w-4 h-4"></i></span>
            </div>
            <div id="ov-stat-warning" class="font-display font-bold text-2xl text-[#EAB308]">${warning}</div>
            <div class="text-[11px] text-[#64748B] mt-1">Active with alerts</div>
          </div>

          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-2xs">
            <div class="flex items-center justify-between text-xs font-medium text-[#64748B] dark:text-slate-400 mb-2">
              <span>Offline Devices</span>
              <span class="w-7 h-7 rounded-lg bg-red-50 dark:bg-red-950/60 text-[#DC2626] flex items-center justify-center"><i data-lucide="wifi-off" class="w-4 h-4"></i></span>
            </div>
            <div id="ov-stat-offline" class="font-display font-bold text-2xl text-[#DC2626]">${offline}</div>
            <div class="text-[11px] text-[#64748B] mt-1">Timeout &gt; ${IoTState.state.settings.offlineTimeoutSeconds}s</div>
          </div>

          <div class="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-2xs">
            <div class="flex items-center justify-between text-xs font-medium text-[#64748B] dark:text-slate-400 mb-2">
              <span>Unknown</span>
              <span class="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#64748B] flex items-center justify-center"><i data-lucide="help-circle" class="w-4 h-4"></i></span>
            </div>
            <div id="ov-stat-unknown" class="font-display font-bold text-2xl text-[#64748B] dark:text-slate-300">${unknown}</div>
            <div class="text-[11px] text-[#64748B] mt-1">Awaiting first payload</div>
          </div>
        </div>

        <!-- Map-Centric Main Grid: Large Map Preview + Quick Device Access -->
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <!-- Largest Visual Element: Interactive Map Preview -->
          <div class="xl:col-span-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs flex flex-col" style="isolation: isolate;">
            <div class="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <i data-lucide="globe" class="w-4 h-4 text-[#2563EB]"></i>
                <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white">Live Device Map</h2>
              </div>
              <div class="flex items-center gap-2.5">
                <div id="overview-map-legend" class="flex items-center gap-3 text-[11px] font-medium">
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-[#16A34A]"></span>Online</span>
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-[#EAB308]"></span>Warning</span>
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-[#DC2626]"></span>Offline</span>
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-[#64748B]"></span>Unknown</span>
                </div>
                <button type="button" id="overview-legend-toggle" class="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#64748B] hover:bg-slate-50 dark:hover:bg-slate-800 transition" title="Sembunyikan/Tampilkan Legenda">
                  <i data-lucide="eye-off" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>
            <div id="overview-map" class="w-full h-[420px] z-10" style="width: 100%; height: 420px;"></div>
          </div>

          <!-- Right Column: Quick Device Access -->
          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs flex flex-col">
            <div class="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white">Device Quick Access</h2>
              <a href="#devices" class="text-xs font-semibold text-[#2563EB] hover:underline">View All</a>
            </div>
            <div class="flex-1 divide-y divide-[#E2E8F0] dark:divide-slate-800 max-h-[420px] overflow-y-auto">
              ${devices.length ? devices.slice(0, 8).map(d => {
                const sm = IoTState.getStatusMeta(d.status);
                return `
                  <div class="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition flex items-center justify-between gap-3 cursor-pointer overview-dev-item" data-id="${esc(d.id)}">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="w-2 h-2 rounded-full ${sm.dotClass} shrink-0"></span>
                        <span class="text-sm font-semibold text-[#0F172A] dark:text-white truncate">${esc(d.name)}</span>
                      </div>
                      <div class="text-xs text-[#64748B] font-mono mt-0.5 truncate">${esc(d.device_id)} • ${esc(d.category_name)}</div>
                    </div>
                    <div class="text-right shrink-0">
                      <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${sm.bgClass}">${sm.label}</span>
                      <div class="text-[11px] text-[#64748B] mt-0.5">${IoTState.timeAgo(d.last_seen)}</div>
                    </div>
                  </div>
                `;
              }).join('') : `<div class="p-8 text-center text-sm text-[#64748B]">No devices registered yet.</div>`}
            </div>
          </div>
        </div>

        <!-- Bottom Row: Device Categories + Device Activity -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 shadow-2xs">
            <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white mb-4">Device Categories</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div class="h-48 flex items-center justify-center">
                <canvas id="overview-cat-chart"></canvas>
              </div>
              <div class="space-y-2">
                ${catCounts.map(c => `
                  <div class="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60">
                    <span class="font-medium text-[#0F172A] dark:text-slate-200">${esc(c.name)}</span>
                    <span class="font-mono font-bold text-[#2563EB]">${c.count}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 shadow-2xs flex flex-col">
            <div class="flex items-center justify-between mb-4">
              <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white">Device Activity</h2>
              <span class="text-xs text-[#64748B]">Latest events</span>
            </div>
            <div class="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              ${activities.length ? activities.slice(0, 12).map(a => {
                const badgeCol = a.severity === 'danger' ? 'bg-[#DC2626]' : a.severity === 'warning' ? 'bg-[#EAB308]' : 'bg-[#2563EB]';
                return `
                  <div class="flex items-start gap-3 text-xs p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/50">
                    <span class="w-2 h-2 rounded-full ${badgeCol} mt-1.5 shrink-0"></span>
                    <div class="flex-1 min-w-0">
                      <div class="text-[#0F172A] dark:text-slate-200">${esc(a.message)}</div>
                      <div class="text-[11px] text-[#64748B] font-mono mt-0.5">${a.device_id ? esc(a.device_id) + ' • ' : ''}${IoTState.formatDateTime(a.timestamp)}</div>
                    </div>
                  </div>
                `;
              }).join('') : `<div class="text-sm text-[#64748B] text-center py-6">No recent activity</div>`}
            </div>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons({ nodes: [container] });

    // Init Overview Map
    const mapEl = document.getElementById('overview-map');
    const activeDevices = devices.filter(d => d.is_active);
    mapInstance = IoTMap.createDeviceMap(mapEl, { zoom: 5, showLayerToggle: true });
    mapInstance.setDevices(activeDevices);
    if (activeDevices.length) setTimeout(() => mapInstance.fitAll(), 260);

    const ovLegendBtn = document.getElementById('overview-legend-toggle');
    const ovLegendEl = document.getElementById('overview-map-legend');
    if (ovLegendBtn && ovLegendEl) {
      ovLegendBtn.addEventListener('click', () => {
        const hidden = ovLegendEl.classList.toggle('hidden');
        ovLegendBtn.innerHTML = `<i data-lucide="${hidden ? 'eye' : 'eye-off'}" class="w-3.5 h-3.5"></i>`;
        if (window.lucide) lucide.createIcons({ nodes: [ovLegendBtn] });
      });
    }

    // Quick access clicks focus marker on preview map
    container.querySelectorAll('.overview-dev-item').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-id');
        if (!mapInstance.focusDevice(id)) {
          window.location.hash = `#devices/${id}`;
        }
      });
    });

    // Category chart
    const chartCtx = document.getElementById('overview-cat-chart');
    if (chartCtx && window.Chart) {
      if (catChart) catChart.destroy();
      catChart = new Chart(chartCtx, {
        type: 'doughnut',
        data: {
          labels: catCounts.map(c => c.name),
          datasets: [{
            data: catCounts.map(c => c.count),
            backgroundColor: ['#2563EB', '#16A34A', '#0EA5E9', '#EAB308', '#8B5CF6', '#F97316', '#64748B'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          cutout: '66%'
        }
      });
    }
  }

  function refreshDevices() {
    if (!mapInstance) return;
    const devs = IoTState.state.devices;
    const activeDevices = devs.filter(d => d.is_active);
    mapInstance.setDevices(activeDevices);
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('ov-stat-total', devs.length);
    setTxt('ov-stat-online', devs.filter(d => d.status === 'Online').length);
    setTxt('ov-stat-warning', devs.filter(d => d.status === 'Warning').length);
    setTxt('ov-stat-offline', devs.filter(d => d.status === 'Offline').length);
    setTxt('ov-stat-unknown', devs.filter(d => d.status === 'Unknown').length);
    setTxt('ov-last-updated', IoTState.formatTime(new Date().toISOString()));
  }

  function destroy() {
    if (mapInstance) { mapInstance.destroy(); mapInstance = null; }
    if (catChart) { catChart.destroy(); catChart = null; }
  }

  return { render, destroy, refreshDevices };
})();
