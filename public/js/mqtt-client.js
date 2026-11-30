// Live MQTT WebSocket Client & Ingestion Bridge (MQTT.js)
window.IoTMqttClient = (() => {
  const clients = new Map(); // brokerId -> mqttClient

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
        if (t.broker_id === brokerId && t.topic_type === 'Subscribe' && t.topic) {
          topics.push(t.topic);
        }
      });
    });
    return Array.from(new Set(topics));
  }

  function updateNavMqttDot() {
    const dot = document.getElementById('nav-mqtt-dot');
    if (!dot) return;
    const anyConnected = IoTState.state.brokers.some(b => b.status === 'connected');
    dot.className = `ml-auto w-2 h-2 rounded-full ${anyConnected ? 'bg-[#16A34A]' : 'bg-[#DC2626]'}`;
  }

  function connectBroker(broker) {
    if (!window.mqtt) return;
    if (broker.protocol !== 'WS' && broker.protocol !== 'WSS') {
      IoTState.showToast(`${broker.name} uses ${broker.protocol} (TCP). Use Backend Test or WebSocket (WSS) for browser live stream.`, 'info');
      return;
    }

    disconnectBroker(broker.id, false);

    const url = getBrokerWsUrl(broker);
    const client = window.mqtt.connect(url, {
      clientId: `${broker.client_id || 'geoiot'}-${Math.random().toString(16).slice(2, 6)}`,
      username: broker.username || undefined,
      reconnectPeriod: 8000,
      connectTimeout: 8000,
      clean: true
    });

    clients.set(broker.id, client);

    client.on('connect', () => {
      IoTApi.setBrokerStatus(broker.id, 'connected').catch(() => {});
      broker.status = 'connected';
      updateNavMqttDot();
      const topics = getTopicsForBroker(broker.id);
      if (topics.length) client.subscribe(topics);
      IoTState.notify('brokers');
    });

    client.on('reconnect', () => {
      broker.status = 'reconnecting';
      IoTState.notify('brokers');
    });

    client.on('close', () => {
      broker.status = 'disconnected';
      updateNavMqttDot();
      IoTState.notify('brokers');
    });

    client.on('error', () => {
      broker.status = 'disconnected';
      updateNavMqttDot();
      IoTState.notify('brokers');
    });

    client.on('message', async (topic, messageBuffer) => {
      const raw = messageBuffer.toString();
      let parsed = raw;
      try { parsed = JSON.parse(raw); } catch {}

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
          await IoTApi.ingestMqtt(topic, parsed);
        } catch {}
      }
    });
  }

  function disconnectBroker(brokerId, notifyApi = true) {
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
      if (client.connected) {
        const topics = getTopicsForBroker(brokerId);
        if (topics.length) client.subscribe(topics);
      }
    });
    updateNavMqttDot();
  }

  function disconnectAll() {
    Array.from(clients.keys()).forEach(id => disconnectBroker(id, false));
  }

  return {
    connectBroker,
    disconnectBroker,
    syncSubscriptions,
    disconnectAll,
    updateNavMqttDot
  };
})();
