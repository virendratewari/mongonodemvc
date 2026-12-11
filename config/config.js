'use strict';

require('dotenv').config({ quiet: true });

const env = process.env.NODE_ENV || 'development';
const isProduction = env === 'production';

if (isProduction && !process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable must be set in production');
}

const mongoUri = process.env.MONGODB_URI || process.env.MONGOLAB_URI;

if (isProduction && !mongoUri) {
    throw new Error('MONGODB_URI (or MONGOLAB_URI) environment variable must be set in production');
}

module.exports = {
    env,
    port: process.env.PORT || '3000',
    mongoUri: mongoUri || 'mongodb://127.0.0.1:27017/bucketlist',
    jwtSecret: process.env.JWT_SECRET || 'Welcome2019',
    corsOrigin: process.env.CORS_ORIGIN || '*',
};
