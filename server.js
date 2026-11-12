// ATHAR – backend Express (stockage JSON, sans base de données à installer)
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-me';
const DB = (f) => path.join(__dirname, 'data', f);
const read = (f, d = []) => { try { return JSON.parse(fs.readFileSync(DB(f))); } catch { return d; } };
const write = (f, v) => fs.writeFileSync(DB(f), JSON.stringify(v, null, 2));
const SHIPPING = { MA: 40, FR: 250, ES: 250, US: 450 };
const FREE_SHIPPING_FROM = 1000;

app.use(express.json({ limit: '50kb' }));
// Notification e-mail (Gmail)
async function sendMail(subject, text) {
  const { SMTP_USER, SMTP_PASS, NOTIFY_TO } = process.env;
  if (!SMTP_USER || !SMTP_PASS) return console.log('E-mail désactivé : SMTP_USER / SMTP_PASS manquants');
  try {
    const nodemailer = require('nodemailer');
    const t = nodemailer.createTransport({ service: 'gmail', auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await t.sendMail({ from: `ATHAR <${SMTP_USER}>`, to: NOTIFY_TO || SMTP_USER, subject, text });
    console.log('E-mail envoyé');
  } catch (e) { console.error('Erreur e-mail :', e.message); }
}
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/products', (req, res) => {
  const { category } = req.query;
  const list = read('products.json');
  res.json(category ? list.filter((p) => p.category === category) : list);
});
app.get('/api/products/:id', (req, res) => {
  const p = read('products.json').find((x) => x.id === req.params.id);
  p ? res.json(p) : res.status(404).json({ error: 'Produit introuvable' });
});


// Commande : les prix sont recalculés côté serveur
app.post('/api/orders', (req, res) => {
  const { customer = {}, items = [] } = req.body;
  const { name, email, phone, address, city, country } = customer;
  if (!name || !/^\S+@\S+\.\S+$/.test(email || '') || !address || !city || !SHIPPING[country])
    return res.status(400).json({ error: 'Informations client invalides' });
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Panier vide' });

  const products = read('products.json');
  let subtotal = 0;
  const lines = [];
  for (const it of items) {
    const p = products.find((x) => x.id === it.id);
    const qty = Number(it.qty);
    if (!p || !Number.isInteger(qty) || qty < 1) return res.status(400).json({ error: 'Article invalide' });
    if (qty > p.stock) return res.status(409).json({ error: `Stock insuffisant : ${p.name}` });
    lines.push({ id: p.id, name: p.name, price: p.price, qty });
    subtotal += p.price * qty;
  }
  lines.forEach((l) => (products.find((p) => p.id === l.id).stock -= l.qty));
  const shipping = subtotal >= FREE_SHIPPING_FROM && country === 'MA' ? 0 : SHIPPING[country];
  const order = {
    id: 'ATH-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
    date: new Date().toISOString(),
    status: 'en_attente_paiement',
    customer: { name, email, phone, address, city, country },
    items: lines, subtotal, shipping, total: subtotal + shipping,
  };
  write('products.json', products);
  write('orders.json', [...read('orders.json'), order]);

   // Notification : vous recevez un e-mail pour chaque commande
  sendMail(
    `Nouvelle commande ${order.id} : ${order.total} MAD`,
    `Client : ${name} (${email}, ${phone || 'tél. non renseigné'})\n` +
    `Adresse : ${address}, ${city}, ${country}\n\n` +
    lines.map((l) => `- ${l.qty} x ${l.name} : ${l.price * l.qty} MAD`).join('\n') +
    `\n\nLivraison : ${shipping} MAD\nTOTAL : ${order.total} MAD`
  );
  res.status(201).json({ id: order.id, total: order.total, shipping });
});

app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body;
  console.log('Test e-mail : compte =', JSON.stringify(SMTP_USER), '| longueur du code =', SMTP_PASS.length);
  if (!name || !/^\S+@\S+\.\S+$/.test(email || '') || !message) return res.status(400).json({ error: 'Champs invalides' });
  write('messages.json', [...read('messages.json'), { date: new Date().toISOString(), name, email, message }]);
  sendMail(`Message de ${name}`, `${email}\n\n${message}`);
  res.status(201).json({ ok: true });
});

// Admin : GET /api/admin/orders avec l'en-tête  Authorization: Bearer <ADMIN_TOKEN>
app.get('/api/admin/orders', (req, res) => {
  if (req.headers.authorization !== `Bearer ${ADMIN_TOKEN}`) return res.status(401).json({ error: 'Non autorisé' });
  res.json(read('orders.json'));
});

app.listen(PORT, () => console.log(`ATHAR sur http://localhost:${PORT}`));
