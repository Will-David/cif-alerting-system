/**
 * Moteur de regles de detection -- CIF Alerting System.
 *
 * Implemente les 6 regles de detection documentees dans docs/RULES.md :
 *   1. unusual_amount   -- Montant inhabituel
 *   2. structuring      -- Fractionnement
 *   3. velocity         -- Frequence anormale
 *   4. sanctions_match  -- Match liste de sanctions
 *   5. pep_flag         -- Client PPE
 *   6. cumulative_balance -- Solde global cumule
 *
 * Chaque regle retourne { triggered: boolean, score: number, detail: object }.
 *
 * Utilisation :
 *   const rules = require('./services/rules');
 *   const results = await rules.evaluateAll(transaction, client, context);
 */

const config = require('../config');
const { all, get } = require('../db');
const matching = require('./matching');

/**
 * Charge les parametres d'une regle depuis rules_config.json.
 */
function getRuleConfig(ruleName) {
  const rule = config.rules.find((r) => r.name === ruleName);
  if (!rule) {
    throw new Error(`Regle inconnue : ${ruleName}`);
  }
  return rule;
}

// ===============================================================
// Regle 1 : Montant inhabituel
// ===============================================================

async function checkUnusualAmount(transaction, client, context = {}) {
  const rule = getRuleConfig('unusual_amount');
  if (!rule.enabled) return { triggered: false, score: 0, detail: null };

  if (!['deposit', 'withdrawal'].includes(transaction.type)) {
    return { triggered: false, score: 0, detail: null };
  }

  const historyDays = context.periodDays || rule.params.history_days || 90;
  const avgRow = await get(`
    SELECT AVG(amount) as avg_amount
    FROM transactions
    WHERE client_id = ?
      AND type = ?
      AND date >= datetime('now', ? || ' days')
  `, [transaction.client_id, transaction.type, `-${historyDays}`]);

  const avgAmount = context.averageAmount || (avgRow && avgRow.avg_amount ? avgRow.avg_amount : 0);

  if (avgAmount === 0) {
    return { triggered: false, score: 0, detail: null };
  }

  const multiplier = rule.params.multiplier || 3.0;
  const absoluteThreshold = rule.params.absolute_threshold || 100000;

  const isAboveMultiplier = transaction.amount > avgAmount * multiplier;
  const isAboveAbsolute = transaction.amount > absoluteThreshold;

  if (isAboveMultiplier && isAboveAbsolute) {
    const timesAbove = Math.round((transaction.amount / avgAmount) * 10) / 10;
    return {
      triggered: true,
      score: rule.weight,
      detail: {
        rule: 'unusual_amount',
        score: rule.weight,
        description: `Transaction de ${transaction.amount.toLocaleString('fr-FR')} FCFA, soit ${timesAbove} fois superieure a la moyenne de ${Math.round(avgAmount).toLocaleString('fr-FR')} FCFA sur les ${historyDays} derniers jours`,
        amount: transaction.amount,
        avg_amount: Math.round(avgAmount),
        multiplier: timesAbove,
      },
    };
  }

  return { triggered: false, score: 0, detail: null };
}

// ===============================================================
// Regle 2 : Structuring (fractionnement)
// ===============================================================

