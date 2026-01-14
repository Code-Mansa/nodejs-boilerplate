const express = require('express');
const cookieParser = require('cookie-parser');
const {
  login,
  logout,
  refreshToken,
  register,
  me,
} = require('../controllers/authController');

const router = express.Router();

// cookie parser middleware (make sure your app uses this)
router.use(cookieParser());

// ------------------------
// REGISTER
// ------------------------
router.post('/register', register);

// ------------------------
// ME
// ------------------------
router.get('/me', me);

// ------------------------
// LOGIN
// ------------------------
router.post('/login', login);

// ------------------------
// REFRESH TOKEN
// ------------------------
router.post('/refresh-token', refreshToken);

// ------------------------
// LOGOUT
// ------------------------
router.post('/logout', logout);

module.exports = router;
