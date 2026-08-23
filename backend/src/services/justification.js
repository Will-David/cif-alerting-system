/**
 * Service de generation de justifications -- CIF Alerting System.
 *
 * Genere automatiquement les textes de justification pour les alertes
 * et les declarations CENTIF (Commission Nationale de Lutte contre le
 * Blanchiment des Capitaux et le Financement du Terrorisme).
 *
 * Utilisation :
 *   const justification = require('./services/justification');
 *   const text = justification.generateAlertText(client, rulesDetail);
 *   const declaration = justification.generateDeclaration(client, alert, transaction);
 */

/**
 * Genere le texte de justification d'une alerte.
 *
 * @param {Object} client - { first_name, last_name }
 * @param {Array} rulesDetail - Tableau de { rule, score, description }
 * @returns {string} Texte de justification
 */
function generateAlertText(client, rulesDetail) {
  const fullName = `${client.first_name} ${client.last_name}`;
  const parts = [];

  parts.push(`Le client ${fullName} a presente les anomalies suivantes :`);

  rulesDetail.forEach((detail, index) => {
    parts.push(`${index + 1}. ${detail.description}`);
  });

  return parts.join('\n');
}

/**
 * Genere le contenu d'une declaration CENTIF.
 *
 * @param {Object} client - { first_name, last_name, national_id, phone, address, account_numbers }
 * @param {Object} alert - { risk_level, risk_score, justification, rules_triggered, created_at }
 * @param {Object} transaction - { type, amount, date, branch, description }
 * @returns {string} Contenu de la declaration au format CENTIF
 */
function generateDeclaration(client, alert, transaction) {
  const fullName = `${client.first_name} ${client.last_name}`;
  const accounts = Array.isArray(client.account_numbers)
    ? client.account_numbers
    : JSON.parse(client.account_numbers || '[]');
  const rules = Array.isArray(alert.rules_triggered)
    ? alert.rules_triggered
    : JSON.parse(alert.rules_triggered || '[]');

  const declarationDate = new Date().toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `DECLARATION DE TRANSACTION SUSPECTE

Au titre de l'article 48 de l'Instruction BCEAO n.007 relative a la lutte contre le blanchiment des capitaux et le financement du terrorisme.

Date : ${declarationDate}

================================================================================
1. IDENTIFICATION DE L'IMF
================================================================================

[Nom de l'IMF a completer]

================================================================================
2. IDENTIFICATION DU CLIENT
================================================================================

Nom complet : ${fullName}
Date de naissance : ${client.date_of_birth || 'Non renseignee'}
Identifiant national : ${client.national_id || 'Non renseigne'}
Telephone : ${client.phone || 'Non renseigne'}
Adresse : ${client.address || 'Non renseignee'}
Numeros de compte : ${accounts.length > 0 ? accounts.join(', ') : 'Non renseigne'}
Statut PPE : ${client.is_pep ? 'Oui' : 'Non'}
${client.is_pep ? `Fonction : ${client.pep_function || 'Non precisee'}` : ''}

================================================================================
3. FAITS OBSERVES
================================================================================

Type de transaction : ${getTransactionTypeLabel(transaction.type)}
Montant : ${transaction.amount.toLocaleString('fr-FR')} FCFA
Date : ${new Date(transaction.date).toLocaleDateString('fr-FR')}
Agence : ${transaction.branch || 'Non renseignee'}
Description : ${transaction.description || 'Aucune description'}

================================================================================
4. JUSTIFICATION DE LA SUSPICION
================================================================================

Niveau de risque : ${getRiskLevelLabel(alert.risk_level)} (${alert.risk_score}/100)

Regles declenchees : ${rules.map(r => getRuleLabel(r)).join(', ')}

${alert.justification || 'Analyse automatique par le systeme d\'alerte.'}

================================================================================
5. MESURES PRISES
================================================================================

[Details des mesures internes prises par l'IMF]

================================================================================
6. PIECES JOINTES
================================================================================

- Releves de compte du client
- Fiches de depot / bons de retrait
- [Autres documents pertinents]

================================================================================

DECLARATION SIGNEE PAR :

Nom :
Fonction :
Date :
Signature :`;
}

/**
 * Retourne le libelle FR d'un type de transaction.
 */
function getTransactionTypeLabel(type) {
  const labels = {
    deposit: 'Depot en especes',
    withdrawal: 'Retrait en especes',
    transfer: 'Virement / Transfert',
  };
  return labels[type] || type;
}

/**
 * Retourne le libelle FR d'un niveau de risque.
 */
function getRiskLevelLabel(level) {
  const labels = {
    low: 'Faible',
    medium: 'Moyen',
    high: 'Eleve',
  };
  return labels[level] || level;
}

/**
 * Retourne le libelle FR d'une regle.
 */
function getRuleLabel(rule) {
  const labels = {
    unusual_amount: 'Montant inhabituel',
    structuring: 'Structuring (fractionnement)',
    velocity: 'Velo cite anormale',
    sanctions_match: 'Correspondance sanctions',
    pep_flag: 'Client PPE',
    cumulative_balance: 'Solde global cumule',
  };
  return labels[rule] || rule;
}

module.exports = {
  generateAlertText,
  generateDeclaration,
  getTransactionTypeLabel,
  getRiskLevelLabel,
  getRuleLabel,
};
