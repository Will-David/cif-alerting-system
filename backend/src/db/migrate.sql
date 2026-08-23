-- =====================================================
-- CIF Alerting System - Migration PostgreSQL
-- Base de donnees pour Supabase
-- =====================================================

-- Table clients
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  date_of_birth TEXT,
  national_id TEXT UNIQUE,
  phone TEXT,
  address TEXT,
  account_numbers TEXT NOT NULL DEFAULT '[]',
  is_pep BOOLEAN NOT NULL DEFAULT FALSE,
  pep_function TEXT,
  risk_level TEXT NOT NULL DEFAULT 'low',
  risk_score INTEGER NOT NULL DEFAULT 0,
  total_balance INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text,
  updated_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text
);

CREATE INDEX IF NOT EXISTS idx_clients_risk ON clients(risk_level);
CREATE INDEX IF NOT EXISTS idx_clients_pep ON clients(is_pep);
CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(last_name, first_name);

-- Table transactions
CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  account_number TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('deposit', 'withdrawal', 'transfer')),
  amount INTEGER NOT NULL CHECK(amount > 0),
  currency TEXT NOT NULL DEFAULT 'FCFA',
  date TEXT NOT NULL,
  branch TEXT,
  description TEXT,
  is_suspicious BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text
);

CREATE INDEX IF NOT EXISTS idx_transactions_client ON transactions(client_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_amount ON transactions(amount);
CREATE INDEX IF NOT EXISTS idx_transactions_suspicious ON transactions(is_suspicious);

-- Table alerts
CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  transaction_id TEXT REFERENCES transactions(id) ON DELETE SET NULL,
  risk_level TEXT NOT NULL CHECK(risk_level IN ('low', 'medium', 'high')),
  risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  rules_triggered TEXT NOT NULL DEFAULT '[]',
  rules_detail TEXT NOT NULL DEFAULT '[]',
  justification TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK(status IN ('pending', 'confirmed', 'rejected', 'filed')),
  notes TEXT,
  reviewed_at TEXT,
  reviewed_by TEXT,
  created_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text,
  updated_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text
);

CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);
CREATE INDEX IF NOT EXISTS idx_alerts_risk ON alerts(risk_level);
CREATE INDEX IF NOT EXISTS idx_alerts_client ON alerts(client_id);
CREATE INDEX IF NOT EXISTS idx_alerts_created ON alerts(created_at DESC);

-- Table declarations
CREATE TABLE IF NOT EXISTS declarations (
  id TEXT PRIMARY KEY,
  alert_id TEXT NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'central',
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK(status IN ('draft', 'ready', 'submitted')),
  submitted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text,
  updated_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text
);

CREATE INDEX IF NOT EXISTS idx_declarations_status ON declarations(status);
CREATE INDEX IF NOT EXISTS idx_declarations_alert ON declarations(alert_id);

-- Table sanctions
CREATE TABLE IF NOT EXISTS sanctions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  aliases TEXT,
  type TEXT NOT NULL DEFAULT 'person',
  country TEXT,
  list_source TEXT NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  added_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text,
  updated_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text
);

CREATE INDEX IF NOT EXISTS idx_sanctions_name ON sanctions(name);
CREATE INDEX IF NOT EXISTS idx_sanctions_status ON sanctions(status);
CREATE INDEX IF NOT EXISTS idx_sanctions_type ON sanctions(type);

-- Table rules_config
CREATE TABLE IF NOT EXISTS rules_config (
  id TEXT PRIMARY KEY,
  rule_name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  weight INTEGER NOT NULL DEFAULT 10,
  threshold_value INTEGER,
  threshold_period_hours INTEGER,
  config TEXT,
  created_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text,
  updated_at TEXT NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')::text
);
