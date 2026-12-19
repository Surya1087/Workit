const { clerkClient } = require('@clerk/express');
const User = require('../models/User');

const provision = require('./provision');

async function resolveUser(id) {
  const existing = await User.findOne({ clerkUserId: id });
  if (existing) return existing;
  const profile = await clerkClient.users.getUser(id);
  return provision(User, profile);
}

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authorization header missing or malformed',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Token not provided',
      });
    }

    // Verify the Clerk JWT using the token
    const { verifyToken } = require('@clerk/express');
    let verifiedToken;
    try {
      verifiedToken = await verifyToken(token, {
        secretKey: process.env.CLERK_SECRET_KEY,
      });
    } catch (err) {
      console.log('Token verification failed:', err.message);
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token',
      });
    }

    const clerkUserId = verifiedToken.sub;

    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        error: 'Invalid token payload',
      });
    }

    const user = await resolveUser(clerkUserId);
    if (!user) return res.status(401).json({ success: false, error: 'Account verification required' });

    // Attach user document to request
    req.user = user;
    req.clerkUserId = clerkUserId;

    next();
  } catch (error) {
    console.error('Authentication error:', error.code || error.name);
    return res.status(401).json({
      success: false,
      error: 'Authentication failed',
    });
  }
};

/**
 * Optional authentication middleware
 * - If Authorization header exists, verifies and attaches user
 * - If no Authorization header, continues without user
 * - Does NOT return 401 errors for missing auth
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // If no auth header, just continue without user
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('🔓 [optionalAuth] NO AUTH HEADER - Continuing without user');
      return next();
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      console.log('🔓 [optionalAuth] NO TOKEN - Continuing without user');
      return next();
    }

    console.log('🔐 [optionalAuth] TOKEN FOUND - Verifying...');

    // Verify the Clerk JWT using the token
    const { verifyToken } = require('@clerk/express');
    let verifiedToken;
    try {
      verifiedToken = await verifyToken(token, {
        secretKey: process.env.CLERK_SECRET_KEY,
      });
      console.log('✅ [optionalAuth] TOKEN VERIFIED - clerkUserId:', verifiedToken.sub);
    } catch (err) {
      // Invalid token, but we don't fail the request
      console.log('⚠️ [optionalAuth] Token verification failed:', err.message);
      return next();
    }

    const clerkUserId = verifiedToken.sub;

    if (!clerkUserId) {
      console.log('⚠️ [optionalAuth] NO clerkUserId in token');
      return next();
    }

    const user = await resolveUser(clerkUserId);

    // Attach user document to request if found
    if (user) {
      req.user = user;
      req.clerkUserId = clerkUserId;
      console.log('🔐 [optionalAuth] USER ATTACHED TO REQUEST - MongoDB ID:', user._id);
    } else {
      console.log('⚠️ [optionalAuth] User could not be created/found');
    }

    next();
  } catch (error) {
    console.error('Optional auth error:', error.code || error.name);
    // Don't fail the request, just continue without user
    next();
  }
};

module.exports = { authenticate, optionalAuthenticate };