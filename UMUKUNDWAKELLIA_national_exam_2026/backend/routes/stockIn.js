const express = require('express');
const router = express.Router();
const db = require('../db');
const verifyToken = require('../middleware/auth');

// Get all stock in
router.get('/', verifyToken, (req, res) => {
  db.query('SELECT * FROM StockIn ORDER BY stockInDate DESC', (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    res.json(results);
  });
});

// Add stock in
router.post('/', verifyToken, (req, res) => {
  const { itemName, description, quantityIn, totalQuantityIn, supplierName, stockInDate } = req.body;
  if (!itemName || !quantityIn || !totalQuantityIn || !stockInDate)
    return res.status(400).json({ message: 'Required fields missing' });

  db.query(
    'INSERT INTO StockIn (itemName, description, quantityIn, totalQuantityIn, supplierName, stockInDate) VALUES (?, ?, ?, ?, ?, ?)',
    [itemName, description, quantityIn, totalQuantityIn, supplierName, stockInDate],
    (err, result) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.status(201).json({ message: 'Stock in recorded', id: result.insertId });
    }
  );
});

// Update stock in
router.put('/:id', verifyToken, (req, res) => {
  const { itemName, description, quantityIn, totalQuantityIn, supplierName, stockInDate } = req.body;
  db.query(
    'UPDATE StockIn SET itemName=?, description=?, quantityIn=?, totalQuantityIn=?, supplierName=?, stockInDate=? WHERE stockIn_id=?',
    [itemName, description, quantityIn, totalQuantityIn, supplierName, stockInDate, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.json({ message: 'Stock in updated' });
    }
  );
});

// Delete stock in
router.delete('/:id', verifyToken, (req, res) => {
  db.query('DELETE FROM StockIn WHERE stockIn_id=?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    res.json({ message: 'Stock in deleted' });
  });
});

module.exports = router;
