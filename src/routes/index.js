const express = require('express');
const router = express.Router();

const { authenticateUser } = require('../middleware/authMiddleware');
const authRoutes = require('./auth');
const userRoutes = require('./user/userRoutes');
// const adminRoutes = require('./admin/adminRoutes');
const testRoutes = require('./testRoutes');

// Mount all routes under /api
router.use('/auth', authRoutes);
router.use('/users', authenticateUser, userRoutes);
// router.use('/admin', authenticateUser, adminRoutes);
router.use('/test', testRoutes);

module.exports = router;
