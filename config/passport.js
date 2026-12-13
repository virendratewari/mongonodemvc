'use strict';

const passport = require('passport');
const { Strategy: LocalStrategy } = require('passport-local');
const User = require('../server/models/user');

passport.use(
    'local',
    new LocalStrategy(
        {
            usernameField: 'email',
            passwordField: 'password',
        },
        async (username, password, done) => {
            try {
                const email =
                    typeof username === 'string'
                        ? username.trim().toLowerCase()
                        : '';
                if (!email || typeof password !== 'string' || !password) {
                    return done(null, false, {
                        message: 'Email and password are required',
                    });
                }

                const user = await User.findOne({ email }).exec();
                if (!user) {
                    return done(null, false, { message: 'User not found' });
                }
                if (!user.validPassword(password)) {
                    return done(null, false, { message: 'Password is wrong' });
                }
                return done(null, user);
            } catch (err) {
                return done(err);
            }
        }
    )
);
