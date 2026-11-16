// Commandes : les prix et la livraison sont recalculés côté serveur
const router = require('express').Router();
const crypto = require('crypto');
const store = require('../services/store');
const { sendMail } = require('../services/mailer');
const { isEmail } = require('../validate');
const { SHIPPING, FREE_SHIPPING_FROM, NOTIFY_TO } = require('../config');

router.post('/', (req, res) => {
  const { customer = {}, items = [] } = req.body;
  const { name, email, phone, address, city, country } = customer;
  if (!name || !isEmail(email) || !address || !city || !SHIPPING[country])
    return res.status(400).json({ error: 'Informations client invalides' });
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Panier vide' });

  const products = store.read('products.json');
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
  store.write('products.json', products);
  store.append('orders.json', order);

  notify(order);
  res.status(201).json({ id: order.id, total: order.total, shipping });
});

function notify(order) {
  const { name, email, phone, address, city, country } = order.customer;
  const summary =
    order.items.map((l) => `- ${l.qty} x ${l.name} : ${l.price * l.qty} MAD`).join('\n') +
    `\n\nLivraison : ${order.shipping} MAD\nTOTAL : ${order.total} MAD`;

  sendMail(
    NOTIFY_TO,
    `Nouvelle commande ${order.id} : ${order.total} MAD`,
    `Client : ${name} (${email}, ${phone || 'tél. non renseigné'})\n` +
    `Adresse : ${address}, ${city}, ${country}\n\n${summary}`,
    { replyTo: email }
  );

  sendMail(
    email,
    `Votre commande ATHAR ${order.id}`,
    `Bonjour ${name},\n\n` +
    `Merci pour votre commande ! Nous l'avons bien reçue.\n\n${summary}\n\n` +
    `Livraison à : ${address}, ${city}, ${country}\n\n` +
    `Nous vous contactons prochainement pour le paiement.\n\nL'équipe ATHAR`,
    NOTIFY_TO ? { replyTo: NOTIFY_TO } : {}
  );
}

module.exports = router;
