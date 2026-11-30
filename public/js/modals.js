// Modals: Add/Edit Device (with Coordinate Picker & Multi-Topic), Archive Confirmation
window.IoTModals = (() => {
  const esc = IoTState.escapeHtml;

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function openDeviceModal(deviceId = null, presetCoords = null) {
    if (!IoTState.canEdit()) {
      IoTState.showToast('Permission denied for your role', 'error');
      return;
    }

    const existing = deviceId ? IoTState.state.devices.find(d => d.id === deviceId) : null;
    const isEdit = Boolean(existing);
    const categories = IoTState.state.categories;
    const brokers = IoTState.state.brokers;

    const initLat = existing ? existing.latitude : (presetCoords ? presetCoords.lat : -7.79558);
    const initLng = existing ? existing.longitude : (presetCoords ? presetCoords.lng : 110.36949);
    const initTopics = (existing && existing.topics && existing.topics.length)
      ? existing.topics
      : [{ broker_id: brokers[0]?.id || '', topic: '', topic_type: 'Subscribe', payload_format: 'JSON' }];

    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="fixed inset-0 z-[2000] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 overflow-y-auto" style="z-index: 2000;">
        <div class="bg-white dark:bg-slate-900 w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-3xl sm:rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
          <!-- Header -->
          <div class="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between shrink-0">
            <div>
              <h3 class="font-display font-bold text-lg text-[#0F172A] dark:text-white">${isEdit ? 'Edit IoT Device' : 'Add New IoT Device'}</h3>
              <p class="text-xs text-[#64748B] dark:text-slate-400">Configure device identity, coordinates on map, and MQTT topics</p>
            </div>
            <button type="button" id="modal-close-x" class="p-2 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800 transition">
              <i data-lucide="x" class="w-5 h-5"></i>
            </button>
          </div>

          <!-- Form Body -->
          <form id="device-modal-form" class="flex-1 overflow-y-auto p-6 space-y-6">
            <!-- Section A: General Information -->
            <div>
              <h4 class="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-3 flex items-center gap-2">
                <i data-lucide="cpu" class="w-3.5 h-3.5"></i>
                A. General Information
              </h4>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold mb-1">Device ID <span class="text-[#DC2626]">*</span></label>
                  <input id="dev-form-device-id" type="text" required value="${esc(existing?.device_id || '')}" placeholder="e.g. AWS-MAPPI-001"
                    class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                  ${isEdit ? `<p class="text-[11px] text-amber-600 dark:text-amber-400 mt-1">Changing Device ID affects MQTT matching; historical UUID links stay intact.</p>` : ''}
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Device Name <span class="text-[#DC2626]">*</span></label>
                  <input id="dev-form-name" type="text" required value="${esc(existing?.name || '')}" placeholder="e.g. AWS Mini Station"
                    class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Category <span class="text-[#DC2626]">*</span></label>
                  <select id="dev-form-category" required
                    class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]">
                    ${categories.map(c => `<option value="${esc(c.id)}" ${existing?.category_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Manufacturer</label>
                  <input id="dev-form-manufacturer" type="text" value="${esc(existing?.manufacturer || '')}" placeholder="e.g. Mertani Tech"
                    class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Installation Date</label>
                  <input id="dev-form-install-date" type="date" value="${esc(existing?.installation_date || new Date().toISOString().slice(0, 10))}"
                    class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
                <div class="flex items-center pt-5">
                  <label class="inline-flex items-center gap-2.5 cursor-pointer">
                    <input id="dev-form-active" type="checkbox" ${existing ? (existing.is_active ? 'checked' : '') : 'checked'}
                      class="w-4 h-4 rounded text-[#2563EB] focus:ring-[#2563EB]" />
                    <span class="text-sm font-medium">Device Active (visible on map by default)</span>
                  </label>
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold mb-1">Description</label>
                  <textarea id="dev-form-desc" rows="2" placeholder="Optional sensor notes and deployment details..."
                    class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]">${esc(existing?.description || '')}</textarea>
                </div>
              </div>
            </div>

            <!-- Section B: Geographic Location & Coordinate Picker -->
            <div class="pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
              <div class="flex items-center justify-between mb-3">
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#2563EB] flex items-center gap-2">
                  <i data-lucide="map-pin" class="w-3.5 h-3.5"></i>
                  B. Geographic Location (Manual or Select on Map)
                </h4>
                <span class="text-[11px] text-[#64748B]">Click anywhere on the map to pick coordinates</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                <div>
                  <label class="block text-xs font-semibold mb-1">Latitude (-90 to 90) <span class="text-[#DC2626]">*</span></label>
                  <input id="dev-form-lat" type="number" step="any" required value="${initLat}"
                    class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Longitude (-180 to 180) <span class="text-[#DC2626]">*</span></label>
                  <input id="dev-form-lng" type="number" step="any" required value="${initLng}"
                    class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Address / Site Name</label>
                  <input id="dev-form-address" type="text" value="${esc(existing?.address || '')}" placeholder="e.g. Yogyakarta, DIY"
                    class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
              </div>
              <div id="picker-map-container" class="w-full h-56 rounded-xl border border-[#E2E8F0] dark:border-slate-700 overflow-hidden z-10" style="width: 100%; height: 240px;"></div>
            </div>

            <!-- Section C: MQTT Configuration -->
            <div class="pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
              <div class="flex items-center justify-between mb-3">
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#2563EB] flex items-center gap-2">
                  <i data-lucide="radio" class="w-3.5 h-3.5"></i>
                  C. MQTT Configuration (Optional, Multi-Topic Supported)
                </h4>
                <button type="button" id="add-topic-row-btn" class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i> Add Topic
                </button>
              </div>
              <div id="topics-list" class="space-y-2.5"></div>
            </div>

            <div id="device-form-error" class="hidden text-xs text-[#DC2626] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3.5 py-2.5"></div>
          </form>

          <!-- Footer -->
          <div class="px-6 py-4 bg-[#F8FAFC] dark:bg-slate-800/60 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-end gap-3 shrink-0">
            <button type="button" id="modal-cancel-btn" class="px-4 py-2 text-sm font-medium rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition">
              Cancel
            </button>
            <button type="submit" form="device-modal-form" id="device-save-btn" class="px-5 py-2 text-sm font-semibold rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white shadow-sm transition flex items-center gap-2">
              <i data-lucide="save" class="w-4 h-4"></i>
              <span>${isEdit ? 'Save Changes' : 'Register Device'}</span>
            </button>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons({ nodes: [root] });

    // Initialize Coordinate Picker Map
    const pickerEl = document.getElementById('picker-map-container');
    const pickerMap = L.map(pickerEl, { center: [initLat, initLng], zoom: existing ? 13 : 6 });
    IoTMap.attachLayerToggle(pickerMap, IoTState.state.settings.mapDefaultLayer || 'osm');
    let pickerMarker = L.marker([initLat, initLng], { draggable: true }).addTo(pickerMap);

    const latInput = document.getElementById('dev-form-lat');
    const lngInput = document.getElementById('dev-form-lng');

    function syncMarkerFromInputs() {
      const la = parseFloat(latInput.value);
      const ln = parseFloat(lngInput.value);
      if (!isNaN(la) && !isNaN(ln) && la >= -90 && la <= 90 && ln >= -180 && ln <= 180) {
        pickerMarker.setLatLng([la, ln]);
        pickerMap.panTo([la, ln]);
      }
    }

    pickerMap.on('click', (e) => {
      const { lat, lng } = e.latlng;
      latInput.value = lat.toFixed(6);
      lngInput.value = lng.toFixed(6);
      pickerMarker.setLatLng([lat, lng]);
    });
    pickerMarker.on('dragend', () => {
      const { lat, lng } = pickerMarker.getLatLng();
      latInput.value = lat.toFixed(6);
      lngInput.value = lng.toFixed(6);
    });
    latInput.addEventListener('change', syncMarkerFromInputs);
    lngInput.addEventListener('change', syncMarkerFromInputs);

    setTimeout(() => pickerMap.invalidateSize(), 150);
    setTimeout(() => pickerMap.invalidateSize(), 350);
    let pickerRO = null;
    if (typeof ResizeObserver !== 'undefined' && pickerEl) {
      pickerRO = new ResizeObserver(() => { try { pickerMap.invalidateSize({ animate: false }); } catch {} });
      pickerRO.observe(pickerEl);
    }

    // Topics dynamic list
    const topicsListEl = document.getElementById('topics-list');
    function addTopicRow(t = {}) {
      const row = document.createElement('div');
      row.className = 'topic-row grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/50';
      row.innerHTML = `
        <div class="sm:col-span-3">
          <select class="topic-broker w-full px-2.5 py-1.5 text-xs rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="">-- Broker --</option>
            ${brokers.map(b => `<option value="${esc(b.id)}" ${t.broker_id === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
          </select>
        </div>
        <div class="sm:col-span-4">
          <input type="text" class="topic-path w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
            value="${esc(t.topic || '')}" placeholder="mertani/aws/data" />
        </div>
        <div class="sm:col-span-2">
          <select class="topic-type w-full px-2 py-1.5 text-xs rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="Subscribe" ${t.topic_type !== 'Publish' ? 'selected' : ''}>Subscribe</option>
            <option value="Publish" ${t.topic_type === 'Publish' ? 'selected' : ''}>Publish</option>
          </select>
        </div>
        <div class="sm:col-span-2">
          <select class="topic-format w-full px-2 py-1.5 text-xs rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="JSON" ${t.payload_format !== 'Text' && t.payload_format !== 'Other' ? 'selected' : ''}>JSON</option>
            <option value="Text" ${t.payload_format === 'Text' ? 'selected' : ''}>Text</option>
            <option value="Other" ${t.payload_format === 'Other' ? 'selected' : ''}>Other</option>
          </select>
        </div>
        <div class="sm:col-span-1 flex justify-end">
          <button type="button" class="remove-topic-btn p-1.5 text-[#64748B] hover:text-[#DC2626] rounded" title="Remove">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      `;
      row.querySelector('.remove-topic-btn').addEventListener('click', () => row.remove());
      topicsListEl.appendChild(row);
      if (window.lucide) lucide.createIcons({ nodes: [row] });
    }

    initTopics.forEach(t => addTopicRow(t));
    document.getElementById('add-topic-row-btn').addEventListener('click', () => addTopicRow({ broker_id: brokers[0]?.id || '' }));

    const cleanupAndClose = () => {
      if (pickerRO) { try { pickerRO.disconnect(); } catch {} }
      try { pickerMap.remove(); } catch {}
      closeModal();
    };
    document.getElementById('modal-close-x').addEventListener('click', cleanupAndClose);
    document.getElementById('modal-cancel-btn').addEventListener('click', cleanupAndClose);

    // Submit
    document.getElementById('device-modal-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('device-form-error');
      errBox.classList.add('hidden');

      const lat = parseFloat(latInput.value);
      const lng = parseFloat(lngInput.value);
      if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        errBox.textContent = 'Please enter valid coordinates';
        errBox.classList.remove('hidden');
        return;
      }

      const topics = [];
      document.querySelectorAll('.topic-row').forEach(row => {
        const topic = row.querySelector('.topic-path').value.trim();
        if (topic) {
          topics.push({
            broker_id: row.querySelector('.topic-broker').value,
            topic,
            topic_type: row.querySelector('.topic-type').value,
            payload_format: row.querySelector('.topic-format').value
          });
        }
      });

      const payload = {
        device_id: document.getElementById('dev-form-device-id').value.trim(),
        name: document.getElementById('dev-form-name').value.trim(),
        category_id: document.getElementById('dev-form-category').value,
        manufacturer: document.getElementById('dev-form-manufacturer').value.trim(),
        installation_date: document.getElementById('dev-form-install-date').value,
        is_active: document.getElementById('dev-form-active').checked,
        description: document.getElementById('dev-form-desc').value.trim(),
        latitude: lat,
        longitude: lng,
        address: document.getElementById('dev-form-address').value.trim(),
        topics
      };

      const saveBtn = document.getElementById('device-save-btn');
      saveBtn.disabled = true;

      try {
        if (isEdit) {
          await IoTApi.updateDevice(existing.id, payload);
          IoTState.showToast(`Device ${payload.device_id} updated`, 'success');
        } else {
          await IoTApi.createDevice(payload);
          IoTState.showToast(`Device ${payload.device_id} registered & added to map`, 'success');
        }
        await IoTState.refreshAll();
        IoTMqttClient.syncSubscriptions();
        cleanupAndClose();
      } catch (err) {
        errBox.textContent = err.message || 'Unable to save device';
        errBox.classList.remove('hidden');
        IoTState.showToast(err.message || 'Unable to save device', 'error');
      } finally {
        saveBtn.disabled = false;
      }
    });
  }

  function openArchiveConfirm(device) {
    if (!IoTState.canEdit()) {
      IoTState.showToast('Permission denied for your role', 'error');
      return;
    }
    const alreadyArchived = Boolean(device.is_archived);
    let selectedMode = alreadyArchived ? 'permanent' : 'permanent';

    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="fixed inset-0 z-[2000] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" style="z-index: 2000;">
        <div class="bg-white dark:bg-slate-900 max-w-md w-full rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-2xl p-6">
          <div class="flex items-start gap-3 mb-4">
            <div class="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <i data-lucide="alert-triangle" class="w-5 h-5"></i>
            </div>
            <div>
              <h3 class="font-display font-bold text-base text-[#0F172A] dark:text-white">Apakah Anda yakin ingin menghapus device ini?</h3>
              <p class="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                Periksa kembali identitas perangkat sebelum melanjutkan.
              </p>
            </div>
          </div>

          <div id="delete-warning-banner" class="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-[#DC2626] dark:text-red-300 flex items-start gap-2 mb-4">
            <i data-lucide="shield-alert" class="w-4 h-4 shrink-0 mt-0.5"></i>
            <span id="delete-warning-text"><strong>Peringatan:</strong> Menghapus permanen tidak dapat dibatalkan. Data perangkat, konfigurasi MQTT, dan seluruh histori telemetri akan hilang selamanya.</span>
          </div>

          <div class="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 mb-4 text-xs space-y-1">
            <div class="flex justify-between">
              <span class="text-[#64748B]">Device Name</span>
              <span class="font-semibold text-[#0F172A] dark:text-white">${esc(device.name)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#64748B]">Device ID</span>
              <span class="font-mono font-semibold text-[#2563EB]">${esc(device.device_id)}</span>
            </div>
          </div>

          <div class="space-y-2 mb-4 text-xs">
            <label class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition border-red-300 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20">
              <input type="radio" name="delete-mode" value="permanent" checked class="mt-0.5 text-[#DC2626]" />
              <div>
                <div class="font-semibold text-[#DC2626]">Hapus Permanen (Delete Forever)</div>
                <div class="text-[11px] text-[#64748B] dark:text-slate-400">Hapus total perangkat, topik MQTT, status, dan seluruh histori telemetrinya dari database.</div>
              </div>
            </label>
            ${!alreadyArchived ? `
              <label class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                <input type="radio" name="delete-mode" value="archive" class="mt-0.5 text-[#2563EB]" />
                <div>
                  <div class="font-semibold text-[#0F172A] dark:text-white">Arsipkan Saja (Archive)</div>
                  <div class="text-[11px] text-[#64748B] dark:text-slate-400">Hapus dari daftar aktif &amp; peta, namun data histori telemetri tetap disimpan.</div>
                </div>
              </label>
            ` : ''}
          </div>

          <label id="delete-sure-wrap" class="flex items-center gap-2.5 p-2.5 mb-5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 text-xs cursor-pointer select-none">
            <input id="delete-sure-checkbox" type="checkbox" class="w-4 h-4 rounded text-[#DC2626] focus:ring-[#DC2626]" />
            <span class="font-medium text-[#0F172A] dark:text-slate-200">Ya, saya yakin ingin menghapus perangkat ini secara permanen</span>
          </label>

          <div class="flex items-center justify-end gap-2.5">
            <button id="archive-cancel-btn" class="px-4 py-2 text-sm font-medium rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">Tidak, Batal</button>
            <button id="archive-confirm-btn" disabled class="px-4 py-2 text-sm font-semibold rounded-lg bg-[#DC2626] hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition">Ya, Hapus Permanen</button>
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons({ nodes: [root] });

    const confirmBtn = document.getElementById('archive-confirm-btn');
    const sureWrap = document.getElementById('delete-sure-wrap');
    const sureChk = document.getElementById('delete-sure-checkbox');
    const warnBanner = document.getElementById('delete-warning-banner');
    const warnText = document.getElementById('delete-warning-text');

    function syncConfirmUi() {
      const isPerm = selectedMode === 'permanent';
      if (isPerm) {
        warnBanner.className = 'p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-[#DC2626] dark:text-red-300 flex items-start gap-2 mb-4';
        warnText.innerHTML = '<strong>Peringatan:</strong> Menghapus permanen tidak dapat dibatalkan. Data perangkat, konfigurasi MQTT, dan seluruh histori telemetri akan hilang selamanya.';
        sureWrap.classList.remove('hidden');
        confirmBtn.textContent = 'Ya, Hapus Permanen';
        confirmBtn.disabled = !sureChk.checked;
      } else {
        warnBanner.className = 'p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2 mb-4';
        warnText.innerHTML = '<strong>Perhatian:</strong> Perangkat akan dihapus dari daftar aktif dan peta, namun histori telemetri tetap aman tersimpan.';
        sureWrap.classList.add('hidden');
        confirmBtn.textContent = 'Ya, Arsipkan';
        confirmBtn.disabled = false;
      }
    }

    sureChk.addEventListener('change', syncConfirmUi);
    root.querySelectorAll('input[name="delete-mode"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        selectedMode = e.target.value;
        syncConfirmUi();
      });
    });

    document.getElementById('archive-cancel-btn').addEventListener('click', closeModal);
    confirmBtn.addEventListener('click', async () => {
      const isPermanent = selectedMode === 'permanent';
      confirmBtn.disabled = true;
      try {
        await IoTApi.deleteDevice(device.id, isPermanent);
        IoTState.showToast(
          isPermanent
            ? `Device ${device.device_id} berhasil dihapus permanen`
            : `Device ${device.device_id} diarsipkan (histori tersimpan)`,
          'success'
        );
        closeModal();
        await IoTState.refreshAll();
        IoTMqttClient.syncSubscriptions();
        if (window.location.hash.includes(device.id)) {
          window.location.hash = '#devices';
        }
      } catch (err) {
        IoTState.showToast(err.message || 'Gagal menghapus device', 'error');
        confirmBtn.disabled = false;
      }
    });
  }

  return {
    openDeviceModal,
    openArchiveConfirm,
    closeModal
  };
})();
