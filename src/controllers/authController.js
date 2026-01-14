const User = require('../models/User');
const bcrypt = require('bcryptjs');
const { generateAndStoreRefreshToken } = require('../utils/generateTokens');
const { requireEnv } = require('../utils/generalUtils');
const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/RefreshToken');
const logger = require('../utils/logger');

// Helper: convert "7d", "15m" to ms
function msFromDuration(duration) {
  const m = duration.match(/^(\d+)([smhd])$/);
  if (!m) return 0;
  const n = Number(m[1]);
  const unit = m[2];
  switch (unit) {
    case 's':
      return n * 1000;
    case 'm':
      return n * 60 * 1000;
    case 'h':
      return n * 60 * 60 * 1000;
    case 'd':
      return n * 24 * 60 * 60 * 1000;
    default:
      return 0;
  }
}

const cookieOptions = () => {
  const secure =
    requireEnv('COOKIE_SECURE') === 'true' ||
    requireEnv('NODE_ENV') === 'production';
  return {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    maxAge: msFromDuration(requireEnv('REFRESH_TOKEN_EXPIRES_IN') || '7d'),
    path: '/',
  };
};

// Get current user from refresh token cookie
const me = async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).json({ msg: 'Not authenticated' });

  let payload;
  try {
    payload = jwt.verify(token, requireEnv('REFRESH_TOKEN_SECRET'));
  } catch {
    return res.status(401).json({ msg: 'Invalid token' });
  }

  const { id: userId } = payload;

  const refreshDoc = await RefreshToken.findOne({ tokenId: payload.tokenId });
  if (!refreshDoc || refreshDoc.expiresAt < new Date()) {
    return res.status(401).json({ msg: 'Token expired or revoked' });
  }

  const user = await User.findById(userId).select('-password');
  if (!user) return res.status(404).json({ msg: 'User not found' });

  return res.json({
    user: {
      id: user._id,
      email: user.email,
      username: user.username,
    },
  });
};

const register = async (req, res) => {
  const { email, password, username } = req.body;
  if (!email || !password)
    return res.status(400).json({ msg: 'email & password required' });

  const exists = await User.findOne({ email });
  if (exists) return res.status(400).json({ msg: 'User exists' });

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ email, password: hashed, username });

  // Auto-login after register
  const { refreshToken } = await generateAndStoreRefreshToken(user, {
    userAgent: req.get('user-agent') || '',
    ip: req.ip,
  });

  res.cookie('refreshToken', refreshToken, cookieOptions());

  res.json({
    msg: 'created and logged in',
    user: { id: user._id, email: user.email, username: user.username },
  });
};

const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ msg: 'Invalid credentials' });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ msg: 'Invalid credentials' });

  const { refreshToken } = await generateAndStoreRefreshToken(user, {
    userAgent: req.get('user-agent') || '',
    ip: req.ip,
  });

  res.cookie('refreshToken', refreshToken, cookieOptions());

  logger.info(`User ${email} logged in successfully`);

  res.json({
    message: 'Login successful',
    user: { id: user._id, email: user.email, username: user.username },
  });
};

const refreshToken = async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).json({ msg: 'No refresh token' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    return res.status(403).json({ msg: 'Invalid refresh token' });
  }

  const { tokenId, id: userId } = payload;

  const found = await RefreshToken.findOne({ tokenId });
  if (!found || found.expiresAt < new Date()) {
    return res.status(403).json({ msg: 'Token expired or revoked' });
  }

  // Rotate refresh token
  await RefreshToken.deleteOne({ tokenId });

  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ msg: 'User not found' });

  const { refreshToken: newRefreshToken } = await generateAndStoreRefreshToken(
    user,
    {
      userAgent: req.get('user-agent') || '',
      ip: req.ip,
    },
  );

  res.cookie('refreshToken', newRefreshToken, cookieOptions());

  res.json({
    user: { id: user._id, email: user.email, username: user.username },
  });
};

const logout = async (req, res) => {
  const token = req.cookies.refreshToken;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
      await RefreshToken.deleteOne({ tokenId: payload.tokenId });
    } catch {
      // ignore invalid token
    }
  }

  res.clearCookie('refreshToken', { path: '/' });
  res.json({ msg: 'logged out' });
};

module.exports = {
  me,
  register,
  login,
  refreshToken,
  logout,
};
