# Base de donnees -- CIF Alerting System

## 1. Choix technologique : SQLite

**Pourquoi SQLite ?**
- **Offline-first** : Pas besoin de serveur de base de donnees separe
- **Fichier unique** : Toute la DB est dans un seul fichier `data.db`
- **Performant** : Suffisant pour une IMF avec quelques milliers de clients
- **Portable** : Le fichier peut etre copie/backuppe facilement
- **Zero config** : Pas d'installation de serveur DB

**Limites pour le MVP :** Pas de concurrence d'ecriture elevee (un seul utilisateur a la fois - acceptable pour le compliance officer).

## 2. Schema de la base de donnees

### Table `clients`
```sql
CREATE TABLE clients (
    id TEXT PRIMARY KEY,                          -- UUID
    first_name TEXT NOT NULL,                     -- Prenom
    last_name TEXT NOT NULL,                      -- Nom de famille
    date_of_birth TEXT,                           -- ISO 8601 date
    national_id TEXT UNIQUE,                      -- Numero national d'identification
    phone TEXT,                                   -- Telephone
    address TEXT,                                 -- Adresse complete
    account_numbers TEXT NOT NULL,                -- JSON array des numeros de compte
    is_pep INTEGER NOT NULL DEFAULT 0,            -- PPE (0/1)
    pep_function TEXT,                            -- Fonction publique si PPE
    risk_level TEXT NOT NULL DEFAULT 'low',       -- low/medium/high
    risk_score INTEGER NOT NULL DEFAULT 0,        -- Score 0-100
    total_balance INTEGER NOT NULL DEFAULT 0,     -- Solde total (tous comptes)
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_clients_risk ON clients(risk_level);
CREATE INDEX idx_clients_pep ON clients(is_pep);
CREATE INDEX idx_clients_name ON clients(last_name, first_name);
```

### Table `transactions`
```sql
CREATE TABLE transactions (
    id TEXT PRIMARY KEY,                          -- UUID
    client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    account_number TEXT NOT NULL,                 -- Numero de compte concerne
    type TEXT NOT NULL CHECK(type IN ('deposit', 'withdrawal', 'transfer')),
    amount INTEGER NOT NULL CHECK(amount > 0),    -- Montant en FCFA (entier)
    currency TEXT NOT NULL DEFAULT 'FCFA',
    date TEXT NOT NULL,                           -- ISO 8601 datetime
    branch TEXT,                                  -- Agence
    description TEXT,                             -- Description libre
    is_suspicious INTEGER NOT NULL DEFAULT 0,     -- Flag apres analyse
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_transactions_client ON transactions(client_id);
CREATE INDEX idx_transactions_date ON transactions(date);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_amount ON transactions(amount);
CREATE INDEX idx_transactions_suspicious ON transactions(is_suspicious);
```

### Table `alerts`
```sql
CREATE TABLE alerts (
    id TEXT PRIMARY KEY,                          -- UUID
    client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    transaction_id TEXT REFERENCES transactions(id) ON DELETE SET NULL,
    risk_level TEXT NOT NULL CHECK(risk_level IN ('low', 'medium', 'high')),
    risk_score INTEGER NOT NULL CHECK(risk_score BETWEEN 0 AND 100),
    rules_triggered TEXT NOT NULL,                -- JSON array des regles declenchees
    rules_detail TEXT NOT NULL,                   -- JSON: [{rule, score, description}]
    justification TEXT NOT NULL,                  -- Texte auto-genere
    status TEXT NOT NULL DEFAULT 'pending'        -- pending/confirmed/rejected/filed
        CHECK(status IN ('pending', 'confirmed', 'rejected', 'filed')),
    notes TEXT,                                   -- Notes du compliance officer
    reviewed_at TEXT,                             -- Date de decision
    reviewed_by TEXT,                             -- Qui a decide
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_alerts_status ON alerts(status);
CREATE INDEX idx_alerts_risk ON alerts(risk_level);
CREATE INDEX idx_alerts_client ON alerts(client_id);
CREATE INDEX idx_alerts_created ON alerts(created_at DESC);
```

