const app = require('./app');
const { testConnection } = require('./config/db');

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  await testConnection();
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
