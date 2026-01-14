const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const RefreshToken = require('../models/RefreshToken');
const { requireEnv } = require('./generalUtils');

const ACCESS_EXPIRES = process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const REFRESH_EXPIRES = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';

function msFromDuration(duration) {
  // supports simple '15m', '7d', '3600s' formats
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

/**
 * Generate JWT access token
 */
function generateAccessToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email },
    requireEnv('ACCESS_TOKEN_SECRET'),
    { expiresIn: ACCESS_EXPIRES },
  );
}

/**
 * Generate refresh token, store it in DB, and return it
 */
async function generateAndStoreRefreshToken(
  user,
  { userAgent = '', ip = '' } = {},
) {
  const tokenId = uuidv4();
  const expiresAt = new Date(Date.now() + msFromDuration(REFRESH_EXPIRES));

  // Save to DB
  await RefreshToken.create({
    tokenId,
    userId: user._id,
    expiresAt,
    userAgent,
    ip,
  });

  const refreshToken = jwt.sign(
    { tokenId, id: user._id },
    requireEnv('REFRESH_TOKEN_SECRET'),
    { expiresIn: REFRESH_EXPIRES },
  );

  return { refreshToken, tokenId, expiresAt };
}

module.exports = {
  generateAccessToken,
  generateAndStoreRefreshToken,
};
