# Config

## Fichiers

### index.js

Charge la configuration depuis deux sources :

1. **`.env`** (via dotenv) -- Variables d'environnement :
   - `PORT` (defaut: 3001)
   - `NODE_ENV` (defaut: development)
   - `DB_PATH` (defaut: `backend/data/data.db`)
   - `SANCTIONS_API_URL` (optionnel)
   - `SANCTIONS_API_KEY` (optionnel)
   - `LOG_LEVEL` (defaut: info)

2. **`data/rules_config.json`** -- Configuration des 6 regles de detection :
   - Poids de chaque regle
   - Seuils configurables
   - Niveaux de scoring (low/medium/high)

**Export :**
```javascript
const config = require('./config');
config.PORT          // 3001
config.NODE_ENV      // 'development'
config.DB_PATH       // chemin vers data.db
config.rules         // tableau des 6 regles
config.scoring       // niveaux de scoring
config.paths.root    // racine du projet
```
