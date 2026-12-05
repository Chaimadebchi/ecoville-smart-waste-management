const mongoose = require('mongoose');

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const getHealthStatus = async () => {
  const readyState = mongoose.connection.readyState;
  const dbState = READY_STATES[readyState] || 'unknown';
  let dbPingOk = false;

  if (readyState === 1 && mongoose.connection.db) {
    const pingResult = await mongoose.connection.db.admin().ping();
    dbPingOk = pingResult?.ok === 1;
  }

  return {
    server: 'ok',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: {
      state: dbState,
      ping: dbPingOk ? 'ok' : 'unavailable',
      name: mongoose.connection.name || null,
      host: mongoose.connection.host || null,
    },
  };
};

module.exports = {
  getHealthStatus,
};
