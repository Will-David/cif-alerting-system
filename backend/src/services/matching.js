/**
 * Module de matching de noms -- CIF Alerting System.
 *
 * Compare les noms des clients aux listes de sanctions (GIABA, ONU)
 * en tolerant les variantes d'orthographe pour les noms ouest-africains.
 *
 * Trois algorithmes combines :
 *   - Exact match (poids 30%) : comparaison apres normalisation
 *   - Fuzzy match (poids 40%) : Levenshtein / Jaro-Winkler via string-similarity
 *   - Phonetic match (poids 30%) : Double Metaphone adapte
 *
 * Utilisation :
 *   const matching = require('./services/matching');
 *   const result = matching.checkClient(clientName, sanctionsList);
 *   // { has_match: true, matches: [...] }
 */

const stringSimilarity = require('string-similarity');

// ---------------------------------------------------------------
// Normalisation
// ---------------------------------------------------------------

/**
 * Normalise un nom pour la comparaison.
 * 1. Minuscules
 * 2. Suppression des accents
 * 3. Suppression des caracteres non alpha (sauf espaces)
 * 4. Espaces multiples --> un seul
 */
function normalize(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')   // accents
    .replace(/[^a-z\s]/g, '')          // non-lettres
    .replace(/\s+/g, ' ')              // espaces multiples
    .trim();
}

// ---------------------------------------------------------------
// Phonetic : Metaphone simplifie pour noms ouest-africains
// ---------------------------------------------------------------

/**
 * Table de correspondance phonetique adaptee aux noms ouest-africains.
 * Gere les paires de consonnes courantes et les voyelles muettes.
 */
const PHONETIC_MAP = [
  // Paires de consonnes
  [/mb/g, 'm'],
  [/nd/g, 'n'],
  [/ng/g, 'n'],
  [/nz/g, 'n'],
  [/nk/g, 'n'],
  [/gh/g, 'g'],
  [/kh/g, 'k'],
  [/dj/g, 'j'],
  [/dy/g, 'j'],
  [/ty/g, 't'],
  [/sy/g, 's'],
  [/zy/g, 'z'],
  [/kp/g, 'k'],
  [/gb/g, 'b'],
  // Consonnes doubles --> simples
  [/ss/g, 's'],
  [/cc/g, 'k'],
  [/tt/g, 't'],
  [/dd/g, 'd'],
  [/ff/g, 'f'],
  [/gg/g, 'g'],
  [/ll/g, 'l'],
  [/mm/g, 'm'],
  [/nn/g, 'n'],
  [/pp/g, 'p'],
  [/rr/g, 'r'],
  [/zz/g, 'z'],
  // Voyelles muettes en debut (H often silent in West African names)
  [/^h/, ''],
  // Lettres non prononcees en fin
  [/e$/, ''],
  [/a$/, ''],
];

/**
 * Genere une representation phonetique d'un nom.
 *
 * @param {string} name - Nom a convertir
 * @returns {string} Code phonetique
 */
function phonetic(name) {
  let result = normalize(name);
  for (const [pattern, replacement] of PHONETIC_MAP) {
    result = result.replace(pattern, replacement);
  }
  // Supprimer les espaces et consonnes restantes faibles en debut
  return result
    .replace(/\s+/g, '')
    .toUpperCase();
}

// ---------------------------------------------------------------
// Score exact
// ---------------------------------------------------------------

/**
 * Score de correspondance exacte (0 ou 1).
 *
 * @param {string} a - Premier nom
 * @param {string} b - Deuxieme nom
 * @returns {number} 1 si identiques apres normalisation, 0 sinon
 */
function calculateExactScore(a, b) {
  return normalize(a) === normalize(b) ? 1 : 0;
}

// ---------------------------------------------------------------
// Score fuzzy (Levenshtein via string-similarity)
// ---------------------------------------------------------------

/**
 * Score de similarite fuzzy (0-1).
 * Utilise la distance de Levenshtein (bestMatch de string-similarity).
 *
 * @param {string} a - Premier nom
 * @param {string} b - Deuxieme nom
 * @returns {number} Score de similarite 0-1
 */
