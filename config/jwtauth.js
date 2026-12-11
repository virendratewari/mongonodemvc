'use strict';

const { expressjwt: jwt } = require('express-jwt');
const config = require('./config');

module.exports.auth = jwt({
    secret: config.jwtSecret,
    algorithms: ['HS256'],
    requestProperty: 'payload',
});
