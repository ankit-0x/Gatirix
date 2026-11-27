const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
const app = require('../app');

function request(server, method, path, body) {
  return new Promise((resolve, reject) => {
    const { port } = server.address();
    const req = http.request({ port, method, path, headers: { 'Content-Type': 'application/json' } }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

test('HTTP surface (no database needed)', async (t) => {
  const server = http.createServer(app).listen(0);
  t.after(() => server.close());

  await t.test('health check', async () => {
    const r = await request(server, 'GET', '/health');
    assert.equal(r.status, 200);
    assert.equal(r.body.ok, true);
  });

  await t.test('config is public and lists vehicles', async () => {
    const r = await request(server, 'GET', '/api/config');
    assert.equal(r.status, 200);
    assert.equal(r.body.vehicles.length, 4);
  });

  await t.test('protected routes demand a token', async () => {
    const r = await request(server, 'GET', '/api/rides/active');
    assert.equal(r.status, 401);
  });

  await t.test('signup validation runs before the database', async () => {
    const r = await request(server, 'POST', '/api/users/signup', { firstname: 'A', email: 'nope', password: '1' });
    assert.equal(r.status, 400);
  });

  await t.test('unknown routes return JSON 404', async () => {
    const r = await request(server, 'GET', '/api/nothing-here');
    assert.equal(r.status, 404);
  });
});
