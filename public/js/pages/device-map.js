// Page: Full Interactive Device Map (Map-Centric View)
window.IoTPages = window.IoTPages || {};

window.IoTPages.map = (() => {
  let mapInstance = null;
  let filters = {
    search: '',
    category: 'all',
    status: 'all',
    showInactive: false,
    layer: null
  };
  let sidePanelOpen = true;
  let mobileSheetOpen = false;
  let overlayVisible = true;

  function getFilteredDevices() {
    const q = filters.search.trim().toLowerCase();
    return IoTState.state.devices.filter(d => {
      if (!filters.showInactive && !d.is_active) return false;
      if (filters.category !== 'all' && d.category_id !== filters.category) return false;
      if (filters.status !== 'all' && d.status !== filters.status) return false;
      if (q) {
        const hay = `${d.device_id} ${d.name} ${d.address || ''} ${d.category_name} ${d.primary_topic || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderDeviceListHtml(list) {
    const esc = IoTState.escapeHtml;
    if (!list.length) {
      return `<div class="p-6 text-center text-xs text-[#64748B]">No devices match current filters.</div>`;
    }
    return list.map(d => {
      const sm = IoTState.getStatusMeta(d.status);
      return `
        <button type="button" class="map-device-item w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition flex items-start justify-between gap-2.5 border-b border-[#E2E8F0] dark:border-slate-800" data-id="${esc(d.id)}">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full ${sm.dotClass} shrink-0"></span>
              <span class="text-xs font-semibold text-[#0F172A] dark:text-white truncate">${esc(d.name)}</span>
            </div>
            <div class="font-mono text-[11px] text-[#2563EB] dark:text-blue-400 mt-0.5">${esc(d.device_id)}</div>
            <div class="text-[11px] text-[#64748B] truncate mt-0.5">${esc(d.address || `${d.latitude.toFixed(4)}, ${d.longitude.toFixed(4)}`)}</div>
          </div>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold border shrink-0 ${sm.bgClass}">${sm.label}</span>
        </button>
      `;
    }).join('');
  }

  function render(container) {
    const esc = IoTState.escapeHtml;
    const categories = IoTState.state.categories;
    if (!filters.layer) filters.layer = IoTState.state.settings.mapDefaultLayer || 'osm';
    const filtered = getFilteredDevices();

    const online = filtered.filter(d => d.status === 'Online').length;
    const offline = filtered.filter(d => d.status === 'Offline').length;
    const warning = filtered.filter(d => d.status === 'Warning').length;
    const unknown = filtered.filter(d => d.status === 'Unknown').length;

    container.innerHTML = `
      <div class="relative w-full h-[calc(100vh-4rem)] flex overflow-hidden" style="height: calc(100vh - 4rem); min-height: 500px; isolation: isolate;">
        <!-- Main Map Area -->
        <div class="relative flex-1 h-full flex flex-col" style="min-width: 0; min-height: 420px;">
          <!-- Top Map Controls & Mini Stats Overlay -->
          <div class="absolute top-3 left-3 right-3 z-[400] flex flex-col gap-2 pointer-events-none">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <!-- Compact Floating Stats Pill (Legenda) -->
              <div id="map-stats-pill" class="${overlayVisible ? '' : 'hidden '}pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-md px-3.5 py-2 flex flex-wrap items-center gap-3 text-xs">
                <span class="font-display font-bold text-[#0F172A] dark:text-white">Showing <span id="map-visible-count">${filtered.length}</span></span>
                <span class="h-3.5 w-px bg-[#E2E8F0] dark:bg-slate-700"></span>
                <span class="inline-flex items-center gap-1.5 text-[#16A34A] font-semibold"><span class="w-2 h-2 rounded-full bg-[#16A34A]"></span><span id="map-stat-online">${online}</span> Online</span>
                <span class="inline-flex items-center gap-1.5 text-[#EAB308] font-semibold"><span class="w-2 h-2 rounded-full bg-[#EAB308]"></span><span id="map-stat-warning">${warning}</span> Warn</span>
                <span class="inline-flex items-center gap-1.5 text-[#DC2626] font-semibold"><span class="w-2 h-2 rounded-full bg-[#DC2626]"></span><span id="map-stat-offline">${offline}</span> Offline</span>
                <span class="inline-flex items-center gap-1.5 text-[#64748B] font-semibold"><span class="w-2 h-2 rounded-full bg-[#64748B]"></span><span id="map-stat-unknown">${unknown}</span> Unknown</span>
                <span class="hidden sm:inline-block h-3.5 w-px bg-[#E2E8F0] dark:bg-slate-700"></span>
                <span id="map-view-info" class="hidden sm:inline-block font-mono text-[11px] text-[#64748B]">Zoom: 5</span>
              </div>

              <!-- Map Action Buttons -->
              <div class="pointer-events-auto flex items-center gap-2 ml-auto">
                <button id="map-toggle-overlay-btn" class="px-3 py-2 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 shadow-md text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 transition" title="Sembunyikan/Tampilkan Legenda & Filter">
                  <i data-lucide="${overlayVisible ? 'eye-off' : 'eye'}" class="w-3.5 h-3.5 text-[#64748B]"></i>
                  <span class="hidden sm:inline">${overlayVisible ? 'Sembunyikan Legenda' : 'Tampilkan Legenda'}</span>
                </button>
                <button id="map-fit-btn" class="px-3 py-2 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 shadow-md text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 transition" title="Fit all markers">
                  <i data-lucide="scan" class="w-3.5 h-3.5 text-[#2563EB]"></i>
                  <span class="hidden sm:inline">Fit All</span>
                </button>
                <div id="map-layer-toggle" class="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-md p-1 flex items-center gap-1">
                  <button type="button" data-layer="osm" class="map-layer-btn px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.layer === 'osm' ? 'bg-[#2563EB] text-white shadow-xs' : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}">Peta</button>
                  <button type="button" data-layer="satellite" class="map-layer-btn px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.layer === 'satellite' ? 'bg-[#2563EB] text-white shadow-xs' : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}">Satelit</button>
                  <button type="button" data-layer="carto" class="map-layer-btn hidden sm:inline-block px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.layer === 'carto' ? 'bg-[#2563EB] text-white shadow-xs' : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}">Vector</button>
                </div>
                <button id="map-toggle-panel-btn" class="hidden lg:inline-flex px-3 py-2 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 shadow-md text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 items-center gap-1.5 transition">
                  <i data-lucide="panel-right" class="w-3.5 h-3.5 text-[#2563EB]"></i>
                  <span>Device List</span>
                </button>
              </div>
            </div>

            <!-- Filter & Search Bar -->
            <div id="map-filter-bar" class="${overlayVisible ? '' : 'hidden '}pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-md p-2 flex flex-wrap items-center gap-2 max-w-4xl">
              <div class="relative flex-1 min-w-[160px]">
                <i data-lucide="search" class="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2"></i>
                <input id="map-device-search" type="text" value="${esc(filters.search)}" placeholder="Filter device ID, name..."
                  class="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
              </div>

              <div class="relative flex-1 min-w-[160px]">
                <i data-lucide="compass" class="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2"></i>
                <input id="map-location-search" type="text" placeholder="Search city / location (Enter)..."
                  class="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
              </div>

              <select id="map-cat-filter" class="px-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="all">All Categories</option>
                ${categories.map(c => `<option value="${esc(c.id)}" ${filters.category === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>

              <select id="map-status-filter" class="px-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="all" ${filters.status === 'all' ? 'selected' : ''}>All Status</option>
                <option value="Online" ${filters.status === 'Online' ? 'selected' : ''}>Online</option>
                <option value="Warning" ${filters.status === 'Warning' ? 'selected' : ''}>Warning</option>
                <option value="Offline" ${filters.status === 'Offline' ? 'selected' : ''}>Offline</option>
                <option value="Unknown" ${filters.status === 'Unknown' ? 'selected' : ''}>Unknown</option>
              </select>

              <label class="inline-flex items-center gap-1.5 px-2 text-xs text-[#64748B] cursor-pointer select-none">
                <input id="map-show-inactive" type="checkbox" ${filters.showInactive ? 'checked' : ''} class="rounded text-[#2563EB]" />
                <span>Inactive</span>
              </label>
            </div>
          </div>

          <!-- Full Leaflet Canvas -->
          <div id="full-device-map" class="w-full h-full z-10" style="width: 100%; height: 100%;"></div>

          <!-- Mobile Bottom Sheet Trigger & Drawer -->
          <div class="lg:hidden absolute bottom-3 left-3 right-16 z-[400]">
            <button id="mobile-sheet-toggle" class="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 shadow-lg flex items-center justify-between text-xs font-semibold">
              <span class="flex items-center gap-2"><i data-lucide="list" class="w-4 h-4 text-[#2563EB]"></i> Devices (${filtered.length})</span>
              <i data-lucide="chevron-up" class="w-4 h-4"></i>
            </button>
          </div>
          <div id="mobile-bottom-sheet" class="lg:hidden fixed inset-x-0 bottom-0 z-[500] bg-white dark:bg-slate-900 border-t border-[#E2E8F0] dark:border-slate-700 rounded-t-2xl shadow-2xl max-h-[65vh] flex flex-col bottom-sheet ${mobileSheetOpen ? 'translate-y-0' : 'translate-y-full'}">
            <div class="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <span class="font-display font-bold text-sm">Devices on Map</span>
              <button id="mobile-sheet-close" class="p-1 rounded-lg text-[#64748B]"><i data-lucide="x" class="w-5 h-5"></i></button>
            </div>
            <div id="mobile-sheet-list" class="flex-1 overflow-y-auto">${renderDeviceListHtml(filtered)}</div>
          </div>
        </div>

        <!-- Desktop Collapsible Side Panel -->
        <aside id="map-side-panel" class="${sidePanelOpen ? 'hidden lg:flex' : 'hidden'} w-80 bg-white dark:bg-slate-900 border-l border-[#E2E8F0] dark:border-slate-800 flex-col shrink-0 z-20">
          <div class="px-4 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 class="font-display font-bold text-sm text-[#0F172A] dark:text-white">Devices (${filtered.length})</h3>
              <p class="text-[11px] text-[#64748B]">Click a device to locate on map</p>
            </div>
            ${IoTState.canEdit() ? `
              <button id="map-panel-add-btn" class="p-1.5 rounded-lg bg-[#2563EB] text-white hover:bg-blue-700 transition" title="Add Device">
                <i data-lucide="plus" class="w-4 h-4"></i>
              </button>
            ` : ''}
          </div>
          <div id="map-side-list" class="flex-1 overflow-y-auto">${renderDeviceListHtml(filtered)}</div>
        </aside>
      </div>
    `;

    if (window.lucide) lucide.createIcons({ nodes: [container] });

    const mapEl = document.getElementById('full-device-map');
    mapInstance = IoTMap.createDeviceMap(mapEl, { layer: filters.layer, zoomControl: 'bottomright' });
    mapInstance.setDevices(filtered);
    if (filtered.length) setTimeout(() => mapInstance.fitAll(), 260);

    const updateViewInfo = () => {
      const infoEl = document.getElementById('map-view-info');
      if (infoEl && mapInstance) {
        const c = mapInstance.map.getCenter();
        infoEl.textContent = `Zoom: ${mapInstance.map.getZoom()} • ${c.lat.toFixed(2)}, ${c.lng.toFixed(2)}`;
      }
    };
    mapInstance.map.on('zoomend moveend', updateViewInfo);

    function applyFilterUpdates() {
      const list = getFilteredDevices();
      mapInstance.setDevices(list);
      document.getElementById('map-visible-count').textContent = list.length;
      document.getElementById('map-stat-online').textContent = list.filter(d => d.status === 'Online').length;
      document.getElementById('map-stat-warning').textContent = list.filter(d => d.status === 'Warning').length;
      document.getElementById('map-stat-offline').textContent = list.filter(d => d.status === 'Offline').length;
      document.getElementById('map-stat-unknown').textContent = list.filter(d => d.status === 'Unknown').length;

      const html = renderDeviceListHtml(list);
      const sideList = document.getElementById('map-side-list');
      const mobList = document.getElementById('mobile-sheet-list');
      if (sideList) sideList.innerHTML = html;
      if (mobList) mobList.innerHTML = html;
      bindListClicks();
    }

    function bindListClicks() {
      container.querySelectorAll('.map-device-item').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          mapInstance.focusDevice(id);
          mobileSheetOpen = false;
          const sheet = document.getElementById('mobile-bottom-sheet');
          if (sheet) sheet.classList.add('translate-y-full');
        });
      });
    }
    bindListClicks();

    // Controls
    document.getElementById('map-device-search').addEventListener('input', IoTState.debounce((e) => {
      filters.search = e.target.value;
      applyFilterUpdates();
    }, 220));

    document.getElementById('map-location-search').addEventListener('keydown', async (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const q = e.target.value.trim();
      if (!q) return;
      try {
        const res = await IoTMap.searchLocation(q);
        if (res && res.length) {
          const best = res[0];
          mapInstance.map.flyTo([parseFloat(best.lat), parseFloat(best.lon)], 12);
          IoTState.showToast(`Jumped to ${best.display_name.split(',')[0]}`, 'info');
        } else {
          IoTState.showToast('Location not found', 'warning');
        }
      } catch {
        IoTState.showToast('Location search unavailable offline', 'warning');
      }
    });

    document.getElementById('map-cat-filter').addEventListener('change', (e) => { filters.category = e.target.value; applyFilterUpdates(); });
    document.getElementById('map-status-filter').addEventListener('change', (e) => { filters.status = e.target.value; applyFilterUpdates(); });
    document.getElementById('map-show-inactive').addEventListener('change', (e) => { filters.showInactive = e.target.checked; applyFilterUpdates(); });
    container.querySelectorAll('.map-layer-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        filters.layer = btn.getAttribute('data-layer');
        mapInstance.setLayer(filters.layer);
        container.querySelectorAll('.map-layer-btn').forEach(b => {
          const active = b.getAttribute('data-layer') === filters.layer;
          b.className = `map-layer-btn ${b.getAttribute('data-layer') === 'carto' ? 'hidden sm:inline-block ' : ''}px-2.5 py-1 rounded-lg text-xs font-semibold transition ${active ? 'bg-[#2563EB] text-white shadow-xs' : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`;
        });
      });
    });
    document.getElementById('map-fit-btn').addEventListener('click', () => mapInstance.fitAll());

    const toggleOverlayBtn = document.getElementById('map-toggle-overlay-btn');
    toggleOverlayBtn.addEventListener('click', () => {
      overlayVisible = !overlayVisible;
      const statsPill = document.getElementById('map-stats-pill');
      const filterBar = document.getElementById('map-filter-bar');
      if (overlayVisible) {
        statsPill.classList.remove('hidden');
        filterBar.classList.remove('hidden');
      } else {
        statsPill.classList.add('hidden');
        filterBar.classList.add('hidden');
      }
      toggleOverlayBtn.innerHTML = `<i data-lucide="${overlayVisible ? 'eye-off' : 'eye'}" class="w-3.5 h-3.5 text-[#64748B]"></i><span class="hidden sm:inline">${overlayVisible ? 'Sembunyikan Legenda' : 'Tampilkan Legenda'}</span>`;
      if (window.lucide) lucide.createIcons({ nodes: [toggleOverlayBtn] });
    });

    document.getElementById('map-toggle-panel-btn').addEventListener('click', () => {
      sidePanelOpen = !sidePanelOpen;
      const panel = document.getElementById('map-side-panel');
      if (sidePanelOpen) { panel.classList.remove('hidden'); panel.classList.add('lg:flex'); }
      else { panel.classList.add('hidden'); panel.classList.remove('lg:flex'); }
      setTimeout(() => mapInstance.map.invalidateSize(), 150);
    });

    const addBtn = document.getElementById('map-panel-add-btn');
    if (addBtn) addBtn.addEventListener('click', () => IoTModals.openDeviceModal());

    function refreshDevices() {
      if (!mapInstance) return;
      applyFilterUpdates();
    }

    // Mobile sheet
    document.getElementById('mobile-sheet-toggle').addEventListener('click', () => {
      document.getElementById('mobile-bottom-sheet').classList.remove('translate-y-full');
    });
    document.getElementById('mobile-sheet-close').addEventListener('click', () => {
      document.getElementById('mobile-bottom-sheet').classList.add('translate-y-full');
    });

    currentRefreshFn = refreshDevices;
  }

  let currentRefreshFn = null;
  function refreshDevices() {
    if (currentRefreshFn) currentRefreshFn();
  }

  function focusDeviceOnLoad(deviceId) {
    setTimeout(() => {
      if (mapInstance) mapInstance.focusDevice(deviceId);
    }, 320);
  }

  function destroy() {
    currentRefreshFn = null;
    if (mapInstance) { mapInstance.destroy(); mapInstance = null; }
  }

  return { render, destroy, focusDeviceOnLoad, refreshDevices };
})();
