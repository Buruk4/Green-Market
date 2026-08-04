const express = require('express');
const router = express.Router();
const Product = require('../models/Product');

// GET /api/products
// Returns product list, with optional ?category= filter
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json({ products });
  } catch (err) {
    console.error('Products list error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/products/:id
// Returns single product detail
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product });
  } catch (err) {
    console.error('Product detail error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