async function checkStructuring(transaction, client, context = {}) {
  const rule = getRuleConfig('structuring');
  if (!rule.enabled) return { triggered: false, score: 0, detail: null };

  if (transaction.type !== 'deposit') {
    return { triggered: false, score: 0, detail: null };
  }

  const periodHours = rule.params.period_hours || 24;
  const minTransactions = rule.params.min_transactions || 3;
  const cumulativeThreshold = rule.params.cumulative_threshold || 400000;
  const declarationThreshold = rule.params.declaration_threshold || 500000;

  let adjustedCumulative = cumulativeThreshold;
  let adjustedDeclaration = declarationThreshold;
  if (client.is_pep) {
    const pepReduction = config.rules.find(r => r.name === 'pep_flag')?.params?.threshold_reduction || 0.7;
    adjustedCumulative = Math.round(cumulativeThreshold * pepReduction);
    adjustedDeclaration = Math.round(declarationThreshold * pepReduction);
  }

  const txDate = transaction.date || new Date().toISOString();
  const nearbyTransactions = await all(`
    SELECT id, amount, branch, date
    FROM transactions
    WHERE client_id = ?
      AND type = 'deposit'
      AND date BETWEEN datetime(?, ? || ' hours') AND datetime(?, '+' || ? || ' hours')
    ORDER BY date ASC
  `, [client.id, txDate, `-${periodHours}`, txDate, periodHours]);

  const allTransactions = [...nearbyTransactions];
  if (!nearbyTransactions.find(t => t.id === transaction.id)) {
    allTransactions.push({
      id: transaction.id,
      amount: transaction.amount,
      branch: transaction.branch,
      date: txDate,
    });
  }

  const underThreshold = allTransactions.filter((t) => t.amount < adjustedDeclaration);

  if (underThreshold.length < minTransactions) {
    return { triggered: false, score: 0, detail: null };
  }

  const totalCumul = underThreshold.reduce((sum, t) => sum + t.amount, 0);
  if (totalCumul < adjustedCumulative) {
    return { triggered: false, score: 0, detail: null };
  }

  const branches = [...new Set(underThreshold.map((t) => t.branch).filter(Boolean))];
  const multiAgency = branches.length > 1;

  const scoreMultiplier = multiAgency ? 1.2 : 1;
  const finalScore = Math.min(Math.round(rule.weight * scoreMultiplier), 100);

  return {
    triggered: true,
    score: finalScore,
    detail: {
      rule: 'structuring',
      score: finalScore,
      description: `${underThreshold.length} depots de ${underThreshold[0].amount.toLocaleString('fr-FR')} FCFA en ${periodHours}h${multiAgency ? ` dans ${branches.length} agences differentes` : ''}, totalisant ${totalCumul.toLocaleString('fr-FR')} FCFA`,
      nb_transactions: underThreshold.length,
      total_cumul: totalCumul,
      multi_agency: multiAgency,
      branches: branches,
    },
  };
}

// ===============================================================
// Regle 3 : Velo cite anormale
// ===============================================================

async function checkVelocity(transaction, client, context = {}) {
  const rule = getRuleConfig('velocity');
  if (!rule.enabled) return { triggered: false, score: 0, detail: null };

  const periodDays = rule.params.period_days || 7;
  const multiplier = rule.params.multiplier || 3.0;
  const absoluteMin = rule.params.absolute_min || 10;

  const periodRow = await get(`
    SELECT COUNT(*) as count
    FROM transactions
    WHERE client_id = ?
      AND date >= datetime('now', ? || ' days')
  `, [client.id, `-${periodDays}`]);

  const periodCount = (periodRow && periodRow.count) || 0;

  const historyRow = await get(`
    SELECT COUNT(*) as count
    FROM transactions
    WHERE client_id = ?
      AND date >= datetime('now', '-90 days')
  `, [client.id]);

  const historyCount = (historyRow && historyRow.count) || 0;
  const avgPerWeek = (historyCount / 90) * periodDays;

  if (avgPerWeek === 0 && periodCount < absoluteMin) {
    return { triggered: false, score: 0, detail: null };
  }

  const isAboveMultiplier = avgPerWeek > 0 ? periodCount > avgPerWeek * multiplier : false;
  const isAboveAbsolute = periodCount >= absoluteMin;

  if (isAboveMultiplier || (isAboveAbsolute && avgPerWeek === 0)) {
    const timesAbove = avgPerWeek > 0 ? Math.round((periodCount / avgPerWeek) * 10) / 10 : periodCount;
    return {
      triggered: true,
      score: rule.weight,
      detail: {
        rule: 'velocity',
        score: rule.weight,
        description: `${periodCount} transactions en ${periodDays} jours, soit ${timesAbove} fois la frequence habituelle de ${Math.round(avgPerWeek)} transactions/${periodDays}j`,
        period_count: periodCount,
        avg_frequency: Math.round(avgPerWeek * 10) / 10,
        period_days: periodDays,
      },
    };
  }

  return { triggered: false, score: 0, detail: null };
}

// ===============================================================
// Regle 4 : Matching sanctions
// ===============================================================

async function checkSanctionsMatch(transaction, client, context = {}) {
  const rule = getRuleConfig('sanctions_match');
  if (!rule.enabled) return { triggered: false, score: 0, detail: null };

  const threshold = rule.params.similarity_threshold || 0.80;
  const sanctionsList = context.sanctionsList || await all('SELECT * FROM sanctions WHERE status = ? AND type = ?', ['active', 'person']);

  const fullName = `${client.first_name} ${client.last_name}`;
  const result = matching.checkClient(fullName, sanctionsList, threshold);

  if (result.has_match && result.matches.length > 0) {
    const bestMatch = result.matches[0];
    return {
      triggered: true,
      score: rule.weight,
      detail: {
        rule: 'sanctions_match',
        score: rule.weight,
        description: `Nom similaire a "${bestMatch.name}" sur la liste ${bestMatch.list_source} (${Math.round(bestMatch.similarity_score * 100)}%) - ${bestMatch.reason || 'Raison non precisee'}`,
        sanction_id: bestMatch.sanction_id,
        sanction_name: bestMatch.name,
        similarity_score: bestMatch.similarity_score,
        list_source: bestMatch.list_source,
        algorithm_scores: bestMatch.algorithm_scores,
      },
    };
  }

  return { triggered: false, score: 0, detail: null };
}

