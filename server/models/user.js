'use strict';

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const config = require('../../config/config');

const PBKDF2_ITERATIONS = 100000;
const KEY_LENGTH = 64;
const DIGEST = 'sha512';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const stripSensitiveFields = (_doc, ret) => {
    delete ret.hash;
    delete ret.salt;
    return ret;
};

const UserSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            unique: true,
            required: [true, 'Email is required'],
            trim: true,
            lowercase: true,
            match: [EMAIL_REGEX, 'Please provide a valid email address'],
        },
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            minlength: [1, 'Name cannot be empty'],
            maxlength: [100, 'Name cannot exceed 100 characters'],
        },
        hash: {
            type: String,
        },
        salt: {
            type: String,
        },
    },
    {
        timestamps: true,
        toJSON: { transform: stripSensitiveFields },
        toObject: { transform: stripSensitiveFields },
    }
);

/**
 * Generate a per-user random salt and store the PBKDF2-SHA512 password hash.
 * @param {string} password
 */
UserSchema.methods.setPassword = function (password) {
    if (typeof password !== 'string' || password.length === 0) {
        throw new TypeError('Password must be a non-empty string');
    }
    this.salt = crypto.randomBytes(16).toString('hex');
    this.hash = crypto
        .pbkdf2Sync(password, this.salt, PBKDF2_ITERATIONS, KEY_LENGTH, DIGEST)
        .toString('hex');
};

/**
 * Verify a candidate password against the stored salt and hash in constant time.
 * @param {string} password
 * @returns {boolean}
 */
UserSchema.methods.validPassword = function (password) {
    if (typeof password !== 'string' || !this.salt || !this.hash) {
        return false;
    }
    const candidateHash = crypto.pbkdf2Sync(
        password,
        this.salt,
        PBKDF2_ITERATIONS,
        KEY_LENGTH,
        DIGEST
    );
    const storedHash = Buffer.from(this.hash, 'hex');
    if (candidateHash.length !== storedHash.length) {
        return false;
    }
    return crypto.timingSafeEqual(candidateHash, storedHash);
};

/**
 * Sign a 7-day HS256 JWT containing core user identity claims.
 * @returns {string}
 */
UserSchema.methods.generateJwt = function () {
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            name: this.name,
        },
        config.jwtSecret,
        {
            algorithm: 'HS256',
            expiresIn: '7d',
        }
    );
};

module.exports = mongoose.model('User', UserSchema);
