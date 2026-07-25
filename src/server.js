const { createApp } = require('./app');
const { InMemoryStore } = require('./store');

function createServer() {
  const store = new InMemoryStore();
  const app = createApp({ store });

  const start = () => {
    const port = process.env.PORT || 3000;
    app.listen(port, () => {
      // eslint-disable-next-line no-console
      console.log(`Server listening on ${port}`);
    });
  };

  return { app, start };
}

module.exports = { createServer };
