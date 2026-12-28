const app = require('./app');
const { testConnection } = require('./config/db');
const { migrate } = require('./scripts/migrateDb');

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  const connected = await testConnection();
  if (connected) {
    await migrate();
    console.log('✅ Database schema verified/migrated');
  }
  app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════╗
║   🏍️  SMARTRIDE API SERVER STARTED         ║
║   Port: ${PORT}                              ║
║   API: http://localhost:${PORT}/api          ║
╚════════════════════════════════════════════╝
    `);
  });
};

startServer().catch((err) => {
  console.error('Failed to start SmartRide server:', err);
  process.exit(1);
});
