const maps = require('../services/maps.service');

exports.suggest = async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  const near = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  res.json(await maps.suggest(req.query.q, near));
};

exports.reverse = async (req, res) => {
  res.json(await maps.reverse(Number(req.query.lat), Number(req.query.lng)));
};

exports.route = async (req, res) => {
  res.json(await maps.getRoute(req.body.origin, req.body.destination));
};
