const jwt = require('jsonwebtoken');
const { requireEnv } = require('../utils/generalUtils');
const RefreshToken = require('../models/RefreshToken');
const User = require('../models/User');

/**
 * Secure middleware: validates user from httpOnly refreshToken cookie
 * Sets req.user if valid
 * Used on ALL protected API routes
 */
async function authenticateUser(req, res, next) {
  const token = req.cookies.refreshToken;

  if (!token) {
    return res.status(401).json({ msg: 'No session' });
  }

  let payload;
  try {
    payload = jwt.verify(token, requireEnv('REFRESH_TOKEN_SECRET'));
  } catch (err) {
    return res.status(401).json({ msg: 'Invalid session' });
  }

  const { tokenId, id: userId } = payload;

  try {
    // 1. Check if refresh token exists and is not expired
    const refreshDoc = await RefreshToken.findOne({ tokenId });
    if (!refreshDoc || refreshDoc.expiresAt < new Date()) {
      return res.status(401).json({ msg: 'Session expired' });
    }

    // 2. Get user
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(401).json({ msg: 'User not found' });
    }

    // 3. Attach user to request
    req.user = {
      id: user._id.toString(),
      email: user.email,
      username: user.username,
    };

    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({ msg: 'Server error' });
  }
}

module.exports = {
  authenticateUser,
};
