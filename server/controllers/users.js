'use strict';

const mongoose = require('mongoose');
const passport = require('passport');
const User = require('../models/user');

module.exports = {
    async register(req, res, next) {
        try {
            const { name, email, password } = req.body || {};
            if (
                typeof name !== 'string' ||
                !name.trim() ||
                typeof email !== 'string' ||
                !email.trim() ||
                typeof password !== 'string' ||
                !password
            ) {
                return res.status(400).json({
                    message: 'Name, email, and password are required',
                });
            }

            if (password.length < 6) {
                return res.status(400).json({
                    message: 'Password must be at least 6 characters long',
                });
            }

            const newUser = new User({
                name: name.trim(),
                email: email.trim().toLowerCase(),
            });
            newUser.setPassword(password);
            await newUser.save();

            const token = newUser.generateJwt();
            return res.status(201).json({
                token,
                user: newUser.toJSON(),
            });
        } catch (err) {
            if (err && err.code === 11000) {
                return res.status(409).json({
                    message: 'An account with that email already exists',
                });
            }
            if (err && err.name === 'ValidationError') {
                return res.status(400).json({ message: err.message });
            }
            return next(err);
        }
    },

    login(req, res, next) {
        const { email, password } = req.body || {};
        if (
            typeof email !== 'string' ||
            !email.trim() ||
            typeof password !== 'string' ||
            !password
        ) {
            return res.status(400).json({
                message: 'Email and password are required',
            });
        }

        return passport.authenticate(
            'local',
            { session: false },
            (err, foundUser, info) => {
                if (err) {
                    return next(err);
                }
                if (!foundUser) {
                    return res.status(401).json(info || { message: 'Unauthorized' });
                }
                const token = foundUser.generateJwt();
                return res.status(200).json({ token });
            }
        )(req, res, next);
    },

    async profile(req, res, next) {
        try {
            if (req.user) {
                return res.status(200).json(req.user);
            }

            const userId = req.payload && req.payload._id;
            if (!userId || !mongoose.isValidObjectId(userId)) {
                return res.status(401).json({
                    message: 'UnauthorizedError: private profile',
                });
            }

            const foundUser = await User.findById(userId)
                .select('-hash -salt')
                .exec();
            if (!foundUser) {
                return res.status(404).json({ message: 'User not found' });
            }
            return res.status(200).json(foundUser);
        } catch (err) {
            return next(err);
        }
    },
};
