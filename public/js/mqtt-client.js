// Live MQTT WebSocket Client & Ingestion Bridge (MQTT.js)
window.IoTMqttClient = (() => {
  const clients = new Map(); // brokerId -> mqttClient
  const liveStates = new Map(); // brokerId -> 'connected' | 'connecting' | 'disconnected'

  function getBrokerWsUrl(broker) {
    const proto = broker.protocol === 'WS' ? 'ws' : 'wss';
    const path = broker.wsPath || '/mqtt';
    return `${proto}://${broker.host}:${broker.port}${path.startsWith('/') ? path : '/' + path}`;
  }

  function getTopicsForBroker(brokerId) {
    const topics = [];
    IoTState.state.devices.forEach(d => {
      if (!d.is_active || !d.topics) return;
      d.topics.forEach(t => {
        if (t.topic_type === 'Subscribe' && t.topic && (!t.broker_id || t.broker_id === brokerId)) {
          topics.push(t.topic.trim());
        }
      });
    });
    return Array.from(new Set(topics));
  }

  function isLiveConnected(brokerId) {
    const c = clients.get(brokerId);
    return Boolean(c && c.connected);
  }

  function getLiveState(brokerId) {
    if (isLiveConnected(brokerId)) return 'connected';
    return liveStates.get(brokerId) || 'disconnected';
  }

  function updateNavMqttDot() {
    const dot = document.getElementById('nav-mqtt-dot');
    if (!dot) return;
    const anyLive = Array.from(clients.values()).some(c => c && c.connected);
    const anyConnecting = Array.from(liveStates.values()).some(s => s === 'connecting');
    dot.className = `ml-auto w-2 h-2 rounded-full ${anyLive ? 'bg-[#16A34A]' : anyConnecting ? 'bg-[#EAB308]' : 'bg-[#DC2626]'}`;
  }

  function connectBroker(broker, silent = false) {
    if (!window.mqtt) return;
    if (broker.protocol !== 'WS' && broker.protocol !== 'WSS') {
      if (!silent) {
        IoTState.showToast(`${broker.name} uses ${broker.protocol} (TCP). Use WSS/WS for browser live stream.`, 'info');
      }
      return;
    }

    disconnectBroker(broker.id, false);
    liveStates.set(broker.id, 'connecting');
    updateNavMqttDot();

    const url = getBrokerWsUrl(broker);
    const opts = {
      clientId: `${broker.client_id || 'geoiot'}-${Math.random().toString(16).slice(2, 7)}`,
      reconnectPeriod: 6000,
      connectTimeout: 10000,
      clean: true
    };
    // Only send username if non-empty and not the seeded placeholder on public EMQX
    if (broker.username && broker.username !== 'emqx_client') {
      opts.username = broker.username;
    }

    const client = window.mqtt.connect(url, opts);
    clients.set(broker.id, client);

    client.on('connect', () => {
      liveStates.set(broker.id, 'connected');
      broker.status = 'connected';
      IoTApi.setBrokerStatus(broker.id, 'connected').catch(() => {});
      updateNavMqttDot();

      const topics = getTopicsForBroker(broker.id);
      if (topics.length) {
        client.subscribe(topics, (err) => {
          if (!err && !silent) {
            IoTState.showToast(`MQTT Live: subscribed to ${topics.length} topic(s) on ${broker.name}`, 'success');
          }
        });
      }
      IoTState.notify('brokers');
    });

    client.on('reconnect', () => {
      liveStates.set(broker.id, 'connecting');
      broker.status = 'reconnecting';
      updateNavMqttDot();
      IoTState.notify('brokers');
    });

    client.on('close', () => {
      if (liveStates.get(broker.id) !== 'disconnected') {
        liveStates.set(broker.id, 'disconnected');
      }
      broker.status = 'disconnected';
      updateNavMqttDot();
      IoTState.notify('brokers');
    });

    client.on('error', () => {
      liveStates.set(broker.id, 'disconnected');
      broker.status = 'disconnected';
      updateNavMqttDot();
      IoTState.notify('brokers');
    });

    client.on('message', async (topic, messageBuffer) => {
      const raw = messageBuffer.toString();
      let parsed = raw;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = { raw };
      }
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        parsed = { value: parsed };
      }

      IoTState.state.liveMqttMessages.unshift({
        broker: broker.name,
        topic,
        payload: parsed,
        received_at: new Date().toISOString()
      });
      if (IoTState.state.liveMqttMessages.length > 50) {
        IoTState.state.liveMqttMessages.pop();
      }
      IoTState.notify('mqtt_message');

      if (IoTState.canEdit()) {
        try {
          const res = await IoTApi.ingestMqtt(topic, parsed);
          if (res && res.device) {
            IoTState.showToast(`Data masuk: ${res.device.device_id} (${res.device.status})`, 'success');
          }
          if (!IoTState.state.sseConnected) {
            await IoTState.refreshAll();
          }
        } catch (err) {
          IoTState.showToast(`MQTT unrecognized on ${topic}`, 'warning');
          IoTState.notify('mqtt_message');
        }
      }
    });
  }

  function connectAllActive() {
    IoTState.state.brokers.forEach(b => {
      if (b.is_active && (b.protocol === 'WS' || b.protocol === 'WSS') && !isLiveConnected(b.id)) {
        connectBroker(b, true);
      }
    });
  }

  function disconnectBroker(brokerId, notifyApi = true) {
    liveStates.set(brokerId, 'disconnected');
    const c = clients.get(brokerId);
    if (c) {
      try { c.end(true); } catch {}
      clients.delete(brokerId);
    }
    if (notifyApi) {
      IoTApi.setBrokerStatus(brokerId, 'disconnected').catch(() => {});
      const b = IoTState.state.brokers.find(x => x.id === brokerId);
      if (b) b.status = 'disconnected';
      updateNavMqttDot();
      IoTState.notify('brokers');
    }
  }

  function syncSubscriptions() {
    clients.forEach((client, brokerId) => {
      if (client && client.connected) {
        const topics = getTopicsForBroker(brokerId);
        if (topics.length) client.subscribe(topics);
      }
    });
    updateNavMqttDot();
  }

  function publishLive(brokerId, topic, payloadObj) {
    const client = clients.get(brokerId);
    if (!client || !client.connected) {
      throw new Error('WebSocket broker is not connected yet');
    }
    const msg = typeof payloadObj === 'string' ? payloadObj : JSON.stringify(payloadObj);
    client.publish(topic, msg);
  }

  function disconnectAll() {
    Array.from(clients.keys()).forEach(id => disconnectBroker(id, false));
    liveStates.clear();
    updateNavMqttDot();
  }

  return {
    connectBroker,
    connectAllActive,
    disconnectBroker,
    syncSubscriptions,
    publishLive,
    disconnectAll,
    updateNavMqttDot,
    isLiveConnected,
    getLiveState,
    getTopicsForBroker
  };
})();
