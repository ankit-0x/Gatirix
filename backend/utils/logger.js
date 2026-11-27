// Minimal structured logger (no console.* calls scattered through the codebase).
const config = require('../config');

const write = (stream, level, args) => {
  const text = args
    .map((a) => (a instanceof Error ? a.stack || a.message : typeof a === 'string' ? a : JSON.stringify(a)))
    .join(' ');
  stream.write(`${new Date().toISOString()} ${level} ${text}\n`);
};

module.exports = {
  info: (...a) => write(process.stdout, 'INFO ', a),
  warn: (...a) => write(process.stderr, 'WARN ', a),
  error: (...a) => write(process.stderr, 'ERROR', a),
  debug: (...a) => {
    if (!config.isProd) write(process.stdout, 'DEBUG', a);
  },
};
