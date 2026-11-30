// Page: MQTT Connections (Broker Management, Test Connection, Live Inspector, Simulator & Unrecognized Messages)
window.IoTPages = window.IoTPages || {};

window.IoTPages.mqtt = (() => {
  let activeTab = 'live'; // 'live' | 'unrecognized'

  function openBrokerModal(existing = null) {
    const esc = IoTState.escapeHtml;
    const isEdit = Boolean(existing);
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="fixed inset-0 z-[2000] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" style="z-index: 2000;">
        <div class="bg-white dark:bg-slate-900 max-w-lg w-full rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-2xl overflow-hidden">
          <div class="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
            <h3 class="font-display font-bold text-base text-[#0F172A] dark:text-white">${isEdit ? 'Edit MQTT Broker' : 'Add MQTT Broker'}</h3>
            <button type="button" id="brk-modal-close" class="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <form id="brk-modal-form" class="p-6 space-y-4 text-xs">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2">
                <label class="block font-semibold mb-1">Broker Name <span class="text-[#DC2626]">*</span></label>
                <input id="brk-name" type="text" required value="${esc(existing?.name || '')}" placeholder="EMQX Production"
                  class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Host <span class="text-[#DC2626]">*</span></label>
                <input id="brk-host" type="text" required value="${esc(existing?.host || '')}" placeholder="broker.emqx.io"
                  class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Port <span class="text-[#DC2626]">*</span></label>
                <input id="brk-port" type="number" required value="${existing?.port || 8084}"
                  class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Protocol</label>
                <select id="brk-protocol" class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="WSS" ${existing?.protocol === 'WSS' ? 'selected' : ''}>WSS (WebSocket TLS)</option>
                  <option value="WS" ${existing?.protocol === 'WS' ? 'selected' : ''}>WS (WebSocket)</option>
                  <option value="MQTTS" ${existing?.protocol === 'MQTTS' ? 'selected' : ''}>MQTTS (TLS)</option>
                  <option value="MQTT" ${existing?.protocol === 'MQTT' ? 'selected' : ''}>MQTT (TCP)</option>
                </select>
              </div>
              <div>
                <label class="block font-semibold mb-1">Client ID</label>
                <input id="brk-client" type="text" value="${esc(existing?.client_id || 'geoiot-hub')}"
                  class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Username</label>
                <input id="brk-user" type="text" value="${esc(existing?.username || '')}"
                  class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Password ${isEdit ? '(leave blank to keep)' : ''}</label>
                <input id="brk-pass" type="password" placeholder="Encrypted at rest"
                  class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
            </div>
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input id="brk-active" type="checkbox" ${existing ? (existing.is_active ? 'checked' : '') : 'checked'} class="rounded text-[#2563EB]" />
              <span class="font-medium">Broker Enabled</span>
            </label>
            <div class="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex justify-end gap-2">
              <button type="button" id="brk-cancel" class="px-4 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700">Cancel</button>
              <button type="submit" class="px-4 py-2 text-sm font-semibold rounded-lg bg-[#2563EB] text-white">Save Broker</button>
            </div>
          </form>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons({ nodes: [root] });
    document.getElementById('brk-modal-close').addEventListener('click', IoTModals.closeModal);
    document.getElementById('brk-cancel').addEventListener('click', IoTModals.closeModal);
    document.getElementById('brk-modal-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById('brk-name').value.trim(),
        host: document.getElementById('brk-host').value.trim(),
        port: parseInt(document.getElementById('brk-port').value, 10) || 8084,
        protocol: document.getElementById('brk-protocol').value,
        client_id: document.getElementById('brk-client').value.trim(),
        username: document.getElementById('brk-user').value.trim(),
        password: document.getElementById('brk-pass').value,
        is_active: document.getElementById('brk-active').checked
      };
      try {
        if (isEdit) await IoTApi.updateBroker(existing.id, payload);
        else await IoTApi.createBroker(payload);
        IoTState.showToast('MQTT Broker saved securely', 'success');
        IoTModals.closeModal();
        await IoTState.refreshAll();
      } catch (err) {
        IoTState.showToast(err.message, 'error');
      }
    });
  }

  async function render(container) {
    const esc = IoTState.escapeHtml;
    const brokers = IoTState.state.brokers;
    const devices = IoTState.state.devices;
    const canEdit = IoTState.canEdit();

    try {
      const unrecRes = await IoTApi.getUnrecognized();
      IoTState.state.unrecognized = unrecRes.messages || [];
    } catch {}

    const unrec = IoTState.state.unrecognized;
    const liveMsgs = IoTState.state.liveMqttMessages;

    container.innerHTML = `
      <div class="p-4 lg:p-6 max-w-[1600px] mx-auto space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 class="font-display font-bold text-2xl text-[#0F172A] dark:text-white">MQTT Connections</h1>
            <p class="text-sm text-[#64748B] dark:text-slate-400">Centralized broker management, live WebSocket subscriptions &amp; payload ingestion</p>
          </div>
          ${canEdit ? `
            <button id="add-broker-btn" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition">
              <i data-lucide="plus" class="w-4 h-4"></i>
              <span>Add Broker</span>
            </button>
          ` : ''}
        </div>

        <!-- Broker Cards -->
        <div id="mqtt-broker-cards" class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${brokers.map(b => {
            const liveSt = IoTMqttClient.getLiveState(b.id);
            const isConn = liveSt === 'connected';
            const isTrying = liveSt === 'connecting';
            const subTopics = IoTMqttClient.getTopicsForBroker(b.id);
            const statusCls = isConn
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#16A34A] border-emerald-200 dark:border-emerald-800'
              : isTrying
              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-[#EAB308] border-amber-200 dark:border-amber-800'
              : 'bg-red-50 dark:bg-red-950/50 text-[#DC2626] border-red-200 dark:border-red-800';
            const dotCls = isConn ? 'bg-[#16A34A]' : isTrying ? 'bg-[#EAB308]' : 'bg-[#DC2626]';
            const label = isConn ? `WebSocket Live (${subTopics.length} topic)` : isTrying ? 'Connecting...' : 'Disconnected';
            return `
              <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <h3 class="font-display font-bold text-base text-[#0F172A] dark:text-white">${esc(b.name)}</h3>
                      <span class="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-[#64748B]">${esc(b.protocol)}</span>
                    </div>
                    <div class="font-mono text-xs text-[#2563EB] dark:text-blue-400 mt-1">${esc(b.host)}:${b.port}${esc(b.wsPath || '')}</div>
                  </div>
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusCls}">
                    <span class="w-1.5 h-1.5 rounded-full ${dotCls}"></span>
                    ${label}
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-2 text-xs bg-[#F8FAFC] dark:bg-slate-800/50 p-3 rounded-xl">
                  <div><span class="text-[#64748B]">Client ID:</span> <span class="font-mono font-medium">${esc(b.client_id || '—')}</span></div>
                  <div><span class="text-[#64748B]">Username:</span> <span class="font-mono font-medium">${esc(b.username || 'Anonymous')}</span></div>
                  <div><span class="text-[#64748B]">Credentials:</span> <span class="font-medium">${b.has_password ? 'Encrypted (Hidden)' : 'None'}</span></div>
                  <div><span class="text-[#64748B]">Active:</span> <span class="font-medium">${b.is_active ? 'Yes' : 'No'}</span></div>
                  <div class="col-span-2 pt-1.5 border-t border-[#E2E8F0] dark:border-slate-700/60">
                    <span class="text-[#64748B]">Subscribed Topics:</span>
                    <div class="font-mono text-[11px] text-[#2563EB] dark:text-blue-400 mt-0.5 break-all">
                      ${subTopics.length ? subTopics.map(t => esc(t)).join(', ') : '<span class="text-[#64748B]">No active Subscribe topics</span>'}
                    </div>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                  <button type="button" class="brk-test-btn px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800" data-id="${esc(b.id)}">
                    Test TCP
                  </button>
                  <button type="button" class="brk-ws-btn px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white" data-id="${esc(b.id)}">
                    ${isConn ? 'Reconnect Live' : 'Connect Live'}
                  </button>
                  ${isConn ? `<button type="button" class="brk-disc-btn px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-900 text-[#DC2626]" data-id="${esc(b.id)}">Disconnect</button>` : ''}
                  ${canEdit ? `
                    <button type="button" class="brk-edit-btn ml-auto p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800" data-id="${esc(b.id)}" title="Edit">
                      <i data-lucide="pencil" class="w-4 h-4"></i>
                    </button>
                    <button type="button" class="brk-del-btn p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 dark:hover:bg-slate-800" data-id="${esc(b.id)}" title="Delete">
                      <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Telemetry Simulator & Message Inspector -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- Simulator / Ingestion Pipeline Tester -->
          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white">MQTT Payload Simulator &amp; Tester</h2>
              <p class="text-xs text-[#64748B]">Publish a JSON payload through the backend identification &amp; telemetry pipeline</p>
            </div>
            <div class="space-y-3 text-xs">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold mb-1">Preset Target Device</label>
                  <select id="sim-device-select" class="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
                    ${devices.map(d => `<option value="${esc(d.device_id)}" data-topic="${esc(d.primary_topic || `devices/${d.device_id}/data`)}">${esc(d.device_id)} — ${esc(d.name)}</option>`).join('')}
                    <option value="UNKNOWN-999" data-topic="unregistered/sensor/test">UNKNOWN-999 (Test Unrecognized)</option>
                  </select>
                </div>
                <div>
                  <label class="block font-semibold mb-1">MQTT Topic</label>
                  <input id="sim-topic-input" type="text" value="${esc(devices[0]?.primary_topic || 'mertani/aws/data')}"
                    class="w-full px-3 py-2 font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label class="block font-semibold mb-1">JSON Payload</label>
                <textarea id="sim-payload-input" rows="5" class="w-full p-3 font-mono text-xs rounded-xl bg-slate-950 text-emerald-400 border border-slate-800">${esc(JSON.stringify({
                  device_id: devices[0]?.device_id || 'AWS-001',
                  temperature: 29.8,
                  humidity: 74,
                  rainfall: 1.2,
                  battery: 92,
                  timestamp: new Date().toISOString()
                }, null, 2))}</textarea>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button id="sim-send-btn" ${!canEdit ? 'disabled' : ''} class="px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-2 transition">
                  <i data-lucide="send" class="w-3.5 h-3.5"></i>
                  <span>Ingest ke Backend</span>
                </button>
                <button id="sim-pub-ws-btn" ${!canEdit ? 'disabled' : ''} class="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-2 transition">
                  <i data-lucide="radio" class="w-3.5 h-3.5"></i>
                  <span>Publish ke Broker (WSS)</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Live Messages & Unrecognized Messages -->
          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
            <div class="px-5 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <button id="tab-live-btn" class="px-3 py-1.5 rounded-lg text-xs font-semibold ${activeTab === 'live' ? 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB]' : 'text-[#64748B]'}">
                  Live Stream (${liveMsgs.length})
                </button>
                <button id="tab-unrec-btn" class="px-3 py-1.5 rounded-lg text-xs font-semibold ${activeTab === 'unrecognized' ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600' : 'text-[#64748B]'}">
                  Unrecognized (${unrec.length})
                </button>
              </div>
              ${activeTab === 'unrecognized' && unrec.length && canEdit ? `<button id="clear-unrec-btn" class="text-xs text-[#DC2626] hover:underline">Clear</button>` : ''}
            </div>

            <div id="mqtt-messages-list" class="flex-1 max-h-80 overflow-y-auto p-4 space-y-2.5 text-xs">
              ${activeTab === 'live' ? (
                liveMsgs.length ? liveMsgs.map(m => `
                  <div class="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
                    <div class="flex justify-between text-[11px] text-[#64748B] mb-1">
                      <span class="font-mono text-[#2563EB]">${esc(m.topic)}</span>
                      <span>${IoTState.formatTime(m.received_at)}</span>
                    </div>
                    <pre class="font-mono text-[11px] overflow-x-auto">${esc(typeof m.payload === 'string' ? m.payload : JSON.stringify(m.payload))}</pre>
                  </div>
                `).join('') : `<div class="text-center text-[#64748B] py-10">No live WebSocket messages received yet. Click "Connect Live" on a WSS broker or use the Simulator.</div>`
              ) : (
                unrec.length ? unrec.map(m => `
                  <div class="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
                    <div class="flex justify-between text-[11px] text-amber-700 dark:text-amber-400 mb-1">
                      <span class="font-mono font-semibold">${esc(m.topic || '(no topic)')}</span>
                      <span>${IoTState.formatTime(m.received_at)}</span>
                    </div>
                    <div class="text-[11px] text-[#DC2626] mb-1">${esc(m.reason)}</div>
                    <pre class="font-mono text-[11px] overflow-x-auto">${esc(JSON.stringify(m.payload))}</pre>
                  </div>
                `).join('') : `<div class="text-center text-[#64748B] py-10">No unrecognized MQTT messages logged.</div>`
              )}
            </div>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons({ nodes: [container] });

    const addBtn = document.getElementById('add-broker-btn');
    if (addBtn) addBtn.addEventListener('click', () => openBrokerModal());

    container.querySelectorAll('.brk-test-btn').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      btn.textContent = 'Testing...';
      try {
        const res = await IoTApi.testBroker(id);
        IoTState.showToast(res.message || 'Connection succeeded', 'success');
        await IoTState.refreshAll();
      } catch (err) {
        IoTState.showToast(err.message || 'Unable to connect to MQTT Broker', 'error');
        await IoTState.refreshAll();
      }
    }));

    container.querySelectorAll('.brk-ws-btn').forEach(btn => btn.addEventListener('click', () => {
      const b = brokers.find(x => x.id === btn.getAttribute('data-id'));
      if (b) IoTMqttClient.connectBroker(b);
    }));

    container.querySelectorAll('.brk-disc-btn').forEach(btn => btn.addEventListener('click', () => {
      IoTMqttClient.disconnectBroker(btn.getAttribute('data-id'));
    }));

    container.querySelectorAll('.brk-edit-btn').forEach(btn => btn.addEventListener('click', () => {
      const b = brokers.find(x => x.id === btn.getAttribute('data-id'));
      if (b) openBrokerModal(b);
    }));

    container.querySelectorAll('.brk-del-btn').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      try {
        await IoTApi.deleteBroker(id);
        IoTState.showToast('Broker deleted', 'success');
        await IoTState.refreshAll();
      } catch (err) { IoTState.showToast(err.message, 'error'); }
    }));

    // Simulator
    document.getElementById('sim-device-select').addEventListener('change', (e) => {
      const opt = e.target.selectedOptions[0];
      const devId = e.target.value;
      const topic = opt.getAttribute('data-topic');
      document.getElementById('sim-topic-input').value = topic;
      document.getElementById('sim-payload-input').value = JSON.stringify({
        device_id: devId,
        temperature: +(25 + Math.random() * 8).toFixed(1),
        humidity: Math.round(55 + Math.random() * 35),
        battery: Math.round(50 + Math.random() * 49),
        timestamp: new Date().toISOString()
      }, null, 2);
    });

    document.getElementById('sim-send-btn').addEventListener('click', async () => {
      const topic = document.getElementById('sim-topic-input').value.trim();
      const raw = document.getElementById('sim-payload-input').value;
      let parsed;
      try { parsed = JSON.parse(raw); } catch {
        IoTState.showToast('Invalid JSON payload', 'error');
        return;
      }
      try {
        await IoTApi.ingestMqtt(topic, parsed);
        IoTState.state.liveMqttMessages.unshift({ broker: 'Simulator', topic, payload: parsed, received_at: new Date().toISOString() });
        IoTState.showToast(`Telemetry processed for ${parsed.device_id || topic}`, 'success');
        await IoTState.refreshAll();
      } catch (err) {
        IoTState.showToast(err.message, 'warning');
        render(container);
      }
    });

    document.getElementById('sim-pub-ws-btn').addEventListener('click', () => {
      const topic = document.getElementById('sim-topic-input').value.trim();
      const raw = document.getElementById('sim-payload-input').value;
      let parsed;
      try { parsed = JSON.parse(raw); } catch {
        IoTState.showToast('Invalid JSON payload', 'error');
        return;
      }
      const liveBroker = brokers.find(b => IoTMqttClient.isLiveConnected(b.id));
      if (!liveBroker) {
        IoTState.showToast('Belum ada broker WebSocket yang Live Connected', 'warning');
        return;
      }
      try {
        IoTMqttClient.publishLive(liveBroker.id, topic, parsed);
        IoTState.showToast(`Published to ${liveBroker.name} (${topic})`, 'info');
      } catch (err) {
        IoTState.showToast(err.message, 'error');
      }
    });

    document.getElementById('tab-live-btn').addEventListener('click', () => { activeTab = 'live'; render(container); });
    document.getElementById('tab-unrec-btn').addEventListener('click', () => { activeTab = 'unrecognized'; render(container); });
    const clrBtn = document.getElementById('clear-unrec-btn');
    if (clrBtn) clrBtn.addEventListener('click', async () => {
      await IoTApi.clearUnrecognized();
      render(container);
    });

    lastContainer = container;
  }

  let lastContainer = null;
  function refreshLive() {
    if (!lastContainer || IoTState.state.currentRoute !== 'mqtt') return;
    const esc = IoTState.escapeHtml;
    const liveMsgs = IoTState.state.liveMqttMessages;
    const unrec = IoTState.state.unrecognized;

    const liveBtn = document.getElementById('tab-live-btn');
    const unrecBtn = document.getElementById('tab-unrec-btn');
    if (liveBtn) liveBtn.textContent = `Live Stream (${liveMsgs.length})`;
    if (unrecBtn) unrecBtn.textContent = `Unrecognized (${unrec.length})`;

    const listEl = document.getElementById('mqtt-messages-list');
    if (listEl) {
      listEl.innerHTML = activeTab === 'live' ? (
        liveMsgs.length ? liveMsgs.map(m => `
          <div class="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
            <div class="flex justify-between text-[11px] text-[#64748B] mb-1">
              <span class="font-mono text-[#2563EB]">${esc(m.topic)}</span>
              <span>${IoTState.formatTime(m.received_at)}</span>
            </div>
            <pre class="font-mono text-[11px] overflow-x-auto">${esc(typeof m.payload === 'string' ? m.payload : JSON.stringify(m.payload))}</pre>
          </div>
        `).join('') : `<div class="text-center text-[#64748B] py-10">No live WebSocket messages received yet. Click "Connect Live" on a WSS broker or use the Simulator.</div>`
      ) : (
        unrec.length ? unrec.map(m => `
          <div class="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
            <div class="flex justify-between text-[11px] text-amber-700 dark:text-amber-400 mb-1">
              <span class="font-mono font-semibold">${esc(m.topic || '(no topic)')}</span>
              <span>${IoTState.formatTime(m.received_at)}</span>
            </div>
            <div class="text-[11px] text-[#DC2626] mb-1">${esc(m.reason)}</div>
            <pre class="font-mono text-[11px] overflow-x-auto">${esc(JSON.stringify(m.payload))}</pre>
          </div>
        `).join('') : `<div class="text-center text-[#64748B] py-10">No unrecognized MQTT messages logged.</div>`
      );
    }
  }

  function destroy() {
    lastContainer = null;
  }

  return { render, destroy, refreshLive, refreshDevices: refreshLive };
})();