### Table `declarations`
```sql
CREATE TABLE declarations (
    id TEXT PRIMARY KEY,                          -- UUID
    alert_id TEXT NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
    client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    content TEXT NOT NULL,                        -- Contenu edite de la declaration
    format TEXT NOT NULL DEFAULT 'central',       -- Format CENTIF
    status TEXT NOT NULL DEFAULT 'draft'          -- draft/ready/submitted
        CHECK(status IN ('draft', 'ready', 'submitted')),
    submitted_at TEXT,                            -- Date d'envoi a la CENTIF
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_declarations_status ON declarations(status);
CREATE INDEX idx_declarations_alert ON declarations(alert_id);
```

### Table `sanctions`
```sql
CREATE TABLE sanctions (
    id TEXT PRIMARY KEY,                          -- UUID
    name TEXT NOT NULL,                           -- Nom exact sur la liste
    aliases TEXT,                                 -- JSON array des alias/variantes
    type TEXT NOT NULL DEFAULT 'person',          -- person/entity
    country TEXT,                                 -- Pays d'origine
    list_source TEXT NOT NULL,                    -- GIABA, ONU, etc.
    reason TEXT,                                  -- Raison de la sanction
    status TEXT NOT NULL DEFAULT 'active',        -- active/inactive
    added_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_sanctions_name ON sanctions(name);
CREATE INDEX idx_sanctions_status ON sanctions(status);
CREATE INDEX idx_sanctions_type ON sanctions(type);
```

### Table `rules_config`
```sql
CREATE TABLE rules_config (
    id TEXT PRIMARY KEY,
    rule_name TEXT NOT NULL UNIQUE,               -- Identifiant de la regle
    description TEXT NOT NULL,                    -- Description lisible
    is_active INTEGER NOT NULL DEFAULT 1,         -- Active/desactive
    weight INTEGER NOT NULL DEFAULT 10,           -- Poids dans le scoring
    threshold_value INTEGER,                      -- Seuil configurable (montant)
    threshold_period_hours INTEGER,               -- Periode (en heures)
    config TEXT,                                  -- JSON config supplementaire
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

## 3. Relations entre tables

```
+----------+       +--------------+       +----------+
| clients  |<------| transactions |       |sanctions |
|          |       |              |       |          |
| 1    N   |       |   N      1   |       |   1   N  |
+----+-----+       +------+-------+       +----------+
     |                    |
     |         +----------+----------+
     |         |                     |
     v         v                     |
+----------+   +-------------+       |
| alerts   |-->|declarations|        |
|          |   |             |       |
|   N  1   |   |  N       1  |       |
+----------+   +-------------+       |
     |                               |
     +-------------------------------+
          (client_id)
```

## 4. Donnees de seed

Le script `backend/src/seed/index.js` peuple la base avec :
- **15 clients** avec des profils varies (risque faible/moyen/eleve, PPE/non-PPE)
- **50 transactions** avec des patterns varies (normaux + suspects)
- **10 entrees de sanctions** avec variantes de noms
- **6 regles** pre-configuees
- **20+ alertes** pre-generees pour demo

## 5. Requetes SQL courantes

### Trouver les clients a risque
```sql
SELECT * FROM clients
WHERE risk_level IN ('medium', 'high')
ORDER BY risk_score DESC;
```

### Transactions suspectes d'un client
```sql
SELECT t.*, a.risk_level, a.justification
FROM transactions t
JOIN alerts a ON t.id = a.transaction_id
WHERE t.client_id = ?
ORDER BY t.date DESC;
```

### Dashboard stats
```sql
SELECT
    COUNT(*) as total_alerts,
    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
    SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
    SUM(CASE WHEN risk_level = 'high' THEN 1 ELSE 0 END) as high_risk
FROM alerts;
```

### Detection structuring (meme client, meme jour, meme agence)
```sql
SELECT client_id, branch, DATE(date) as day,
       COUNT(*) as nb_transactions, SUM(amount) as total
FROM transactions
WHERE type = 'deposit'
GROUP BY client_id, branch, DATE(date)
HAVING nb_transactions >= 3 AND total > 400000;
```

## 6. Migration et rollback

Le systeme utilise des migrations :
```bash
# Creer une migration
npx knex migrate:make migration_name

# Executer les migrations
npx knex migrate:latest

# Rollback
npx knex migrate:rollback
```

## 7. Backup

```bash
# Copier le fichier SQLite
cp backend/data/data.db backups/data_$(date +%Y%m%d).db
```
