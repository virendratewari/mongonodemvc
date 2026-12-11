'use strict';

const express = require('express');
const path = require('path');
const logger = require('morgan');
const cookieParser = require('cookie-parser');
const passport = require('passport');
const cors = require('cors');

const config = require('./config/config');
const { connectDB } = require('./server/models');
require('./config/passport');

if (config.env !== 'test') {
    connectDB().catch((err) => {
        console.error('Initial MongoDB connection failed:', err);
    });
}

const app = express();

app.use(cookieParser());
app.use(cors({ origin: config.corsOrigin }));
if (config.env !== 'test') {
    app.use(logger('dev'));
}
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(express.json({ limit: '10mb' }));
app.use(passport.initialize());
app.use(express.static(path.join(__dirname, 'public')));

require('./routers')(app);

// Express 5 catch-all route for unmatched GET requests
app.get('/{*splat}', (req, res) =>
    res.status(200).json({
        message: 'Welcome to Node API',
    })
);

// Centralized JSON error handler (handles JWT, Mongoose, and parse errors)
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }
    if (err && err.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Invalid JSON request body' });
    }
    if (
        err &&
        (err.name === 'UnauthorizedError' ||
            err.name === 'JsonWebTokenError' ||
            err.name === 'TokenExpiredError')
    ) {
        return res.status(401).json({ message: err.message });
    }
    if (err && err.code === 11000) {
        return res.status(409).json({ message: 'Duplicate resource conflict' });
    }
    if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
        return res.status(400).json({ message: err.message });
    }
    const status = (err && (err.status || err.statusCode)) || 500;
    const message =
        status >= 500 && config.env === 'production'
            ? 'Internal Server Error'
            : (err && err.message) || 'Internal Server Error';
    return res.status(status).json({ message });
});

module.exports = app;
