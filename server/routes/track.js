'use strict';

const tracks = require('../controllers/tracks');
const { auth } = require('../middleware/auth');

module.exports = (app) => {
    app.route('/tracks')
        .all(auth)
        .get(tracks.index)
        .post(tracks.create);

    app.route('/tracks/:id')
        .all(auth)
        .get(tracks.show)
        .put(tracks.update)
        .patch(tracks.update)
        .delete(tracks.delete);
};
