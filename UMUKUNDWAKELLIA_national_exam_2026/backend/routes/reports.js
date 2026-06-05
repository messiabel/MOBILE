const express = require('express');
const router = express.Router();
const db = require('../db');
const verifyToken = require('../middleware/auth');

// Report: stock summary per item
router.get('/summary', verifyToken, (req, res) => {
  const query = `
    SELECT 
      si.itemName,
      COALESCE(SUM(si.quantityIn), 0) AS totalIn,
      COALESCE(so.totalOut, 0) AS totalOut,
      COALESCE(SUM(si.quantityIn), 0) - COALESCE(so.totalOut, 0) AS currentStock
    FROM StockIn si
    LEFT JOIN (
      SELECT itemName, SUM(quantityOut) AS totalOut FROM StockOut GROUP BY itemName
    ) so ON si.itemName = so.itemName
    GROUP BY si.itemName, so.totalOut
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    res.json(results);
  });
});

module.exports = router;