// ===============================================================
// Regle 5 : Client PPE
// ===============================================================

function checkPEPFlag(transaction, client, context = {}) {
  const rule = getRuleConfig('pep_flag');
  if (!rule.enabled) return { triggered: false, score: 0, detail: null };

  if (client.is_pep) {
    return {
      triggered: true,
      score: rule.weight,
      detail: {
        rule: 'pep_flag',
        score: rule.weight,
        description: `Client identifie comme PPE - Fonction : ${client.pep_function || 'Non precisee'}`,
        is_pep: true,
        pep_function: client.pep_function,
      },
    };
  }

  return { triggered: false, score: 0, detail: null };
}

// ===============================================================
// Regle 6 : Solde global cumule
// ===============================================================

async function checkCumulativeBalance(transaction, client, context = {}) {
  const rule = getRuleConfig('cumulative_balance');
  if (!rule.enabled) return { triggered: false, score: 0, detail: null };

  const balanceThreshold = rule.params.balance_threshold || 5000000;
  const movementThreshold = rule.params.movement_threshold || 2000000;

  const balance = client.total_balance || 0;

  if (balance > balanceThreshold) {
    const accounts = JSON.parse(client.account_numbers || '[]');
    return {
      triggered: true,
      score: rule.weight,
      detail: {
        rule: 'cumulative_balance',
        score: rule.weight,
        description: `${accounts.length} comptes avec un solde global de ${balance.toLocaleString('fr-FR')} FCFA`,
        total_balance: balance,
        nb_accounts: accounts.length,
        threshold: balanceThreshold,
      },
    };
  }

  const movementRow = await get(`
    SELECT SUM(amount) as total
    FROM transactions
    WHERE client_id = ?
      AND date >= datetime('now', '-30 days')
  `, [client.id]);

  const monthlyMovements = (movementRow && movementRow.total) || 0;

  if (monthlyMovements > movementThreshold) {
    return {
      triggered: true,
      score: rule.weight,
      detail: {
        rule: 'cumulative_balance',
        score: rule.weight,
        description: `Mouvements de ${monthlyMovements.toLocaleString('fr-FR')} FCFA sur les 30 derniers jours`,
        monthly_movements: monthlyMovements,
        threshold: movementThreshold,
      },
    };
  }

  return { triggered: false, score: 0, detail: null };
}

// ===============================================================
// Evaluation globale
// ===============================================================

async function evaluateAll(transaction, client, context = {}) {
  let score = 0;
  const rulesTriggered = [];
  const rulesDetail = [];

  const r1 = await checkUnusualAmount(transaction, client, context);
  if (r1.triggered) {
    score += r1.score;
    rulesTriggered.push('unusual_amount');
    rulesDetail.push(r1.detail);
  }

  const r2 = await checkStructuring(transaction, client, context);
  if (r2.triggered) {
    score += r2.score;
    rulesTriggered.push('structuring');
    rulesDetail.push(r2.detail);
  }

  const r3 = await checkVelocity(transaction, client, context);
  if (r3.triggered) {
    score += r3.score;
    rulesTriggered.push('velocity');
    rulesDetail.push(r3.detail);
  }

  const r4 = await checkSanctionsMatch(transaction, client, context);
  if (r4.triggered) {
    score += r4.score;
    rulesTriggered.push('sanctions_match');
    rulesDetail.push(r4.detail);
  }

  const r5 = checkPEPFlag(transaction, client, context);
  if (r5.triggered) {
    score += r5.score;
    rulesTriggered.push('pep_flag');
    rulesDetail.push(r5.detail);
  }

  const r6 = await checkCumulativeBalance(transaction, client, context);
  if (r6.triggered) {
    score += r6.score;
    rulesTriggered.push('cumulative_balance');
    rulesDetail.push(r6.detail);
  }

  score = Math.min(score, 100);
  const riskLevel = getRiskLevel(score);

  return {
    score,
    riskLevel,
    rulesTriggered,
    rulesDetail,
  };
}

function getRiskLevel(score) {
  if (score <= 20) return 'low';
  if (score <= 60) return 'medium';
  return 'high';
}

module.exports = {
  getRuleConfig,
  checkUnusualAmount,
  checkStructuring,
  checkVelocity,
  checkSanctionsMatch,
  checkPEPFlag,
  checkCumulativeBalance,
  evaluateAll,
  getRiskLevel,
};
