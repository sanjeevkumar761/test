const { createServer } = require('./server');

const { app, start } = createServer();
start();

module.exports = { app };
