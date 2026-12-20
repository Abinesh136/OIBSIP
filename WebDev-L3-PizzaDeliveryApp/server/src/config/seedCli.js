require('dotenv').config();
const { connectDB, disconnectDB } = require('./db');
const { seedDatabase } = require('./seed');

(async () => {
  try {
    await connectDB();
    await seedDatabase();
    console.log('[Seed CLI] Database seed completed successfully.');
  } catch (err) {
    console.error('[Seed CLI] Error:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
})();
