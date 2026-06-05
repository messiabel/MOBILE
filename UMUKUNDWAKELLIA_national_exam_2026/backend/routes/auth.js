const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

// Register
router.post('/register', async (req, res) => {
  const { user_name, password } = req.body;
  if (!user_name || !password)
    return res.status(400).json({ message: 'All fields are required' });

  const hashed = await bcrypt.hash(password, 10);
  db.query(
    'INSERT INTO Users (user_name, password) VALUES (?, ?)',
    [user_name, hashed],
    (err) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY')
          return res.status(409).json({ message: 'Username already exists' });
        return res.status(500).json({ message: 'Server error' });
      }
      res.status(201).json({ message: 'User registered successfully' });
    }
  );
});

// Login
router.post('/login', (req, res) => {
  const { user_name, password } = req.body;
  if (!user_name || !password)
    return res.status(400).json({ message: 'All fields are required' });

  db.query('SELECT * FROM Users WHERE user_name = ?', [user_name], async (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (results.length === 0)
      return res.status(401).json({ message: 'Invalid credentials' });

    const user = results[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign(
      { user_id: user.user_id, user_name: user.user_name },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );
    res.json({ token, user_name: user.user_name });
  });
});

module.exports = router;
