'use strict';

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const config = require('../../config/config');
const User = require('../models/user');

/**
 * Extract a Bearer token from the Authorization header.
 * @param {string|undefined} authHeader
 * @returns {string|null}
 */
function extractBearerToken(authHeader) {
    if (typeof authHeader !== 'string') {
        return null;
    }
    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || !parts[1]) {
        return null;
    }
    return parts[1];
}

/**
 * Express middleware that verifies an HS256 JWT Bearer token,
 * loads the corresponding user (without hash/salt), and populates
 * req.payload and req.user.
 */
async function requireAuth(req, res, next) {
    try {
        const token = extractBearerToken(req.headers && req.headers.authorization);
        if (!token) {
            return res.status(401).json({
                message: 'Authorization token is required',
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, config.jwtSecret, {
                algorithms: ['HS256'],
            });
        } catch (err) {
            if (err && err.name === 'TokenExpiredError') {
                return res.status(401).json({ message: 'Token has expired' });
            }
            return res.status(401).json({ message: 'Invalid authorization token' });
        }

        if (!decoded || !decoded._id || !mongoose.isValidObjectId(decoded._id)) {
            return res.status(401).json({ message: 'Invalid token payload' });
        }

        const user = await User.findById(decoded._id)
            .select('-hash -salt')
            .exec();
        if (!user) {
            return res.status(401).json({
                message: 'User associated with token no longer exists',
            });
        }

        req.payload = decoded;
        req.user = user;
        return next();
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    auth: requireAuth,
    requireAuth,
    extractBearerToken,
};
