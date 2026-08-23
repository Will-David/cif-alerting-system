/**
 * Configuration centrale du backend.
 *
 * Charge les variables d'environnement depuis .env (via dotenv)
 * et le fichier de configuration des regles depuis data/rules_config.json.
 *
 * Utilisation :
 *   const config = require('./config');
 *   console.log(config.PORT);
 *   console.log(config.rules); // tableau des 6 regles
 */

const path = require('path');
const dotenv = require('dotenv');

// Charger .env depuis la racine du dossier backend/
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Charger rules_config.json depuis la racine du projet
const rulesConfig = require('../../../data/rules_config.json');

const config = {
  // Serveur
  PORT: parseInt(process.env.PORT, 10) || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',

  // Base de donnees
  DATABASE_URL: process.env.DATABASE_URL || '',
  DB_PATH: process.env.DB_PATH || path.resolve(__dirname, '../../data/data.db'),

  // Sanctions API (optionnel)
  SANCTIONS_API_URL: process.env.SANCTIONS_API_URL || '',
  SANCTIONS_API_KEY: process.env.SANCTIONS_API_KEY || '',

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',

  // Regles de detection
  rules: rulesConfig.rules,

  // Scoring
  scoring: rulesConfig.scoring,

  // Chemins utiles
  paths: {
    root: path.resolve(__dirname, '../../../'),
    backend: path.resolve(__dirname, '../..'),
    data: path.resolve(__dirname, '../../../data'),
  },
};

module.exports = config;
