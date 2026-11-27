const http = require('http');
const config = require('./config');
const log = require('./utils/logger');
const app = require('./app');
const connectDB = require('./database/db');
const { initializeSocket } = require('./socket');
const { startJobs, stopJobs } = require('./jobs');

async function main() {
  config.assertValid();
  await connectDB();
  log.info('MongoDB connected');

  const server = http.createServer(app);
  initializeSocket(server);
  startJobs();

  server.listen(config.port, () => {
    log.info(`Gatirix API listening on :${config.port} (${config.env})`);
  });

  const shutdown = (signal) => {
    log.info(`${signal} received - shutting down`);
    stopJobs();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (err) => log.error('[unhandledRejection]', err));

main().catch((err) => {
  log.error('Failed to start:', err.message);
  process.exit(1);
});