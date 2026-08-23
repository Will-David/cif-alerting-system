/**
 * Seed -- CIF Alerting System.
 *
 * Peuple la base de donnees avec des donnees synthetiques chargees
 * depuis les fichiers JSON dans data/.
 *
 * Fichiers sources :
 *   - data/clients.json        15 clients
 *   - data/transactions.json   63 transactions
 *   - data/sanctions.json      10 sanctions
 *   - data/rules_config.json   6 regles
 *
 * Utilisation :
 *   npm run seed
 */

const { v4: uuidv4 } = require('uuid');
const path = require('path');
const db = require('../db');
const rules = require('../services/rules');
const justification = require('../services/justification');

// ===============================================================
// Chargement des donnees depuis les fichiers JSON
// ===============================================================

const DATA_DIR = path.resolve(__dirname, '../../../data');

const clients = require(path.join(DATA_DIR, 'clients.json')).clients;
const transactions = require(path.join(DATA_DIR, 'transactions.json')).transactions;
const sanctionsData = require(path.join(DATA_DIR, 'sanctions.json')).sanctions;
const rulesConfig = require(path.join(DATA_DIR, 'rules_config.json'));

// ===============================================================
// Mapping des profils de risque
// ===============================================================

/**
 * Convertit un risk_profile en risk_level initial.
 */
function getInitialRiskLevel(profile) {
  switch (profile) {
    case 'structuring':
    case 'velocity':
    case 'sanctions_match':
    case 'cumulative_balance':
    case 'pep':
    case 'pep_high':
    case 'unusual_amount':
    case 'velocity_high':
    case 'pep_structuring':
    case 'structuring_small':
      return 'low'; // Sera recalcule par le moteur de detection
    default:
      return 'low';
  }
}

// ===============================================================
// Script principal
// ===============================================================

/**
 * Execute le seed complet.
 */
