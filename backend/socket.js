const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('./config');
const log = require('./utils/logger');
const Captain = require('./models/captain.model');
const Ride = require('./models/ride.model');
const BlacklistToken = require('./models/blacklistToken.model');
const realtime = require('./services/realtime');
const { isValidCoord } = require('./utils/geo');

const lastSaved = new Map(); // captainId -> timestamp of last DB location write

function allowedOrigin() {
  return config.corsOrigins.length ? config.corsOrigins : true;
}

function initializeSocket(server) {
  const io = new Server(server, {
    cors: { origin: allowedOrigin(), methods: ['GET', 'POST'] },
    pingInterval: 20000,
    pingTimeout: 25000,
    maxHttpBufferSize: 1e5,
  });
  realtime.setIo(io);

  // Authenticate with the JWT. Sockets without a token are "public" and can only watch shared trips.
  io.use(async (socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next();
    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      if (await BlacklistToken.exists({ token })) return next(new Error('Unauthorized'));
      socket.data.id = String(decoded.id);
      socket.data.role = decoded.role;
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role } = socket.data;
    if (role === 'user') socket.join(`user:${id}`);
    if (role === 'captain') socket.join(`captain:${id}`);

    // ---- captain streams GPS ----
    let lastLocationAt = 0;
    let lastChatAt = 0;

    socket.on('captain:location', async (payload = {}) => {
      if (role !== 'captain') return;
      const tNow = Date.now();
      if (tNow - lastLocationAt < 500) return; // ignore floods
      lastLocationAt = tNow;
      const { lat, lng } = payload;
      if (!isValidCoord(lat, lng)) return;
      const heading = Number.isFinite(payload.heading) ? payload.heading : 0;
      const speed = Number.isFinite(payload.speed) ? payload.speed : 0;

      try {
        const now = Date.now();
        if (now - (lastSaved.get(id) || 0) > 4000) {
          lastSaved.set(id, now);
          await Captain.updateOne(
            { _id: id },
            { $set: { location: { type: 'Point', coordinates: [lng, lat] }, heading, locationUpdatedAt: new Date() } },
          );
        }

        let ctx = realtime.getCaptainCtx(id);
        if (ctx === undefined) {
          const cap = await Captain.findById(id).select('currentRide');
          if (cap && cap.currentRide) {
            const ride = await Ride.findById(cap.currentRide).select('user shareToken');
            ctx = ride ? { rideId: ride._id, userId: ride.user, shareToken: ride.shareToken } : null;
          } else {
            ctx = null;
          }
          realtime.setCaptainCtx(id, ctx);
        }
        if (ctx) realtime.broadcastLocation(ctx, { lat, lng, heading, speed });
      } catch (err) {
        log.warn('[socket] location update failed:', err.message);
      }
    });

    // ---- in-ride chat (persisted) ----
    socket.on('chat:send', async (payload = {}, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      if (Date.now() - lastChatAt < 400) return reply({ ok: false, message: 'You are sending messages too quickly' });
      lastChatAt = Date.now();
      try {
        if (role !== 'user' && role !== 'captain') return reply({ ok: false, message: 'Unauthorized' });
        const text = String(payload.text || '').trim().slice(0, 500);
        if (!text || !payload.rideId) return reply({ ok: false, message: 'Empty message' });

        const filter = { _id: payload.rideId, status: { $in: ['accepted', 'arrived', 'ongoing'] } };
        filter[role === 'user' ? 'user' : 'captain'] = id;
        const msg = { from: role, text, at: new Date() };
        const ride = await Ride.findOneAndUpdate(filter, { $push: { messages: { $each: [msg], $slice: -100 } } }, { returnDocument: 'after' }).select('user captain');
        if (!ride) return reply({ ok: false, message: 'Chat is only available during an active ride' });

        const out = { rideId: String(ride._id), ...msg, at: msg.at.toISOString() };
        realtime.toUser(ride.user, 'chat:message', out);
        realtime.toCaptain(ride.captain, 'chat:message', out);
        return reply({ ok: true });
      } catch (err) {
        log.warn('[socket] chat failed:', err.message);
        return reply({ ok: false, message: 'Message could not be sent' });
      }
    });

    // ---- public live-trip viewers ----
    socket.on('track:join', (payload = {}) => {
      const token = payload.token;
      if (typeof token === 'string' && /^[a-zA-Z0-9]{10,64}$/.test(token)) socket.join(`track:${token}`);
    });

    socket.on('disconnect', () => {
      if (role !== 'captain') return;
      // If the captain does not come back within 30s, take them offline (unless mid-ride)
      setTimeout(async () => {
        try {
          const still = await io.in(`captain:${id}`).fetchSockets();
          if (still.length === 0) {
            await Captain.updateOne({ _id: id, currentRide: null }, { $set: { isOnline: false } });
          }
        } catch (err) {
          log.warn('[socket] offline sweep failed:', err.message);
        }
      }, 30000);
    });
  });

  return io;
}

module.exports = { initializeSocket };
