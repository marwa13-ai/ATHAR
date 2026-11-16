const express = require('express');
const { PUBLIC_DIR } = require('./config');

const app = express();
app.use(express.json({ limit: '50kb' }));
app.use(express.static(PUBLIC_DIR));

app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/admin', require('./routes/admin'));

app.use('/api', (req, res) => res.status(404).json({ error: 'Route introuvable' }));

// Toujours répondre en JSON, le frontend lit data.error
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status === 400 ? 'Requête invalide' : 'Erreur serveur' });
});

module.exports = app;
