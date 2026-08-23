/**
 * Point d'entree principal -- CIF Alerting System.
 *
 * Initialise la base de donnees, monte Express avec toutes les
 * routes API, et demarre le serveur sur le port configure.
 *
 * Utilisation :
 *   npm run dev    --> nodemon (rechargement auto)
 *   npm start      --> node (production)
 *
 * Base URL : http://localhost:3001/api
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');

const config = require('./config');
const { initDatabase, closeDatabase } = require('./db');
const routes = require('./routes');
const { errorHandler } = require('./middleware/errorHandler');

// ===============================================================
// Configuration de l'application Express
// ===============================================================

const app = express();

// Securite
app.use(helmet());

// CORS
app.use(cors({
  origin: config.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL || '*'
    : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Compression
app.use(compression());

// Body parsing
app.use(express.json({ limit: '10mb' }));

// Logging
if (config.NODE_ENV !== 'test') {
  app.use(morgan(config.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// ===============================================================
// Routes
// ===============================================================

app.use('/api', routes);

// ===============================================================
// Gestion des erreurs
// ===============================================================

app.use(errorHandler);

// ===============================================================
// Demarrage du serveur
// ===============================================================

async function start() {
  try {
    // Initialiser la base de donnees
    process.stdout.write('[DB] Initialisation...\n');
    await initDatabase();
    process.stdout.write('[DB] Base de donnees prete\n');

    // Demarrer le serveur
    const server = app.listen(config.PORT, () => {
      process.stdout.write(`[SERVER] OK sur http://localhost:${config.PORT}\n`);
      process.stdout.write(`[SERVER] API : http://localhost:${config.PORT}/api\n`);
      process.stdout.write(`[ENV] ${config.NODE_ENV}\n`);
    });

    // Arret propre
    const shutdown = () => {
      process.stdout.write('\n[SERVER] Arret en cours...\n');
      closeDatabase();
      server.close(() => {
        process.stdout.write('[SERVER] Arrete proprement\n');
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

  } catch (err) {
    process.stderr.write('[ERROR] Echec du demarrage: ' + err.message + '\n');
    process.stderr.write(err.stack + '\n');
    process.exit(1);
  }
}

start();

module.exports = app;
