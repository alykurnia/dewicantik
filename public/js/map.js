// Leaflet Map Engine, Custom Status Markers, Clustering & Coordinate Picker
window.IoTMap = (() => {
  function getTileLayer(layerKey) {
    const isDark = document.documentElement.classList.contains('dark');
    if (layerKey === 'satellite') {
      const imagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19
      });
      const labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        maxNativeZoom: 16,
        opacity: 0.85
      });
      return L.layerGroup([imagery, labels]);
    }
    if (layerKey === 'carto') {
      const style = isDark ? 'dark_all' : 'light_all';
      return L.tileLayer(`https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png`, {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        maxZoom: 19
      });
    }
    // Default OpenStreetMap
    return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    });
  }

  function attachLayerToggle(map, initialKey, onChange) {
    let activeKey = initialKey || 'osm';
    let currentLayer = getTileLayer(activeKey).addTo(map);

    const applyDark = () => {
      const pane = map.getPane('tilePane');
      if (!pane) return;
      if (activeKey === 'osm') pane.classList.add('osm-dark-filter');
      else pane.classList.remove('osm-dark-filter');
    };
    applyDark();

    const setLayer = (key) => {
      activeKey = key;
      if (currentLayer) map.removeLayer(currentLayer);
      currentLayer = getTileLayer(key).addTo(map);
      applyDark();
      if (onChange) onChange(key);
    };

    const ctrl = L.control({ position: 'bottomleft' });
    ctrl.onAdd = () => {
      const div = L.DomUtil.create('div', 'leaflet-bar bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-md p-1 flex items-center gap-1');
      div.style.borderWidth = '1px';
      L.DomEvent.disableClickPropagation(div);
      L.DomEvent.disableScrollPropagation(div);

      const renderButtons = () => {
        div.innerHTML = [
          { key: 'osm', label: 'Peta' },
          { key: 'satellite', label: 'Satelit' }
        ].map(opt => {
          const isAct = activeKey === opt.key;
          return `<button type="button" data-layer="${opt.key}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${isAct ? 'bg-[#2563EB] text-white shadow-xs' : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}">${opt.label}</button>`;
        }).join('');
        div.querySelectorAll('button').forEach(btn => {
          btn.addEventListener('click', () => {
            setLayer(btn.getAttribute('data-layer'));
            renderButtons();
          });
        });
      };
      renderButtons();
      return div;
    };
    ctrl.addTo(map);

    return { setLayer, applyDark, getLayer: () => activeKey };
  }

  function createStatusIcon(status) {
    const meta = IoTState.getStatusMeta(status);
    const pulseHtml = status === 'Online' ? '<div class="iot-marker-pulse"></div>' : '';
    return L.divIcon({
      className: 'iot-marker-wrapper',
      html: `<div class="relative">${pulseHtml}<div class="iot-marker-pin ${meta.markerClass}"><div class="iot-marker-inner"></div></div></div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 30],
      popupAnchor: [0, -28]
    });
  }

  function formatLatestPayloadSummary(payload) {
    if (!payload || typeof payload !== 'object') return 'No telemetry received yet';
    const skip = new Set(['device_id', 'timestamp', 'alert']);
    const entries = Object.entries(payload).filter(([k]) => !skip.has(k)).slice(0, 3);
    if (!entries.length) return 'Payload received';
    return entries.map(([k, v]) => `${k}: ${v}`).join(' • ');
  }

  function buildPopupHtml(device) {
    const esc = IoTState.escapeHtml;
    const meta = IoTState.getStatusMeta(device.status);
    const topicText = device.primary_topic || (device.topics && device.topics[0] ? device.topics[0].topic : 'Not configured');
    const locText = device.address || `${Number(device.latitude).toFixed(4)}, ${Number(device.longitude).toFixed(4)}`;
    const lastData = formatLatestPayloadSummary(device.last_payload);
    const canEdit = IoTState.canEdit();

    return `
      <div class="font-sans">
        <div class="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h4 class="font-display font-bold text-sm text-[#0F172A] dark:text-white truncate">${esc(device.name)}</h4>
            <div class="font-mono text-xs text-[#64748B] dark:text-slate-400 mt-0.5">${esc(device.device_id)}</div>
          </div>
          <button type="button" onclick="window.IoTMap.closeAllPopups()" class="p-1 rounded-md text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0" title="Close">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <div class="px-4 py-3 space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[#64748B] dark:text-slate-400">Status</span>
            <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${meta.bgClass}">
              <span class="w-1.5 h-1.5 rounded-full ${meta.dotClass}"></span>
              ${meta.label}
            </span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-[#64748B] dark:text-slate-400">Category</span>
            <span class="font-medium text-[#0F172A] dark:text-slate-200 truncate">${esc(device.category_name)}</span>
          </div>
          <div class="flex items-start justify-between gap-2">
            <span class="text-[#64748B] dark:text-slate-400 shrink-0">Location</span>
            <span class="font-medium text-[#0F172A] dark:text-slate-200 text-right truncate max-w-[165px]" title="${esc(locText)}">${esc(locText)}</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-[#64748B] dark:text-slate-400">Last Seen</span>
            <span class="font-mono text-[#0F172A] dark:text-slate-200">${esc(device.last_seen ? IoTState.formatTime(device.last_seen) : 'Never')}</span>
          </div>
          <div class="pt-1.5 border-t border-[#E2E8F0] dark:border-slate-800">
            <div class="text-[11px] text-[#64748B] dark:text-slate-400 mb-0.5">Last Data Received</div>
            <div class="text-[11px] font-medium text-[#0F172A] dark:text-slate-200 truncate" title="${esc(lastData)}">${esc(lastData)}</div>
          </div>
          <div class="pt-1.5 border-t border-[#E2E8F0] dark:border-slate-800">
            <div class="text-[11px] text-[#64748B] dark:text-slate-400 mb-0.5">MQTT Topic</div>
            <div class="font-mono text-[11px] text-[#2563EB] dark:text-blue-400 truncate bg-slate-50 dark:bg-slate-800/80 px-2 py-1 rounded">${esc(topicText)}</div>
          </div>
        </div>

        <div class="px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/60 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center gap-2">
          <button type="button" onclick="window.location.hash='#devices/${esc(device.id)}'"
            class="flex-1 py-1.5 px-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition text-center">
            View Details
          </button>
          ${canEdit ? `
            <button type="button" onclick="window.IoTModals.openDeviceModal('${esc(device.id)}')"
              class="flex-1 py-1.5 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0F172A] dark:text-white text-xs font-semibold transition text-center">
              Edit Device
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }

  let activeMapInstances = [];

  function closeAllPopups() {
    activeMapInstances.forEach(m => {
      try { m.closePopup(); } catch {}
    });
  }

  function createDeviceMap(containerEl, options = {}) {
    const settings = IoTState.state.settings;
    const center = options.center || [Number(settings.mapDefaultLat) || -2.5489, Number(settings.mapDefaultLng) || 113.9213];
    const zoom = options.zoom || Number(settings.mapDefaultZoom) || 5;
    let currentLayerKey = options.layer || settings.mapDefaultLayer || 'osm';

    const map = L.map(containerEl, {
      center,
      zoom,
      zoomControl: options.zoomControl === true || options.zoomControl === undefined
    });
    if (options.zoomControl === 'bottomright') {
      L.control.zoom({ position: 'bottomright' }).addTo(map);
    }
    activeMapInstances.push(map);

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && containerEl) {
      resizeObserver = new ResizeObserver(() => {
        try { map.invalidateSize({ animate: false }); } catch {}
      });
      resizeObserver.observe(containerEl);
    }
    requestAnimationFrame(() => { try { map.invalidateSize({ animate: false }); } catch {} });
    setTimeout(() => { try { map.invalidateSize({ animate: false }); } catch {} }, 220);

    let tileLayer = getTileLayer(currentLayerKey).addTo(map);
    const applyDarkTileClass = () => {
      const pane = map.getPane('tilePane');
      if (!pane) return;
      if (currentLayerKey === 'osm') pane.classList.add('osm-dark-filter');
      else pane.classList.remove('osm-dark-filter');
    };
    applyDarkTileClass();

    const useCluster = options.cluster !== false && typeof L.markerClusterGroup === 'function';
    const markerLayer = useCluster
      ? L.markerClusterGroup({ maxClusterRadius: 45, showCoverageOnHover: false, spiderfyOnMaxZoom: true })
      : L.layerGroup();
    markerLayer.addTo(map);

    const markerMap = new Map();

    function setLayer(layerKey) {
      currentLayerKey = layerKey;
      if (tileLayer) map.removeLayer(tileLayer);
      tileLayer = getTileLayer(layerKey).addTo(map);
      applyDarkTileClass();
      if (options.onLayerChange) options.onLayerChange(layerKey);
    }

    if (options.showLayerToggle) {
      const ctrl = L.control({ position: 'bottomleft' });
      ctrl.onAdd = () => {
        const div = L.DomUtil.create('div', 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-md p-1 flex items-center gap-1');
        L.DomEvent.disableClickPropagation(div);
        L.DomEvent.disableScrollPropagation(div);
        const renderBtns = () => {
          div.innerHTML = [
            { key: 'osm', label: 'Peta' },
            { key: 'satellite', label: 'Satelit' }
          ].map(opt => {
            const isAct = currentLayerKey === opt.key;
            return `<button type="button" data-layer="${opt.key}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${isAct ? 'bg-[#2563EB] text-white shadow-xs' : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}">${opt.label}</button>`;
          }).join('');
          div.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
              setLayer(btn.getAttribute('data-layer'));
              renderBtns();
            });
          });
        };
        renderBtns();
        return div;
      };
      ctrl.addTo(map);
    }

    function setDevices(devices) {
      const nextIds = new Set();
      devices.forEach(dev => {
        const lat = Number(dev.latitude);
        const lng = Number(dev.longitude);
        if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return;
        nextIds.add(dev.id);

        const existing = markerMap.get(dev.id);
        if (existing) {
          const prev = existing.device;
          const prevLL = existing.marker.getLatLng();
          if (Math.abs(prevLL.lat - lat) > 1e-7 || Math.abs(prevLL.lng - lng) > 1e-7) {
            existing.marker.setLatLng([lat, lng]);
          }
          if (prev.status !== dev.status) {
            existing.marker.setIcon(createStatusIcon(dev.status));
          }
          existing.device = dev;
          if (existing.marker.isPopupOpen && existing.marker.isPopupOpen()) {
            existing.marker.setPopupContent(buildPopupHtml(dev));
          }
        } else {
          const marker = L.marker([lat, lng], { icon: createStatusIcon(dev.status) });
          marker.bindPopup(() => {
            const latest = markerMap.get(dev.id);
            return buildPopupHtml(latest ? latest.device : dev);
          }, {
            className: 'iot-leaflet-popup',
            maxWidth: 300,
            closeButton: false
          });
          markerLayer.addLayer(marker);
          markerMap.set(dev.id, { marker, device: dev });
        }
      });

      // Remove markers no longer in filtered list
      Array.from(markerMap.keys()).forEach(id => {
        if (!nextIds.has(id)) {
          const item = markerMap.get(id);
          if (item) markerLayer.removeLayer(item.marker);
          markerMap.delete(id);
        }
      });
    }

    function fitAll() {
      try { map.invalidateSize({ animate: false }); } catch {}
      if (!containerEl || containerEl.clientWidth === 0 || containerEl.clientHeight === 0) return;
      const markers = Array.from(markerMap.values()).map(m => m.marker);
      if (!markers.length) return;
      const group = L.featureGroup(markers);
      map.fitBounds(group.getBounds().pad(0.18), { maxZoom: 13 });
    }

    function focusDevice(deviceId) {
      const item = markerMap.get(deviceId);
      if (!item) return false;
      const ll = item.marker.getLatLng();
      if (useCluster && markerLayer.zoomToShowLayer) {
        markerLayer.zoomToShowLayer(item.marker, () => {
          map.panTo(ll);
          item.marker.openPopup();
        });
      } else {
        map.setView(ll, Math.max(map.getZoom(), 13), { animate: true });
        item.marker.openPopup();
      }
      return true;
    }

    function destroy() {
      if (resizeObserver) {
        try { resizeObserver.disconnect(); } catch {}
        resizeObserver = null;
      }
      activeMapInstances = activeMapInstances.filter(m => m !== map);
      map.remove();
    }

    return {
      map,
      setLayer,
      setDevices,
      fitAll,
      focusDevice,
      refreshTheme: applyDarkTileClass,
      destroy
    };
  }

  async function searchLocation(query) {
    if (!query || !query.trim()) return [];
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query.trim())}`;
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) throw new Error('Location search unavailable');
    return await res.json();
  }

  return {
    createDeviceMap,
    createStatusIcon,
    attachLayerToggle,
    searchLocation,
    closeAllPopups
  };
})();
