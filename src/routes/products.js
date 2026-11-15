const router = require('express').Router();
const store = require('../services/store');

router.get('/', (req, res) => {
  const { category } = req.query;
  const list = store.read('products.json');
  res.json(category ? list.filter((p) => p.category === category) : list);
});

router.get('/:id', (req, res) => {
  const p = store.read('products.json').find((x) => x.id === req.params.id);
  p ? res.json(p) : res.status(404).json({ error: 'Produit introuvable' });
});

module.exports = router;
