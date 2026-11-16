// Tests de l'API sur une copie temporaire de data/ ; aucun e-mail réel n'est envoyé
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'athar-'));
fs.copyFileSync(path.join(__dirname, '..', 'data', 'products.json'), path.join(tmp, 'products.json'));
process.env.DATA_DIR = tmp;
process.env.ADMIN_TOKEN = 'test-token';
process.env.NOTIFY_TO = 'boutique@example.com';

const sent = [];
require('../src/services/mailer').sendMail = async (to, subject) => sent.push({ to, subject });
const app = require('../src/app');

let server, base;
before(() => new Promise((r) => { server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }); }));
after(() => { server.close(); fs.rmSync(tmp, { recursive: true }); });

const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const customer = { name: 'Test', email: 'client@example.com', address: '1 rue', city: 'Fès', country: 'MA' };

test('produits', async () => {
  const list = await (await fetch(base + '/api/products')).json();
  assert.ok(list.length > 0);
  assert.strictEqual((await fetch(base + '/api/products/nope')).status, 404);
});

test('commande : prix serveur, stock, e-mail boutique + client', async () => {
  const [p] = JSON.parse(fs.readFileSync(path.join(tmp, 'products.json')));
  const r = await post('/api/orders', { customer, items: [{ id: p.id, qty: 1, price: 0 }] });
  const data = await r.json();
  assert.strictEqual(r.status, 201);
  assert.match(data.id, /^ATH-[0-9A-F]{6}$/);
  assert.strictEqual(data.total, p.price + data.shipping);
  assert.strictEqual(JSON.parse(fs.readFileSync(path.join(tmp, 'products.json')))[0].stock, p.stock - 1);
  assert.deepStrictEqual(sent.map((m) => m.to), ['boutique@example.com', 'client@example.com']);
});

test('commande invalide', async () => {
  assert.strictEqual((await post('/api/orders', { customer: { ...customer, email: 'x' }, items: [{ id: 'a', qty: 1 }] })).status, 400);
  assert.strictEqual((await post('/api/orders', { customer, items: [] })).status, 400);
  assert.strictEqual((await post('/api/orders', { customer, items: [{ id: 'a', qty: 1e9 }] })).status, 400);
});

test('JSON malformé renvoie une erreur JSON', async () => {
  const r = await fetch(base + '/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  assert.strictEqual(r.status, 400);
  assert.ok((await r.json()).error);
});

test('contact', async () => {
  assert.strictEqual((await post('/api/contact', { name: 'A', email: 'a@b.co', message: 'Salut' })).status, 201);
  assert.strictEqual((await post('/api/contact', { name: 'A' })).status, 400);
});

test('admin', async () => {
  assert.strictEqual((await fetch(base + '/api/admin/orders')).status, 401);
  const r = await fetch(base + '/api/admin/orders', { headers: { Authorization: 'Bearer test-token' } });
  assert.strictEqual((await r.json()).length, 1);
});
