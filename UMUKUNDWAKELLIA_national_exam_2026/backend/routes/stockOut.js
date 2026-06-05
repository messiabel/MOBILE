const express = require('express');
const router = express.Router();
const db = require('../db');
const verifyToken = require('../middleware/auth');

// Get all stock out
router.get('/', verifyToken, (req, res) => {
  db.query('SELECT * FROM StockOut ORDER BY stockOutDate DESC', (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    res.json(results);
  });
});

// Get distinct item names + available quantity from StockIn for dropdown
router.get('/items', verifyToken, (req, res) => {
  db.query(
    `SELECT si.itemName, 
      COALESCE(SUM(si.quantityIn), 0) - COALESCE((SELECT SUM(so.quantityOut) FROM StockOut so WHERE LOWER(so.itemName) = LOWER(si.itemName)), 0) AS available
     FROM StockIn si
     WHERE si.itemName IS NOT NULL
     GROUP BY si.itemName
     HAVING available > 0
     ORDER BY si.itemName ASC`,
    (err, results) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.json(results);
    }
  );
});

// Add stock out
router.post('/', verifyToken, (req, res) => {
  const { itemName, quantityOut, totalQuantityOut, stockOutDate } = req.body;
  if (!itemName || !quantityOut || !totalQuantityOut || !stockOutDate)
    return res.status(400).json({ message: 'Required fields missing' });

  const qOut = Number(quantityOut);

  // Get available stock for this item
  db.query(
    'SELECT COALESCE(SUM(quantityIn), 0) AS totalIn FROM StockIn WHERE LOWER(itemName) = LOWER(?)',
    [itemName],
    (err, r1) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      const totalIn = Number(r1[0].totalIn);
      if (totalIn === 0)
        return res.status(400).json({ message: `Item "${itemName}" not found in Stock In. Add it via Stock In first.` });

      db.query(
        'SELECT COALESCE(SUM(quantityOut), 0) AS totalOut FROM StockOut WHERE LOWER(itemName) = LOWER(?)',
        [itemName],
        (err2, r2) => {
          if (err2) return res.status(500).json({ message: 'Server error' });
          const available = totalIn - Number(r2[0].totalOut);
          if (qOut > available)
            return res.status(400).json({ message: `Insufficient stock. Available quantity for "${itemName}" is ${available}.` });

          // Insert stock out record
          db.query(
            'INSERT INTO StockOut (itemName, quantityOut, totalQuantityOut, stockOutDate) VALUES (?, ?, ?, ?)',
            [itemName, qOut, totalQuantityOut, stockOutDate],
            (err3) => {
              if (err3) return res.status(500).json({ message: 'Server error' });

              // Reduce quantityIn from StockIn rows (oldest first) by qOut
              db.query(
                'SELECT stockIn_id, quantityIn FROM StockIn WHERE LOWER(itemName) = LOWER(?) AND quantityIn > 0 ORDER BY stockInDate ASC',
                [itemName],
                (err4, rows) => {
                  if (err4) return res.status(500).json({ message: 'Stock out saved but failed to update Stock In.' });

                  let remaining = qOut;
                  const updates = [];
                  for (const row of rows) {
                    if (remaining <= 0) break;
                    const deduct = Math.min(row.quantityIn, remaining);
                    updates.push({ id: row.stockIn_id, newQty: row.quantityIn - deduct });
                    remaining -= deduct;
                  }

                  let done = 0;
                  if (updates.length === 0) return res.status(201).json({ message: 'Stock out recorded' });
                  updates.forEach(({ id, newQty }) => {
                    db.query('UPDATE StockIn SET quantityIn = ? WHERE stockIn_id = ?', [newQty, id], () => {
                      done++;
                      if (done === updates.length)
                        res.status(201).json({ message: 'Stock out recorded and Stock In updated.' });
                    });
                  });
                }
              );
            }
          );
        }
      );
    }
  );
});

