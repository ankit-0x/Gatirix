const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const config = require('./config');
const { globalLimiter } = require('./middlewares/rateLimit');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

const app = express();

app.set('trust proxy', 1); // Render / Railway / Heroku sit behind a proxy
app.disable('x-powered-by');

app.use(helmet());
app.use(compression());
if (config.env !== 'test') app.use(morgan(config.isProd ? 'tiny' : 'dev'));

app.use(
  cors({
    origin: config.corsOrigins.length ? config.corsOrigins : true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => res.json({ name: 'Gatirix API', status: 'ok' }));
app.get('/health', (req, res) => res.json({ ok: true, uptime: Math.round(process.uptime()) }));

app.use('/api', globalLimiter);
app.use('/api', require('./routes/public.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/captains', require('./routes/captain.routes'));
app.use('/api/maps', require('./routes/maps.routes'));
app.use('/api/rides', require('./routes/ride.routes'));
app.use('/api/wallet', require('./routes/wallet.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
