/**
 * Dashboard Controller -- CIF Alerting System.
 *
 * Endpoint GET /api/dashboard :
 *   Retourne les statistiques globales et les alertes recentes.
 */

const { get, all } = require('../db');

/**
 * GET /api/dashboard
 */
async function dashboard(req, res) {
  const clientsRow = await get('SELECT COUNT(*) as count FROM clients', []);
  const transactionsRow = await get('SELECT COUNT(*) as count FROM transactions', []);

  const alertsSummary = await get(`
    SELECT
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
      SUM(CASE WHEN risk_level = 'high' THEN 1 ELSE 0 END) as high_risk
    FROM alerts
  `, []);

  const riskDist = await get(`
    SELECT
      SUM(CASE WHEN risk_level = 'low' THEN 1 ELSE 0 END) as low,
      SUM(CASE WHEN risk_level = 'medium' THEN 1 ELSE 0 END) as medium,
      SUM(CASE WHEN risk_level = 'high' THEN 1 ELSE 0 END) as high
    FROM clients
  `, []);

  const recentAlerts = await all(`
    SELECT a.*, c.first_name || ' ' || c.last_name as client_name
    FROM alerts a
    LEFT JOIN clients c ON a.client_id = c.id
    ORDER BY a.created_at DESC
    LIMIT 5
  `, []);

  const monthlyTx = await get(`
    SELECT COUNT(*) as count FROM transactions
    WHERE date >= datetime('now', '-30 days')
  `, []);

  const monthlyAlerts = await get(`
    SELECT COUNT(*) as count FROM alerts
    WHERE created_at >= datetime('now', '-30 days')
  `, []);

  const monthlyDeclarations = await get(`
    SELECT COUNT(*) as count FROM declarations
    WHERE created_at >= datetime('now', '-30 days')
  `, []);

  res.json({
    total_clients: clientsRow?.count || 0,
    total_transactions: transactionsRow?.count || 0,
    alerts_summary: {
      pending: alertsSummary?.pending || 0,
      confirmed: alertsSummary?.confirmed || 0,
      high_risk: alertsSummary?.high_risk || 0,
    },
    recent_alerts: recentAlerts.map((row) => ({
      id: row.id,
      client_id: row.client_id,
      client_name: row.client_name,
      risk_level: row.risk_level,
      risk_score: row.risk_score,
      rule_triggered: JSON.parse(row.rules_triggered || '[]')[0] || null,
      status: row.status,
      created_at: row.created_at,
    })),
    risk_distribution: {
      low: riskDist?.low || 0,
      medium: riskDist?.medium || 0,
      high: riskDist?.high || 0,
    },
    monthly_stats: {
      transactions: monthlyTx?.count || 0,
      alerts_generated: monthlyAlerts?.count || 0,
      declarations_filed: monthlyDeclarations?.count || 0,
    },
  });
}

module.exports = { dashboard };
