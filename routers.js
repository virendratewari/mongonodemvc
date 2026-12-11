'use strict';

const fs = require('fs');
const path = require('path');

module.exports = function (app) {
    const routesDir = path.join(__dirname, 'server', 'routes');
    fs.readdirSync(routesDir).forEach((file) => {
        if (file.endsWith('.js')) {
            require(path.join(routesDir, file))(app);
        }
    });
};
