// Page: Device Details (General, Geographic Map Preview, MQTT Config, Telemetry Chart & History, Activity)
window.IoTPages = window.IoTPages || {};

window.IoTPages.deviceDetail = (() => {
  let mapInstance = null;
  let telChart = null;
  let currentDeviceId = null;

  async function render(container, deviceId) {
    currentDeviceId = deviceId;
    const esc = IoTState.escapeHtml;
    container.innerHTML = `<div class="p-8 text-center text-sm text-[#64748B]">Loading device details...</div>`;

    try {
      const [devRes, telRes] = await Promise.all([
        IoTApi.getDevice(deviceId),
        IoTApi.getTelemetry(deviceId, 40)
      ]);
      const d = devRes.device;
      const activity = devRes.activity || [];
      const telemetry = telRes.telemetry || [];
      const sm = IoTState.getStatusMeta(d.status);
      const canEdit = IoTState.canEdit();

      const lastPayload = d.last_payload || {};
      const metricEntries = Object.entries(lastPayload).filter(([k]) => !['device_id', 'timestamp'].includes(k));

      container.innerHTML = `
        <div class="p-4 lg:p-6 max-w-[1500px] mx-auto space-y-6">
          <!-- Breadcrumb & Header -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <a href="#devices" class="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#2563EB] mb-1.5">
                <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Back to Devices
              </a>
              <div class="flex flex-wrap items-center gap-3">
                <h1 class="font-display font-bold text-2xl text-[#0F172A] dark:text-white">${esc(d.name)}</h1>
                <span class="font-mono text-xs px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 font-semibold">${esc(d.device_id)}</span>
                <span id="detail-status-badge" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${sm.bgClass}">
                  <span class="w-2 h-2 rounded-full ${sm.dotClass}"></span>
                  ${sm.label}
                </span>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <a href="#map?focus=${esc(d.id)}" class="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5">
                <i data-lucide="map-pin" class="w-3.5 h-3.5 text-[#16A34A]"></i> Locate on Map
              </a>
              ${canEdit ? `
                <button id="detail-sim-btn" class="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5">
                  <i data-lucide="zap" class="w-3.5 h-3.5 text-[#EAB308]"></i> Send Test Telemetry
                </button>
                <button id="detail-edit-btn" class="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white inline-flex items-center gap-1.5">
                  <i data-lucide="pencil" class="w-3.5 h-3.5"></i> Edit Device
                </button>
                <button id="detail-archive-btn" class="px-3.5 py-2 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-900 text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-1.5">
                  <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Delete
                </button>
              ` : ''}
            </div>
          </div>

          <!-- Latest Telemetry Metric Cards -->
          <div id="detail-metrics-grid" class="${metricEntries.length ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3' : 'hidden'}">
            ${metricEntries.map(([k, v]) => `
              <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-3.5">
                <div class="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] truncate">${esc(k.replace(/_/g, ' '))}</div>
                <div class="font-display font-bold text-xl text-[#0F172A] dark:text-white mt-1 font-mono truncate">${esc(String(v))}</div>
              </div>
            `).join('')}
          </div>

          <!-- Top Info Grid -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- General Information + Activity Metadata -->
            <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 space-y-5">
              <div>
                <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white mb-3">General Information</h2>
                <dl class="space-y-2.5 text-xs">
                  <div class="flex justify-between gap-2"><dt class="text-[#64748B]">Device ID</dt><dd class="font-mono font-semibold">${esc(d.device_id)}</dd></div>
                  <div class="flex justify-between gap-2"><dt class="text-[#64748B]">Category</dt><dd class="font-medium">${esc(d.category_name)}</dd></div>
                  <div class="flex justify-between gap-2"><dt class="text-[#64748B]">Manufacturer</dt><dd class="font-medium">${esc(d.manufacturer || '—')}</dd></div>
                  <div class="flex justify-between gap-2"><dt class="text-[#64748B]">Installed</dt><dd class="font-mono">${esc(d.installation_date || '—')}</dd></div>
                  <div class="flex justify-between gap-2"><dt class="text-[#64748B]">State</dt><dd class="font-semibold">${d.is_active ? 'Enabled' : 'Disabled'}</dd></div>
                  <div class="pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                    <dt class="text-[#64748B] mb-1">Description</dt>
                    <dd class="text-[#0F172A] dark:text-slate-300 leading-relaxed">${esc(d.description || 'No description provided.')}</dd>
                  </div>
                </dl>
              </div>

              <div class="pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
                <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white mb-3">Device Status & Activity</h2>
                <dl class="space-y-2 text-xs">
                  <div class="flex justify-between gap-2"><dt class="text-[#64748B]">Last Seen</dt><dd id="detail-last-seen" class="font-mono">${IoTState.formatDateTime(d.last_seen)}</dd></div>
                  <div class="flex justify-between gap-2"><dt class="text-[#64748B]">Created At</dt><dd class="font-mono">${IoTState.formatDateTime(d.created_at)}</dd></div>
                  <div class="flex justify-between gap-2"><dt class="text-[#64748B]">Updated At</dt><dd class="font-mono">${IoTState.formatDateTime(d.updated_at)}</dd></div>
                  <div class="flex justify-between gap-2"><dt class="text-[#64748B]">Last Config Change</dt><dd class="font-mono">${IoTState.formatDateTime(d.last_config_change)}</dd></div>
                </dl>
              </div>
            </div>

            <!-- Geographic Information & Map Preview -->
            <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
              <div class="p-5 pb-3">
                <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white mb-3">Geographic Information</h2>
                <div class="grid grid-cols-2 gap-2 text-xs mb-2">
                  <div class="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800">
                    <div class="text-[#64748B] text-[11px]">Latitude</div>
                    <div class="font-mono font-semibold">${Number(d.latitude).toFixed(6)}</div>
                  </div>
                  <div class="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800">
                    <div class="text-[#64748B] text-[11px]">Longitude</div>
                    <div class="font-mono font-semibold">${Number(d.longitude).toFixed(6)}</div>
                  </div>
                </div>
                <div class="text-xs text-[#64748B]">${esc(d.address || 'No street address specified')}</div>
              </div>
              <div id="detail-map-preview" class="flex-1 min-h-[250px] z-10 border-t border-[#E2E8F0] dark:border-slate-800" style="width: 100%; min-height: 250px;"></div>
            </div>

            <!-- MQTT Configuration & Latest Raw Payload -->
            <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div>
                <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white mb-3">MQTT Configuration</h2>
                <div class="space-y-2">
                  ${d.topics && d.topics.length ? d.topics.map(t => `
                    <div class="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/60 text-xs">
                      <div class="flex items-center justify-between mb-1">
                        <span class="font-semibold text-[#0F172A] dark:text-white">${esc(t.broker_name)}</span>
                        <span class="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] text-[10px] font-semibold">${esc(t.topic_type)} • ${esc(t.payload_format)}</span>
                      </div>
                      <div class="font-mono text-[#2563EB] dark:text-blue-400 break-all">${esc(t.topic)}</div>
                    </div>
                  `).join('') : `<div class="text-xs text-[#64748B] p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800">No MQTT topics configured. Device still displays on map.</div>`}
                </div>
              </div>
              <div>
                <div class="text-xs font-semibold text-[#64748B] mb-1.5">Last Received Payload (JSON)</div>
                <pre id="detail-raw-payload" class="p-3 rounded-xl bg-slate-950 text-emerald-400 font-mono text-[11px] overflow-x-auto max-h-40">${esc(d.last_payload ? JSON.stringify(d.last_payload, null, 2) : '// Waiting for telemetry')}</pre>
              </div>
            </div>
          </div>

          <!-- Telemetry Chart & History -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5">
              <div class="flex items-center justify-between mb-4">
                <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white">Telemetry Trend</h2>
                <span id="detail-telemetry-count" class="text-xs text-[#64748B]">Last ${telemetry.length} messages</span>
              </div>
              <div class="h-60">
                <canvas id="detail-telemetry-chart"></canvas>
              </div>
            </div>

            <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 flex flex-col">
              <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white mb-3">Activity History</h2>
              <div class="space-y-2 max-h-60 overflow-y-auto flex-1">
                ${activity.length ? activity.map(a => `
                  <div class="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/50 text-xs">
                    <div class="text-[#0F172A] dark:text-slate-200">${esc(a.message)}</div>
                    <div class="text-[11px] text-[#64748B] font-mono mt-0.5">${IoTState.formatDateTime(a.timestamp)}</div>
                  </div>
                `).join('') : `<div class="text-xs text-[#64748B]">No recorded events for this device.</div>`}
              </div>
            </div>
          </div>

          <!-- Telemetry History Table -->
          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl overflow-hidden">
            <div class="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white">Telemetry Log</h2>
              <span class="text-xs text-[#64748B]">Preserved across edits &amp; archiving</span>
            </div>
            <div class="overflow-x-auto max-h-72">
              <table class="w-full text-left border-collapse text-xs">
                <thead class="bg-[#F8FAFC] dark:bg-slate-800/50 border-b border-[#E2E8F0] dark:border-slate-800 text-[#64748B] uppercase text-[11px]">
                  <tr>
                    <th class="py-2.5 px-4">Received At</th>
                    <th class="py-2.5 px-4">Device Timestamp</th>
                    <th class="py-2.5 px-4">Payload</th>
                  </tr>
                </thead>
                <tbody id="detail-telemetry-tbody" class="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  ${telemetry.length ? telemetry.map(t => `
                    <tr>
                      <td class="py-2.5 px-4 font-mono whitespace-nowrap">${IoTState.formatDateTime(t.received_at)}</td>
                      <td class="py-2.5 px-4 font-mono whitespace-nowrap text-[#64748B]">${IoTState.formatDateTime(t.device_timestamp)}</td>
                      <td class="py-2.5 px-4 font-mono text-[11px] text-[#0F172A] dark:text-slate-300">${esc(JSON.stringify(t.payload))}</td>
                    </tr>
                  `).join('') : `<tr><td colspan="3" class="py-8 text-center text-[#64748B]">No telemetry records yet.</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;

      if (window.lucide) lucide.createIcons({ nodes: [container] });

      // Map Preview
      const mapEl = document.getElementById('detail-map-preview');
      mapInstance = IoTMap.createDeviceMap(mapEl, { center: [d.latitude, d.longitude], zoom: 13, cluster: false, showLayerToggle: true });
      mapInstance.setDevices([d]);

      // Telemetry Chart (auto-detect numeric fields)
      const chartEl = document.getElementById('detail-telemetry-chart');
      if (chartEl && window.Chart && telemetry.length) {
        const chronological = [...telemetry].reverse();
        const numericKeys = new Set();
        chronological.forEach(item => {
          if (item.payload && typeof item.payload === 'object') {
            Object.entries(item.payload).forEach(([k, v]) => {
              if (typeof v === 'number' && !['device_id', 'timestamp'].includes(k)) numericKeys.add(k);
            });
          }
        });
        const keys = Array.from(numericKeys).slice(0, 4);
        const colors = ['#2563EB', '#16A34A', '#EAB308', '#DC2626'];
        const datasets = keys.map((k, idx) => ({
          label: k,
          data: chronological.map(item => (item.payload && typeof item.payload[k] === 'number') ? item.payload[k] : null),
          borderColor: colors[idx % colors.length],
          backgroundColor: colors[idx % colors.length] + '22',
          tension: 0.3,
          fill: false
        }));

        if (telChart) telChart.destroy();
        telChart = new Chart(chartEl, {
          type: 'line',
          data: {
            labels: chronological.map(item => IoTState.formatTime(item.received_at)),
            datasets
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: { legend: { position: 'bottom' } }
          }
        });
      }

      // Actions
      const editBtn = document.getElementById('detail-edit-btn');
      if (editBtn) editBtn.addEventListener('click', () => IoTModals.openDeviceModal(d.id));

      const archBtn = document.getElementById('detail-archive-btn');
      if (archBtn) archBtn.addEventListener('click', () => IoTModals.openArchiveConfirm(d));

      const simBtn = document.getElementById('detail-sim-btn');
      if (simBtn) simBtn.addEventListener('click', async () => {
        const sample = {
          device_id: d.device_id,
          temperature: +(26 + Math.random() * 7).toFixed(1),
          humidity: Math.round(62 + Math.random() * 25),
          battery: Math.round(70 + Math.random() * 29),
          timestamp: new Date().toISOString()
        };
        const topic = d.primary_topic || `devices/${d.device_id}/data`;
        try {
          await IoTApi.ingestMqtt(topic, sample);
          IoTState.showToast(`Simulated telemetry sent for ${d.device_id}`, 'success');
          await IoTState.refreshAll();
          await refreshDevices();
        } catch (err) {
          IoTState.showToast(err.message, 'error');
        }
      });

    } catch (err) {
      container.innerHTML = `<div class="p-8 text-center text-sm text-[#DC2626]">${esc(err.message || 'Device not found')}</div>`;
    }
  }

  async function refreshDevices() {
    if (!currentDeviceId || IoTState.state.currentRoute !== 'devices') return;
    const esc = IoTState.escapeHtml;
    try {
      const [devRes, telRes] = await Promise.all([
        IoTApi.getDevice(currentDeviceId),
        IoTApi.getTelemetry(currentDeviceId, 40)
      ]);
      const d = devRes.device;
      const telemetry = telRes.telemetry || [];
      const sm = IoTState.getStatusMeta(d.status);

      const badge = document.getElementById('detail-status-badge');
      if (badge) {
        badge.className = `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${sm.bgClass}`;
        badge.innerHTML = `<span class="w-2 h-2 rounded-full ${sm.dotClass}"></span>${sm.label}`;
      }
      const ls = document.getElementById('detail-last-seen');
      if (ls) ls.textContent = IoTState.formatDateTime(d.last_seen);
      const rawPre = document.getElementById('detail-raw-payload');
      if (rawPre) rawPre.textContent = d.last_payload ? JSON.stringify(d.last_payload, null, 2) : '// Waiting for telemetry';
      const cntEl = document.getElementById('detail-telemetry-count');
      if (cntEl) cntEl.textContent = `Last ${telemetry.length} messages`;

      const metricsGrid = document.getElementById('detail-metrics-grid');
      if (metricsGrid) {
        const entries = Object.entries(d.last_payload || {}).filter(([k]) => !['device_id', 'timestamp'].includes(k));
        if (entries.length) {
          metricsGrid.className = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3';
          metricsGrid.innerHTML = entries.map(([k, v]) => `
            <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-3.5">
              <div class="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] truncate">${esc(k.replace(/_/g, ' '))}</div>
              <div class="font-display font-bold text-xl text-[#0F172A] dark:text-white mt-1 font-mono truncate">${esc(String(v))}</div>
            </div>
          `).join('');
        }
      }

      const tbody = document.getElementById('detail-telemetry-tbody');
      if (tbody) {
        tbody.innerHTML = telemetry.length ? telemetry.map(t => `
          <tr>
            <td class="py-2.5 px-4 font-mono whitespace-nowrap">${IoTState.formatDateTime(t.received_at)}</td>
            <td class="py-2.5 px-4 font-mono whitespace-nowrap text-[#64748B]">${IoTState.formatDateTime(t.device_timestamp)}</td>
            <td class="py-2.5 px-4 font-mono text-[11px] text-[#0F172A] dark:text-slate-300">${esc(JSON.stringify(t.payload))}</td>
          </tr>
        `).join('') : `<tr><td colspan="3" class="py-8 text-center text-[#64748B]">No telemetry records yet.</td></tr>`;
      }

      if (mapInstance) mapInstance.setDevices([d]);

      if (telChart && telemetry.length) {
        const chronological = [...telemetry].reverse();
        const numericKeys = new Set();
        chronological.forEach(item => {
          if (item.payload && typeof item.payload === 'object') {
            Object.entries(item.payload).forEach(([k, v]) => {
              if (typeof v === 'number' && !['device_id', 'timestamp'].includes(k)) numericKeys.add(k);
            });
          }
        });
        const keys = Array.from(numericKeys).slice(0, 4);
        const colors = ['#2563EB', '#16A34A', '#EAB308', '#DC2626'];
        telChart.data.labels = chronological.map(item => IoTState.formatTime(item.received_at));
        telChart.data.datasets = keys.map((k, idx) => ({
          label: k,
          data: chronological.map(item => (item.payload && typeof item.payload[k] === 'number') ? item.payload[k] : null),
          borderColor: colors[idx % colors.length],
          backgroundColor: colors[idx % colors.length] + '22',
          tension: 0.3,
          fill: false
        }));
        telChart.update('none');
      }
    } catch {}
  }

  function destroy() {
    currentDeviceId = null;
    if (mapInstance) { mapInstance.destroy(); mapInstance = null; }
    if (telChart) { telChart.destroy(); telChart = null; }
  }

  return { render, destroy, refreshDevices };
})();
