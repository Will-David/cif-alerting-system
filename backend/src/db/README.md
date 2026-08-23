# DB

## Fichiers

### index.js

Module de base de donnees SQLite via `sql.js` (WebAssembly/ASM).

**Initialisation :**
```javascript
const { initDatabase } = require('./db');
await initDatabase(); // Charge la DB ou en cree une nouvelle
```

**Fonctions exportees :**

| Fonction | Description |
|----------|-------------|
| `initDatabase()` | Initialise la DB et cree le schema. A appeler au demarrage. |
| `all(sql, params)` | SELECT -- retourne toutes les lignes |
| `get(sql, params)` | SELECT -- retourne la premiere ligne ou null |
| `run(sql, params)` | INSERT/UPDATE/DELETE -- sauvegarde debounce |
| `exec(sql)` | Execute du SQL brut -- sauvegarde immediate |
| `saveDatabaseImmediate()` | Sauvegarde sur disque sans debounce |
| `closeDatabase()` | Ferme la DB et sauvegarde |
| `isConnected()` | Retourne true si la DB est initialisee |

**Sauvegarde :**
- `run()` debouche les ecritures (100ms) pour grouper les INSERT
- `saveDatabaseImmediate()` pour les sauvegardes critiques
- `closeDatabase()` sauvegarde avant de fermer

**Schema :** 6 tables (clients, transactions, alerts, declarations, sanctions, rules_config). Voir `docs/DATABASE.md`.