async function seed() {
  console.log('=== Debut du seed ===\n');

  // Initialiser la base
  const { initDatabase } = require('../db');
  await initDatabase();
  console.log('[OK] Base de donnees initialisee');

  // Vider les tables existantes
  db.run('DELETE FROM declarations');
  db.run('DELETE FROM alerts');
  db.run('DELETE FROM transactions');
  db.run('DELETE FROM clients');
  db.run('DELETE FROM sanctions');
  db.run('DELETE FROM rules_config');
  console.log('[OK] Tables videes');

  // ---- Inserer les clients ----
  for (const client of clients) {
    db.run(`
      INSERT INTO clients (id, first_name, last_name, date_of_birth, national_id, phone, address, account_numbers, is_pep, pep_function, risk_level, risk_score, total_balance, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `, [
      client.id,
      client.first_name,
      client.last_name,
      client.date_of_birth || null,
      client.national_id || null,
      client.phone || null,
      client.address || null,
      JSON.stringify(client.account_numbers || []),
      client.is_pep ? 1 : 0,
      client.pep_function || null,
      getInitialRiskLevel(client.risk_profile),
      0,
      client.total_balance || 0,
    ]);
  }
  console.log(`[OK] ${clients.length} clients inseres`);

  // ---- Inserer les transactions ----
  for (const tx of transactions) {
    db.run(`
      INSERT INTO transactions (id, client_id, account_number, type, amount, currency, date, branch, description, is_suspicious, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))
    `, [
      tx.id,
      tx.client_id,
      tx.account_number,
      tx.type,
      tx.amount,
      tx.currency || 'FCFA',
      tx.date,
      tx.branch || null,
      tx.description || null,
    ]);
  }
  console.log(`[OK] ${transactions.length} transactions inserees`);

  // ---- Inserer les sanctions ----
  for (const sanction of sanctionsData) {
    db.run(`
      INSERT INTO sanctions (id, name, aliases, type, country, list_source, reason, status, added_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `, [
      sanction.id,
      sanction.name,
      JSON.stringify(sanction.aliases || []),
      sanction.type || 'person',
      sanction.country || null,
      sanction.list_source,
      sanction.reason || null,
      sanction.status || 'active',
    ]);
  }
  console.log(`[OK] ${sanctionsData.length} sanctions inserees`);

  // ---- Inserer les regles ----
  for (const rule of rulesConfig.rules) {
    db.run(`
      INSERT INTO rules_config (id, rule_name, description, is_active, weight, threshold_value, threshold_period_hours, config, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `, [
      uuidv4(),
      rule.name,
      rule.description,
      rule.enabled ? 1 : 0,
      rule.weight,
      null,
      null,
      JSON.stringify(rule.params),
    ]);
  }
  console.log(`[OK] ${rulesConfig.rules.length} regles inserees`);

  // ---- Generer les alertes via le moteur de detection ----
  const sanctionsList = db.all('SELECT * FROM sanctions WHERE status = ?', ['active']);
  let alertCount = 0;
  const alertSummary = {};

  for (const txData of transactions) {
    const client = db.get('SELECT * FROM clients WHERE id = ?', [txData.client_id]);
    if (!client) continue;

    const txRow = db.get(
      'SELECT * FROM transactions WHERE id = ?',
      [txData.id]
    );
    if (!txRow) continue;

    const formattedClient = {
      id: client.id,
      first_name: client.first_name,
      last_name: client.last_name,
      is_pep: client.is_pep === 1,
      pep_function: client.pep_function,
      total_balance: client.total_balance,
      account_numbers: client.account_numbers,
    };

    const formattedTx = {
      id: txRow.id,
      client_id: txRow.client_id,
      type: txRow.type,
      amount: txRow.amount,
      date: txRow.date,
      branch: txRow.branch,
      account_number: txRow.account_number,
    };

    const result = rules.evaluateAll(formattedTx, formattedClient, { sanctionsList });

    if (result.rulesTriggered.length > 0) {
      const alertText = justification.generateAlertText(formattedClient, result.rulesDetail);

      db.run(`
        INSERT INTO alerts (id, client_id, transaction_id, risk_level, risk_score, rules_triggered, rules_detail, justification, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', datetime('now'), datetime('now'))
      `, [
        uuidv4(),
        formattedClient.id,
        formattedTx.id,
        result.riskLevel,
        result.score,
        JSON.stringify(result.rulesTriggered),
        JSON.stringify(result.rulesDetail),
        alertText,
      ]);

      // Marquer la transaction comme suspecte
      db.run('UPDATE transactions SET is_suspicious = 1 WHERE id = ?', [formattedTx.id]);

      // Mettre a jour le score du client
      db.run(
        'UPDATE clients SET risk_level = ?, risk_score = ?, updated_at = datetime(\'now\') WHERE id = ?',
        [result.riskLevel, result.score, formattedClient.id]
      );

      // Compter par regle
      for (const rule of result.rulesTriggered) {
        alertSummary[rule] = (alertSummary[rule] || 0) + 1;
      }

      alertCount++;
    }
  }

  console.log(`[OK] ${alertCount} alertes generees automatiquement`);
  console.log('    Repartition par regle :', alertSummary);

  // ---- Recalculer le score de risque de chaque client ----
  // Le score du client est le MAX de tous ses alertes actives
  const allClients = db.all('SELECT id FROM clients', []);
  let updatedCount = 0;

  for (const c of allClients) {
    const maxAlert = db.get(
      `SELECT MAX(risk_score) as max_score, risk_level
       FROM alerts WHERE client_id = ?
       GROUP BY client_id`,
      [c.id]
    );

    if (maxAlert && maxAlert.max_score > 0) {
      db.run(
        `UPDATE clients SET risk_level = ?, risk_score = ?, updated_at = datetime('now') WHERE id = ?`,
        [maxAlert.risk_level, maxAlert.max_score, c.id]
      );
      updatedCount++;
    }
  }

  console.log(`[OK] ${updatedCount} scores clients recalcules`);

  // ---- Sauvegarder ----
  db.saveDatabaseImmediate();
  console.log('[OK] Base sauvegardee sur disque');

  // ---- Resume ----
  const stats = {
    clients: db.get('SELECT COUNT(*) as count FROM clients').count,
    transactions: db.get('SELECT COUNT(*) as count FROM transactions').count,
    sanctions: db.get('SELECT COUNT(*) as count FROM sanctions').count,
    rules: db.get('SELECT COUNT(*) as count FROM rules_config').count,
    alerts: db.get('SELECT COUNT(*) as count FROM alerts').count,
    high_risk: db.get('SELECT COUNT(*) as count FROM clients WHERE risk_level = ?', ['high']).count,
    medium_risk: db.get('SELECT COUNT(*) as count FROM clients WHERE risk_level = ?', ['medium']).count,
  };

  console.log('\n=== Resume ===');
  console.log(`  Clients      : ${stats.clients}`);
  console.log(`  Transactions : ${stats.transactions}`);
  console.log(`  Sanctions    : ${stats.sanctions}`);
  console.log(`  Regles       : ${stats.rules}`);
  console.log(`  Alertes      : ${stats.alerts}`);
  console.log(`  Risque eleve : ${stats.high_risk} clients`);
  console.log(`  Risque moyen : ${stats.medium_risk} clients`);
  console.log('\n=== Seed termine avec succes ===');
}

// Executer si lance directement
if (require.main === module) {
  seed().catch((err) => {
    console.error('Erreur lors du seed:', err);
    process.exit(1);
  });
}

module.exports = { seed };
