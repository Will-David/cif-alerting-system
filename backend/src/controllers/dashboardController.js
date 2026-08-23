/**
 * Dashboard Controller -- CIF Alerting System.
 *
 * Endpoint GET /api/dashboard :
 *   Retourne les statistiques globales et les alertes recentes.
 *
 * Utilisation :
 *   router.get('/dashboard', dashboardController.dashboard);
 */

const db = require('../db');

/**
 * GET /api/dashboard
 *
 * Reponse 200 :
 * {
 *   "total_clients": 45,
 *   "total_transactions": 234,
 *   "alerts_summary": { "pending": 12, "confirmed": 8, "high_risk": 5 },
 *   "recent_alerts": [...],
 *   "risk_distribution": { "low": 30, "medium": 10, "high": 5 },
 *   "monthly_stats": { "transactions": 234, "alerts_generated": 23, "declarations_filed": 8 }
 * }
 */
function dashboard(req, res) {
  // Comptage global
  const clientsRow = db.get('SELECT COUNT(*) as count FROM clients', []);
  const transactionsRow = db.get('SELECT COUNT(*) as count FROM transactions', []);

  // Alerts summary
  const alertsSummary = db.get(`
    SELECT
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
      SUM(CASE WHEN risk_level = 'high' THEN 1 ELSE 0 END) as high_risk
    FROM alerts
  `, []);

  // Risk distribution
  const riskDist = db.get(`
    SELECT
      SUM(CASE WHEN risk_level = 'low' THEN 1 ELSE 0 END) as low,
      SUM(CASE WHEN risk_level = 'medium' THEN 1 ELSE 0 END) as medium,
      SUM(CASE WHEN risk_level = 'high' THEN 1 ELSE 0 END) as high
    FROM clients
  `, []);

  // Recent alerts (5 dernieres)
  const recentAlerts = db.all(`
    SELECT a.*, c.first_name || ' ' || c.last_name as client_name
    FROM alerts a
    LEFT JOIN clients c ON a.client_id = c.id
    ORDER BY a.created_at DESC
    LIMIT 5
  `, []);

  // Monthly stats
  const monthlyTx = db.get(`
    SELECT COUNT(*) as count FROM transactions
    WHERE date >= datetime('now', '-30 days')
  `, []);

  const monthlyAlerts = db.get(`
    SELECT COUNT(*) as count FROM alerts
    WHERE created_at >= datetime('now', '-30 days')
  `, []);

  const monthlyDeclarations = db.get(`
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
