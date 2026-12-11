'use strict';

const mongoose = require('mongoose');
const config = require('../../config/config');

// CONNECTION EVENTS
mongoose.connection.on('connected', () => {
    console.log('Mongoose connected to ' + config.mongoUri);
});

mongoose.connection.on('error', (err) => {
    console.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
    console.log('Mongoose disconnected');
});

/**
 * Connect Mongoose to the configured MongoDB URI.
 * @returns {Promise<typeof mongoose>}
 */
let connectionPromise = null;
async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return mongoose;
    }
    if (!connectionPromise) {
        connectionPromise = mongoose.connect(config.mongoUri).finally(() => {
            connectionPromise = null;
        });
    }
    return connectionPromise;
}

/**
 * Gracefully close the active Mongoose connection.
 * @param {string} msg - Reason for shutdown.
 * @returns {Promise<void>}
 */
async function gracefulShutdown(msg) {
    await mongoose.connection.close();
    console.log('Mongoose disconnected through ' + msg);
}

// CAPTURE APP TERMINATION / RESTART EVENTS
let signalsRegistered = false;
function registerShutdownHandlers() {
    if (signalsRegistered) {
        return;
    }
    signalsRegistered = true;

    // For nodemon restarts
    process.once('SIGUSR2', async () => {
        try {
            await gracefulShutdown('nodemon restart');
        } finally {
            process.kill(process.pid, 'SIGUSR2');
        }
    });

    // For app termination
    process.on('SIGINT', async () => {
        try {
            await gracefulShutdown('app termination');
            process.exit(0);
        } catch (err) {
            console.error('Error during SIGINT shutdown:', err);
            process.exit(1);
        }
    });

    // For Heroku / container termination
    process.on('SIGTERM', async () => {
        try {
            await gracefulShutdown('SIGTERM');
            process.exit(0);
        } catch (err) {
            console.error('Error during SIGTERM shutdown:', err);
            process.exit(1);
        }
    });
}

if (config.env !== 'test') {
    registerShutdownHandlers();
}

// BRING IN YOUR SCHEMAS & MODELS
const User = require('./user');
const Track = require('./track');

module.exports = {
    mongoose,
    connectDB,
    gracefulShutdown,
    User,
    Track,
};
