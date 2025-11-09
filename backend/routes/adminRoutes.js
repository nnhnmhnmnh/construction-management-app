const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email });
  
    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
  
    const token = jwt.sign({ id: admin._id, email: admin.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token });
});

// Optional: create initial admin (run once)
// router.get('/setup-admin', async (req, res) => {
//   const hashed = await bcrypt.hash('admin123', 10);
//   await Admin.create({ email: 'admin@example.com', password: hashed });
//   res.send('Admin created');
// });

module.exports = router;