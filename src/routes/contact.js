const router = require('express').Router();
const store = require('../services/store');
const { sendMail } = require('../services/mailer');
const { isEmail } = require('../validate');
const { NOTIFY_TO } = require('../config');

router.post('/', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !isEmail(email) || !message) return res.status(400).json({ error: 'Champs invalides' });
  store.append('messages.json', { date: new Date().toISOString(), name, email, message });
  sendMail(NOTIFY_TO, `Message de ${name}`, `${email}\n\n${message}`, { replyTo: email });
  res.status(201).json({ ok: true });
});

module.exports = router;
