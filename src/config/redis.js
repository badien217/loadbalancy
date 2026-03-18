const Redis  = require('ioredis');
const config = require('./index');

let client = null;
let ready  = false;

const connect = () => {
  return new Promise((resolve, reject) => {
    client = new Redis({
      host:                config.redis.host,
      port:                config.redis.port,
      password:            config.redis.password,
      maxRetriesPerRequest: null,  // BullMQ bắt buộc phải null
      enableOfflineQueue:  false,
      lazyConnect:         true,
      retryStrategy: (times) => {
        if (times > 5) return null;
        return Math.min(times * 200, 2000);
      },
    });

    client.on('connect', () => {
      ready = true;
      console.log(`[Redis] Connected — ${config.redis.host}:${config.redis.port}`);
      resolve(client);
    });

    client.on('error', (err) => {
      ready = false;
      console.error('[Redis] Error:', err.message);
    });

    client.on('close', () => {
      ready = false;
    });

    client.connect().catch(reject);
  });
};

const getClient = () => {
  if (!client) throw new Error('Redis chưa được khởi tạo.');
  return client;
};

const isReady = () => ready;

const healthCheck = async () => {
  try {
    const pong = await getClient().ping();
    return pong === 'PONG';
  } catch {
    return false;
  }
};

const disconnect = async () => {
  if (client) {
    await client.quit();
    client = null;
    ready  = false;
    console.log('[Redis] Disconnected');
  }
};

module.exports = { connect, getClient, isReady, healthCheck, disconnect };