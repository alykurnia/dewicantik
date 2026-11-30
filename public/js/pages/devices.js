// Page: Device Management (Table on Desktop, Card List on Mobile, Pagination, Search, Filter, Sort)
window.IoTPages = window.IoTPages || {};

window.IoTPages.devices = (() => {
  let state = {
    search: '',
    category: 'all',
    status: 'all',
    sortBy: 'name',
    sortDir: 'asc',
    page: 1,
    pageSize: 10
  };

  function getProcessedDevices() {
    const q = state.search.trim().toLowerCase();
    let list = IoTState.state.devices.filter(d => {
      if (state.category !== 'all' && d.category_id !== state.category) return false;
      if (state.status !== 'all' && d.status !== state.status) return false;
      if (q) {
        const hay = `${d.device_id} ${d.name} ${d.address || ''} ${d.category_name} ${d.primary_topic || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let va = a[state.sortBy] || '';
      let vb = b[state.sortBy] || '';
      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();
      if (va < vb) return state.sortDir === 'asc' ? -1 : 1;
      if (va > vb) return state.sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }

  let lastContainer = null;
  function refreshDevices() {
    if (lastContainer && IoTState.state.currentRoute === 'devices') {
      const activeId = document.activeElement && document.activeElement.id;
      if (activeId === 'dev-search-input') return;
      render(lastContainer);
    }
  }

  function render(container) {
    lastContainer = container;
    const esc = IoTState.escapeHtml;
    const categories = IoTState.state.categories;
    const canEdit = IoTState.canEdit();
    const all = getProcessedDevices();
    const totalPages = Math.max(1, Math.ceil(all.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const startIdx = (state.page - 1) * state.pageSize;
    const paged = all.slice(startIdx, startIdx + state.pageSize);

    container.innerHTML = `
      <div class="p-4 lg:p-6 max-w-[1600px] mx-auto space-y-5">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 class="font-display font-bold text-2xl text-[#0F172A] dark:text-white">Device Management</h1>
            <p class="text-sm text-[#64748B] dark:text-slate-400">Add, edit, locate, and monitor registered IoT devices</p>
          </div>
          ${canEdit ? `
            <button id="devices-add-btn" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition">
              <i data-lucide="plus" class="w-4 h-4"></i>
              <span>Add Device</span>
            </button>
          ` : ''}
        </div>

        <!-- Filters Toolbar -->
        <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center gap-3">
          <div class="relative flex-1 min-w-[200px]">
            <i data-lucide="search" class="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input id="dev-search-input" type="text" value="${esc(state.search)}" placeholder="Search Device ID, name, topic, address..."
              class="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
          </div>
          <select id="dev-cat-filter" class="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
            <option value="all">All Categories</option>
            ${categories.map(c => `<option value="${esc(c.id)}" ${state.category === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
          <select id="dev-status-filter" class="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
            <option value="all" ${state.status === 'all' ? 'selected' : ''}>All Status</option>
            <option value="Online" ${state.status === 'Online' ? 'selected' : ''}>Online</option>
            <option value="Warning" ${state.status === 'Warning' ? 'selected' : ''}>Warning</option>
            <option value="Offline" ${state.status === 'Offline' ? 'selected' : ''}>Offline</option>
            <option value="Unknown" ${state.status === 'Unknown' ? 'selected' : ''}>Unknown</option>
          </select>
          <select id="dev-sort-select" class="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
            <option value="name:asc" ${state.sortBy === 'name' && state.sortDir === 'asc' ? 'selected' : ''}>Sort: Name (A-Z)</option>
            <option value="device_id:asc" ${state.sortBy === 'device_id' ? 'selected' : ''}>Sort: Device ID</option>
            <option value="status:asc" ${state.sortBy === 'status' ? 'selected' : ''}>Sort: Status</option>
            <option value="last_seen:desc" ${state.sortBy === 'last_seen' ? 'selected' : ''}>Sort: Last Seen</option>
          </select>
        </div>

        <!-- Desktop Table -->
        <div class="hidden md:block bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <th class="py-3.5 px-4">Device ID</th>
                  <th class="py-3.5 px-4">Device Name</th>
                  <th class="py-3.5 px-4">Category</th>
                  <th class="py-3.5 px-4">Location</th>
                  <th class="py-3.5 px-4">MQTT Topic</th>
                  <th class="py-3.5 px-4">Status</th>
                  <th class="py-3.5 px-4">Last Seen</th>
                  <th class="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-sm">
                ${paged.length ? paged.map(d => {
                  const sm = IoTState.getStatusMeta(d.status);
                  const topic = d.primary_topic || '—';
                  const loc = d.address || `${d.latitude.toFixed(4)}, ${d.longitude.toFixed(4)}`;
                  return `
                    <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                      <td class="py-3.5 px-4 font-mono text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                        <a href="#devices/${esc(d.id)}" class="hover:underline">${esc(d.device_id)}</a>
                      </td>
                      <td class="py-3.5 px-4">
                        <div class="font-semibold text-[#0F172A] dark:text-white">${esc(d.name)}</div>
                        ${!d.is_active ? `<span class="text-[10px] font-semibold text-[#64748B] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">Disabled</span>` : ''}
                      </td>
                      <td class="py-3.5 px-4 text-xs text-[#64748B] dark:text-slate-300">${esc(d.category_name)}</td>
                      <td class="py-3.5 px-4 text-xs text-[#64748B] dark:text-slate-300 max-w-[180px] truncate" title="${esc(loc)}">${esc(loc)}</td>
                      <td class="py-3.5 px-4 font-mono text-xs text-[#64748B] dark:text-slate-300 max-w-[190px] truncate" title="${esc(topic)}">${esc(topic)}</td>
                      <td class="py-3.5 px-4">
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${sm.bgClass}">
                          <span class="w-1.5 h-1.5 rounded-full ${sm.dotClass}"></span>
                          ${sm.label}
                        </span>
                      </td>
                      <td class="py-3.5 px-4 font-mono text-xs text-[#64748B]">${IoTState.timeAgo(d.last_seen)}</td>
                      <td class="py-3.5 px-4 text-right">
                        <div class="inline-flex items-center gap-1">
                          <button type="button" class="dev-view-btn p-1.5 rounded-lg text-[#64748B] hover:text-[#2563EB] hover:bg-blue-50 dark:hover:bg-slate-800" data-id="${esc(d.id)}" title="View Details">
                            <i data-lucide="eye" class="w-4 h-4"></i>
                          </button>
                          <button type="button" class="dev-map-btn p-1.5 rounded-lg text-[#64748B] hover:text-[#16A34A] hover:bg-emerald-50 dark:hover:bg-slate-800" data-id="${esc(d.id)}" title="View on Map">
                            <i data-lucide="map-pin" class="w-4 h-4"></i>
                          </button>
                          ${canEdit ? `
                            <button type="button" class="dev-edit-btn p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800" data-id="${esc(d.id)}" title="Edit">
                              <i data-lucide="pencil" class="w-4 h-4"></i>
                            </button>
                            <button type="button" class="dev-del-btn p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 dark:hover:bg-slate-800" data-id="${esc(d.id)}" title="Delete Device">
                              <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                          ` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('') : `
                  <tr>
                    <td colspan="8" class="py-12 text-center text-sm text-[#64748B]">No devices found matching your criteria.</td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Mobile Card List (Section 13) -->
        <div class="md:hidden space-y-3">
          ${paged.length ? paged.map(d => {
            const sm = IoTState.getStatusMeta(d.status);
            return `
              <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="font-display font-bold text-sm text-[#0F172A] dark:text-white">${esc(d.name)}</div>
                    <div class="font-mono text-xs text-[#2563EB]">${esc(d.device_id)}</div>
                  </div>
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${sm.bgClass}">${sm.label}</span>
                </div>
                <div class="text-xs text-[#64748B] space-y-1">
                  <div><strong class="text-[#0F172A] dark:text-slate-300">Category:</strong> ${esc(d.category_name)}</div>
                  <div><strong class="text-[#0F172A] dark:text-slate-300">Location:</strong> ${esc(d.address || `${d.latitude.toFixed(4)}, ${d.longitude.toFixed(4)}`)}</div>
                  <div class="font-mono truncate"><strong class="font-sans text-[#0F172A] dark:text-slate-300">Topic:</strong> ${esc(d.primary_topic || '—')}</div>
                </div>
                <div class="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center gap-2">
                  <button type="button" class="dev-view-btn flex-1 py-1.5 text-xs font-semibold rounded-lg bg-[#2563EB] text-white" data-id="${esc(d.id)}">Details</button>
                  <button type="button" class="dev-map-btn px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700" data-id="${esc(d.id)}">Map</button>
                  ${canEdit ? `
                    <button type="button" class="dev-edit-btn px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700" data-id="${esc(d.id)}">Edit</button>
                    <button type="button" class="dev-del-btn px-2.5 py-1.5 text-xs font-semibold rounded-lg text-[#DC2626] border border-red-200 dark:border-red-900" data-id="${esc(d.id)}"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('') : `<div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-8 text-center text-sm text-[#64748B]">No devices found.</div>`}
        </div>

        <!-- Pagination -->
        <div class="flex items-center justify-between text-xs text-[#64748B]">
          <span>Showing ${all.length ? startIdx + 1 : 0}–${Math.min(startIdx + state.pageSize, all.length)} of ${all.length} devices</span>
          <div class="flex items-center gap-1.5">
            <button id="dev-prev-page" ${state.page <= 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40">Previous</button>
            <span class="px-2 font-mono">Page ${state.page} / ${totalPages}</span>
            <button id="dev-next-page" ${state.page >= totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons({ nodes: [container] });

    const addBtn = document.getElementById('devices-add-btn');
    if (addBtn) addBtn.addEventListener('click', () => IoTModals.openDeviceModal());

    document.getElementById('dev-search-input').addEventListener('input', IoTState.debounce((e) => {
      state.search = e.target.value;
      state.page = 1;
      render(container);
    }, 220));
    document.getElementById('dev-cat-filter').addEventListener('change', (e) => { state.category = e.target.value; state.page = 1; render(container); });
    document.getElementById('dev-status-filter').addEventListener('change', (e) => { state.status = e.target.value; state.page = 1; render(container); });
    document.getElementById('dev-sort-select').addEventListener('change', (e) => {
      const [col, dir] = e.target.value.split(':');
      state.sortBy = col; state.sortDir = dir; render(container);
    });
    document.getElementById('dev-prev-page').addEventListener('click', () => { if (state.page > 1) { state.page--; render(container); } });
    document.getElementById('dev-next-page').addEventListener('click', () => { if (state.page < totalPages) { state.page++; render(container); } });

    container.querySelectorAll('.dev-view-btn').forEach(btn => btn.addEventListener('click', () => {
      window.location.hash = `#devices/${btn.getAttribute('data-id')}`;
    }));
    container.querySelectorAll('.dev-map-btn').forEach(btn => btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      window.location.hash = `#map?focus=${encodeURIComponent(id)}`;
    }));
    container.querySelectorAll('.dev-edit-btn').forEach(btn => btn.addEventListener('click', () => {
      IoTModals.openDeviceModal(btn.getAttribute('data-id'));
    }));
    container.querySelectorAll('.dev-del-btn').forEach(btn => btn.addEventListener('click', () => {
      const dev = IoTState.state.devices.find(x => x.id === btn.getAttribute('data-id'));
      if (dev) IoTModals.openArchiveConfirm(dev);
    }));
  }

  function destroy() {
    lastContainer = null;
  }

  return { render, destroy, refreshDevices };
})();
