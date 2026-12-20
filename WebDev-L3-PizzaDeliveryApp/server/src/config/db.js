const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

let memoryServer = null;

async function connectDB() {
  const configuredUri = (process.env.MONGO_URI || '').trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri);
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return { mode: 'external', uri: configuredUri };
  }

  // Try local default MongoDB first with a short timeout
  const localUri = 'mongodb://127.0.0.1:27017/forno_vivo_pizza';
  try {
    await mongoose.connect(localUri, { serverSelectionTimeoutMS: 2000 });
    console.log(`[DB] Connected to local MongoDB at ${localUri}`);
    return { mode: 'local', uri: localUri };
  } catch {
    console.log('[DB] No local MongoDB detected on 27017. Starting embedded MongoDB (mongodb-memory-server)...');
  }

  let MongoMemoryServer;
  try {
    ({ MongoMemoryServer } = require('mongodb-memory-server'));
  } catch (err) {
    throw new Error(
      'MongoDB is not running locally and mongodb-memory-server is not installed. Please set MONGO_URI in server/.env.'
    );
  }

  const dbDir = path.join(__dirname, '..', '..', 'data', 'mongodb');
  const binDir = path.join(__dirname, '..', '..', 'data', 'mongodb-binaries');
  fs.mkdirSync(dbDir, { recursive: true });
  fs.mkdirSync(binDir, { recursive: true });

  memoryServer = await MongoMemoryServer.create({
    binary: {
      downloadDir: binDir,
    },
    instance: {
      dbName: 'forno_vivo_pizza',
      dbPath: dbDir,
      storageEngine: 'wiredTiger',
    },
  });

  const memUri = memoryServer.getUri('forno_vivo_pizza');
  await mongoose.connect(memUri);
  console.log(`[DB] Connected to embedded MongoDB (${memUri})`);
  return { mode: 'embedded', uri: memUri };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