// Update stock out
router.put('/:id', verifyToken, (req, res) => {
  const { itemName, quantityOut, totalQuantityOut, stockOutDate } = req.body;
  const newQOut = Number(quantityOut);

  // Get old stockout record to know previous quantityOut
  db.query('SELECT * FROM StockOut WHERE stockOut_id = ?', [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (!rows.length) return res.status(404).json({ message: 'Record not found' });

    const oldQOut = Number(rows[0].quantityOut);
    const diff = newQOut - oldQOut; // positive = taking more out, negative = returning some

    // Check available stock if taking more out
    if (diff > 0) {
      db.query(
        'SELECT COALESCE(SUM(quantityIn), 0) AS totalIn FROM StockIn WHERE LOWER(itemName) = LOWER(?)',
        [itemName],
        (err2, r1) => {
          if (err2) return res.status(500).json({ message: 'Server error' });
          db.query(
            'SELECT COALESCE(SUM(quantityOut), 0) AS totalOut FROM StockOut WHERE LOWER(itemName) = LOWER(?) AND stockOut_id != ?',
            [itemName, req.params.id],
            (err3, r2) => {
              if (err3) return res.status(500).json({ message: 'Server error' });
              const available = Number(r1[0].totalIn) - Number(r2[0].totalOut);
              if (newQOut > available)
                return res.status(400).json({ message: `Insufficient stock. Available quantity is ${available}.` });
              applyUpdate();
            }
          );
        }
      );
    } else {
      applyUpdate();
    }

    function applyUpdate() {
      db.query(
        'UPDATE StockOut SET itemName=?, quantityOut=?, totalQuantityOut=?, stockOutDate=? WHERE stockOut_id=?',
        [itemName, newQOut, totalQuantityOut, stockOutDate, req.params.id],
        (err4) => {
          if (err4) return res.status(500).json({ message: 'Server error' });

          // Adjust StockIn by diff (deduct if diff > 0, restore if diff < 0)
          if (diff === 0) return res.json({ message: 'Stock out updated' });

          if (diff > 0) {
            // Deduct more from StockIn (oldest first)
            db.query(
              'SELECT stockIn_id, quantityIn FROM StockIn WHERE LOWER(itemName) = LOWER(?) AND quantityIn > 0 ORDER BY stockInDate ASC',
              [itemName],
              (err5, stockRows) => {
                if (err5) return res.json({ message: 'Updated but failed to adjust Stock In.' });
                let remaining = diff;
                stockRows.forEach((row) => {
                  if (remaining <= 0) return;
                  const deduct = Math.min(row.quantityIn, remaining);
                  db.query('UPDATE StockIn SET quantityIn = ? WHERE stockIn_id = ?', [row.quantityIn - deduct, row.stockIn_id]);
                  remaining -= deduct;
                });
                res.json({ message: 'Stock out updated and Stock In adjusted.' });
              }
            );
          } else {
            // Restore quantity to the most recent StockIn row for this item
            db.query(
              'SELECT stockIn_id, quantityIn FROM StockIn WHERE LOWER(itemName) = LOWER(?) ORDER BY stockInDate DESC LIMIT 1',
              [itemName],
              (err6, stockRows) => {
                if (err6 || !stockRows.length) return res.json({ message: 'Updated but failed to restore Stock In.' });
                const row = stockRows[0];
                db.query('UPDATE StockIn SET quantityIn = ? WHERE stockIn_id = ?', [row.quantityIn + Math.abs(diff), row.stockIn_id]);
                res.json({ message: 'Stock out updated and Stock In restored.' });
              }
            );
          }
        }
      );
    }
  });
});

// Delete stock out — restore quantity back to StockIn
router.delete('/:id', verifyToken, (req, res) => {
  db.query('SELECT * FROM StockOut WHERE stockOut_id = ?', [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (!rows.length) return res.status(404).json({ message: 'Record not found' });

    const { itemName, quantityOut } = rows[0];

    db.query('DELETE FROM StockOut WHERE stockOut_id = ?', [req.params.id], (err2) => {
      if (err2) return res.status(500).json({ message: 'Server error' });

      // Restore quantity to the most recent StockIn row for this item
      db.query(
        'SELECT stockIn_id, quantityIn FROM StockIn WHERE LOWER(itemName) = LOWER(?) ORDER BY stockInDate DESC LIMIT 1',
        [itemName],
        (err3, stockRows) => {
          if (err3 || !stockRows.length) return res.json({ message: 'Deleted but could not restore Stock In.' });
          const row = stockRows[0];
          db.query('UPDATE StockIn SET quantityIn = ? WHERE stockIn_id = ?', [row.quantityIn + Number(quantityOut), row.stockIn_id]);
          res.json({ message: 'Stock out deleted and Stock In quantity restored.' });
        }
      );
    });
  });
});

module.exports = router;
