'use strict';

const user = require('../controllers/users');
const { auth } = require('../middleware/auth');

module.exports = (app) => {
    app.route('/user/login').post(user.login);
    app.route('/user/register').post(user.register);
    app.route('/user/profile').get(auth, user.profile);
};
