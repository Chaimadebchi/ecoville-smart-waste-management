const mongoose = require('mongoose');
const env = require('./config/env');
const connectDB = require('./config/db');
const seedRoles = require('./config/seedRoles');
const seedAlertParams = require('./config/seedAlertParams');
const app = require('./app');

let server;

const startServer = async () => {
  try {
    await connectDB();
    await seedRoles();
    await seedAlertParams();
    server = app.listen(env.port, () => {
      console.log(`Serveur backend démarré en mode ${env.nodeEnv} sur http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Échec du démarrage du serveur backend :', error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`Signal ${signal} reçu, fermeture propre...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
