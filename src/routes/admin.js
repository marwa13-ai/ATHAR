const router = require('express').Router();
const store = require('../services/store');
const { ADMIN_TOKEN } = require('../config');

router.use((req, res, next) => {
  if (!ADMIN_TOKEN || req.headers.authorization !== `Bearer ${ADMIN_TOKEN}`)
    return res.status(401).json({ error: 'Non autorisé' });
  next();
});

router.get('/orders', (req, res) => res.json(store.read('orders.json')));

module.exports = router;