function calculateFuzzyScore(a, b) {
  const normA = normalize(a);
  const normB = normalize(b);

  // Tokeniser et comparer
  const tokensA = normA.split(' ');
  const tokensB = normB.split(' ');

  // Comparaison token par token
  let totalScore = 0;
  let count = 0;

  for (const tokenA of tokensA) {
    if (tokensB.length === 0) continue;
    const result = stringSimilarity.compareTwoStrings(tokenA, tokensB.join(' '));
    totalScore += result;
    count++;
  }

  for (const tokenB of tokensB) {
    if (tokensA.length === 0) continue;
    const result = stringSimilarity.compareTwoStrings(tokenB, tokensA.join(' '));
    totalScore += result;
    count++;
  }

  return count > 0 ? totalScore / count : 0;
}

// ---------------------------------------------------------------
// Score phonetique
// ---------------------------------------------------------------

/**
 * Score de correspondance phonetique (0-1).
 * Compare les codes phonetiques des deux noms.
 *
 * @param {string} a - Premier nom
 * @param {string} b - Deuxieme nom
 * @returns {number} Score phonetique 0-1
 */
function calculatePhoneticScore(a, b) {
  const phonA = phonetic(a);
  const phonB = phonetic(b);

  if (phonA === phonB) return 1;

  // Comparer les codes phonetiques avec string-similarity
  return stringSimilarity.compareTwoStrings(phonA, phonB);
}

// ---------------------------------------------------------------
// Score hybride
// ---------------------------------------------------------------

/**
 * Calcule le score hybride combinant les trois algorithmes.
 *
 * @param {string} a - Premier nom
 * @param {string} b - Deuxieme nom
 * @returns {number} Score hybride 0-1
 */
function calculateHybridScore(a, b) {
  const exactScore = calculateExactScore(a, b);
  const fuzzyScore = calculateFuzzyScore(a, b);
  const phoneticScore = calculatePhoneticScore(a, b);

  return (exactScore * 0.30) + (fuzzyScore * 0.40) + (phoneticScore * 0.30);
}

// ---------------------------------------------------------------
// Verification complete
// ---------------------------------------------------------------

/**
 * Verifie un client contre toute la liste de sanctions.
 *
 * @param {string} clientName - Nom complet du client
 * @param {Array} sanctionsList - Tableau d'objets sanctions
 *   Chaque objet : { id, name, aliases, status, reason, list_source }
 * @param {number} threshold - Seuil minimum de correspondance (defaut: 0.80)
 * @returns {Object} { has_match: boolean, matches: Array }
 */
function checkClient(clientName, sanctionsList, threshold = 0.80) {
  const matches = [];

  for (const sanction of sanctionsList) {
    // Score sur le nom principal
    const score = calculateHybridScore(clientName, sanction.name);

    // Score sur les alias
    let maxAliasScore = 0;
    if (sanction.aliases) {
      const aliases = typeof sanction.aliases === 'string'
        ? JSON.parse(sanction.aliases)
        : sanction.aliases;

      for (const alias of aliases) {
        const aliasScore = calculateHybridScore(clientName, alias);
        maxAliasScore = Math.max(maxAliasScore, aliasScore);
      }
    }

    const finalScore = Math.max(score, maxAliasScore);

    if (finalScore >= threshold) {
      matches.push({
        sanction_id: sanction.id,
        name: sanction.name,
        similarity_score: Math.round(finalScore * 1000) / 1000,
        status: sanction.status,
        reason: sanction.reason || null,
        list_source: sanction.list_source,
        algorithm_scores: {
          exact: Math.round(calculateExactScore(clientName, sanction.name) * 100) / 100,
          fuzzy: Math.round(calculateFuzzyScore(clientName, sanction.name) * 1000) / 1000,
          phonetic: Math.round(calculatePhoneticScore(clientName, sanction.name) * 1000) / 1000,
        },
      });
    }
  }

  // Trier par score decroissant
  matches.sort((a, b) => b.similarity_score - a.similarity_score);

  return {
    has_match: matches.length > 0,
    matches,
  };
}

/**
 * Trouve les meilleures correspondances (top N).
 *
 * @param {string} clientName - Nom du client
 * @param {Array} sanctionsList - Liste de sanctions
 * @param {number} limit - Nombre max de resultats (defaut: 5)
 * @returns {Array} Top N matches
 */
function findBestMatches(clientName, sanctionsList, limit = 5) {
  const { matches } = checkClient(clientName, sanctionsList, 0);
  return matches.slice(0, limit);
}

module.exports = {
  normalize,
  phonetic,
  calculateExactScore,
  calculateFuzzyScore,
  calculatePhoneticScore,
  calculateHybridScore,
  checkClient,
  findBestMatches,
};
