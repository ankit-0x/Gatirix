// Tiny pub/sub facade over socket.io so services never import socket.js (avoids circular deps).
let io = null;

// captainId -> { rideId, userId, shareToken } | null  (cache used for hot location events)
const captainCtx = new Map();

const realtime = {
  setIo(instance) {
    io = instance;
  },
  getIo() {
    return io;
  },
  toUser(userId, event, data) {
    if (io && userId) io.to(`user:${userId}`).emit(event, data);
  },
  toCaptain(captainId, event, data) {
    if (io && captainId) io.to(`captain:${captainId}`).emit(event, data);
  },
  toTrack(token, event, data) {
    if (io && token) io.to(`track:${token}`).emit(event, data);
  },
  setCaptainCtx(captainId, ctx) {
    captainCtx.set(String(captainId), ctx);
  },
  getCaptainCtx(captainId) {
    return captainCtx.get(String(captainId));
  },
  clearCaptainCtx(captainId) {
    captainCtx.delete(String(captainId));
  },
  /** Broadcast a captain's live position to the rider and anyone watching the shared link */
  broadcastLocation(ctx, loc) {
    if (!ctx) return;
    const payload = { rideId: String(ctx.rideId), lat: loc.lat, lng: loc.lng, heading: loc.heading || 0, speed: loc.speed || 0, at: Date.now() };
    realtime.toUser(ctx.userId, 'captain:location', payload);
    realtime.toTrack(ctx.shareToken, 'track:location', payload);
  },
};

module.exports = realtime;
