const bcrypt = require('bcrypt');
const db = require('./db');

async function seedAdmin() {
  const hashed = await bcrypt.hash('admin123', 10);

  db.query('DELETE FROM Users WHERE user_name = ?', ['admin'], (err) => {
    if (err) { console.error('Delete error:', err); process.exit(1); }

    db.query(
      'INSERT INTO Users (user_name, password) VALUES (?, ?)',
      ['admin', hashed],
      (err) => {
        if (err) { console.error('Insert error:', err); process.exit(1); }
        console.log(' Admin user created successfully');
        console.log('   Username: admin');
        console.log('   Password: admin123');
        process.exit(0);
      }
    );
  });
}

seedAdmin();
