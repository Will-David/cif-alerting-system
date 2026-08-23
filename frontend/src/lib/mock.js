// Données mock pour développement frontend (FRONTEND-CONTRACT.md §5)

export const MOCK_CLIENTS = [
  {
    id: 'c001',
    first_name: 'Amadou',
    last_name: 'Kone',
    date_of_birth: '1985-03-15',
    national_id: 'BJ-1985-03-15-1234',
    phone: '+229 97 12 34 56',
    address: 'Quartier Haie Vive, Cotonou',
    account_numbers: ['ACC-001', 'ACC-002'],
    is_pep: false,
    pep_function: null,
    risk_level: 'low',
    risk_score: 15,
    total_balance: 150000,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-08-20T14:30:00Z',
  },
  {
    id: 'c002',
    first_name: 'Ibrahim',
    last_name: 'Touré',
    date_of_birth: '1978-07-22',
    national_id: 'BJ-1978-07-22-5678',
    phone: '+229 96 23 45 67',
    address: 'Quartier Godomey, Abomey-Calavi',
    account_numbers: ['ACC-003'],
    is_pep: false,
    pep_function: null,
    risk_level: 'medium',
    risk_score: 40,
    total_balance: 1920000,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-08-20T14:30:00Z',
  },
  {
    id: 'c003',
    first_name: 'Fatou',
    last_name: 'Bamba',
    date_of_birth: '1990-11-05',
    national_id: 'BJ-1990-11-05-2345',
    phone: '+229 95 34 56 78',
    address: 'Quartier Akpakpa, Cotonou',
    account_numbers: ['ACC-004'],
    is_pep: false,
    pep_function: null,
    risk_level: 'low',
    risk_score: 8,
    total_balance: 85000,
    created_at: '2024-02-10T08:00:00Z',
    updated_at: '2024-08-18T10:00:00Z',
  },
  {
    id: 'c004',
    first_name: 'Hamidou',
    last_name: 'Zoumarou',
    date_of_birth: '1982-05-30',
    national_id: 'BJ-1982-05-30-3456',
    phone: '+229 94 45 67 89',
    address: 'Quartier Vedoko, Cotonou',
    account_numbers: ['ACC-005'],
    is_pep: false,
    pep_function: null,
    risk_level: 'high',
    risk_score: 50,
    total_balance: 320000,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-08-20T14:30:00Z',
  },
  {
    id: 'c005',
    first_name: 'Giscard',
    last_name: 'Agossa',
    date_of_birth: '1975-02-14',
    national_id: 'BJ-1975-02-14-7890',
    phone: '+229 93 56 78 90',
    address: 'Quartier Zongo, Porto-Novo',
    account_numbers: ['ACC-006'],
    is_pep: true,
    pep_function: 'Conseiller municipal de Porto-Novo',
    risk_level: 'medium',
    risk_score: 60,
    total_balance: 800000,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-08-20T14:30:00Z',
  },
  {
    id: 'c006',
    first_name: 'Amina',
    last_name: 'Sidibé',
    date_of_birth: '1987-09-12',
    national_id: 'BJ-1987-09-12-4567',
    phone: '+229 91 67 89 01',
    address: 'Quartier Zogbo, Cotonou',
    account_numbers: ['ACC-007', 'ACC-008', 'ACC-009'],
    is_pep: false,
    pep_function: null,
    risk_level: 'high',
    risk_score: 65,
    total_balance: 5500000,
    created_at: '2024-03-01T09:00:00Z',
    updated_at: '2024-08-21T12:00:00Z',
  },
];

export const MOCK_ALERTS = [
  {
    id: 'a001',
    client_id: 'c002',
    client_name: 'Ibrahim Touré',
    transaction_id: 't005',
    risk_level: 'medium',
    risk_score: 40,
    rule_triggered: 'structuring',
    rules_detail: [
      {
        rule: 'structuring',
        score: 40,
        description: '4 dépôts de 480 000 FCFA en 24h dans 2 agences différentes',
      },
    ],
    justification:
      "Le client Ibrahim Touré a effectué 4 dépôts successifs de 480 000 FCFA le 20/08/2024 dans deux agences différentes (Cotonou Centre et Godomey), totalisant 1 920 000 FCFA. Chaque dépôt pris isolément reste sous le seuil de déclaration de 500 000 FCFA, mais le cumul révèle un pattern de structuring.",
    status: 'pending',
    notes: null,
    reviewed_at: null,
    reviewed_by: null,
    created_at: '2024-08-20T09:05:00Z',
    updated_at: '2024-08-20T09:05:00Z',
  },
  {
    id: 'a002',
    client_id: 'c004',
    client_name: 'Hamidou Zoumarou',
    transaction_id: null,
    risk_level: 'high',
    risk_score: 50,
    rule_triggered: 'sanctions_match',
    rules_detail: [
      {
        rule: 'sanctions_match',
        score: 50,
        description: "Correspondance probable (82%) avec 'Amidou Zoumarou' sur la liste GIABA",
      },
    ],
    justification:
      "Le nom du client Hamidou Zoumarou présente une correspondance probable (82%) avec l'entrée Amidou Zoumarou sur la liste GIABA (raison : soupçon de blanchiment d'argent). Une vérification manuelle est recommandée.",
    status: 'pending',
    notes: null,
    reviewed_at: null,
    reviewed_by: null,
    created_at: '2024-08-20T10:00:00Z',
    updated_at: '2024-08-20T10:00:00Z',
  },
  {
    id: 'a003',
    client_id: 'c005',
    client_name: 'Giscard Agossa',
    transaction_id: 't010',
    risk_level: 'medium',
    risk_score: 60,
    rule_triggered: 'structuring',
    rules_detail: [
      { rule: 'structuring', score: 40, description: '3 dépôts de 450 000 FCFA en 12h' },
      { rule: 'pep_flag', score: 20, description: 'Client identifié comme PPE — Conseiller municipal' },
    ],
    justification:
      "Le client Giscard Agossa, identifié comme Personne Politiquement Exposée (PPE) — Fonction : Conseiller municipal de Porto-Novo, a effectué 3 dépôts de 450 000 FCFA en 12h. Selon les directives BCEAO, les comptes PPE font l'objet d'une surveillance renforcée.",
    status: 'pending',
    notes: null,
    reviewed_at: null,
    reviewed_by: null,
    created_at: '2024-08-20T11:00:00Z',
    updated_at: '2024-08-20T11:00:00Z',
  },
  {
    id: 'a004',
    client_id: 'c006',
    client_name: 'Amina Sidibé',
    transaction_id: 't015',
    risk_level: 'high',
    risk_score: 80,
    rule_triggered: 'cumulative_balance',
    rules_detail: [
      { rule: 'cumulative_balance', score: 15, description: 'Solde global 5 500 000 FCFA sur 3 comptes' },
      { rule: 'unusual_amount', score: 25, description: 'Transaction 6× supérieure à la moyenne habituelle' },
      { rule: 'velocity', score: 30, description: '15 transactions cette semaine vs. 2 habituellement' },
      { rule: 'structuring', score: 10, description: 'Pattern de fractionnement détecté' },
    ],
    justification:
      "Amina Sidibé présente un profil de risque élevé : solde global de 5,5M FCFA réparti sur 3 comptes, vélocité anormale (15 tx/semaine vs 2 habituellement), et une transaction 6× sa moyenne historique.",
    status: 'confirmed',
    notes: 'Vérification manuelle effectuée. Transmission à la CENTIF requise.',
    reviewed_at: '2024-08-21T09:00:00Z',
    reviewed_by: 'Compliance Officer',
    created_at: '2024-08-21T08:00:00Z',
    updated_at: '2024-08-21T09:00:00Z',
  },
  {
    id: 'a005',
    client_id: 'c001',
    client_name: 'Amadou Kone',
    transaction_id: 't020',
    risk_level: 'low',
    risk_score: 25,
    rule_triggered: 'unusual_amount',
    rules_detail: [
      { rule: 'unusual_amount', score: 25, description: 'Dépôt de 900 000 FCFA, 3× sa moyenne habituelle' },
    ],
    justification:
      "Amadou Kone a effectué un dépôt de 900 000 FCFA, soit 3 fois sa moyenne habituelle de 300 000 FCFA. Anomalie à surveiller.",
    status: 'rejected',
    notes: 'Transaction légitimée par justificatif client.',
    reviewed_at: '2024-08-19T14:00:00Z',
    reviewed_by: 'Compliance Officer',
    created_at: '2024-08-19T11:00:00Z',
    updated_at: '2024-08-19T14:00:00Z',
  },
];

export const MOCK_DECLARATIONS = [
  {
    id: 'd001',
    alert_id: 'a004',
    client_id: 'c006',
    client_name: 'Amina Sidibé',
    alert_risk_level: 'high',
    content: `DÉCLARATION DE SOUPÇON — CENTIF BÉNIN

Date : 21/08/2024
Numéro de référence : DS-2024-0042

INSTITUTION : CIF DigiCoop-WA+
COMPLIANCE OFFICER : [Nom]

INFORMATIONS CLIENT :
- Nom : Amina Sidibé
- Date de naissance : 12/09/1987
- Pièce d'identité : BJ-1987-09-12-4567
- Adresse : Quartier Zogbo, Cotonou

MOTIF DE LA DÉCLARATION :
Vélocité anormale et solde global élevé détectés automatiquement par le système AML/FT.
Le client présente 15 transactions cette semaine contre une moyenne habituelle de 2 par semaine.
Son solde global réparti sur 3 comptes s'élève à 5 500 000 FCFA, dépassant le seuil d'attention.

TRANSACTIONS CONCERNÉES :
- Période : 14/08/2024 — 21/08/2024
- Volume total : 5 500 000 FCFA

AVIS DU COMPLIANCE OFFICER :
Profil de risque justifiant une déclaration formelle à la CENTIF.`,
    format: 'centif',
    status: 'draft',
    submitted_at: null,
    created_at: '2024-08-21T09:00:00Z',
    updated_at: '2024-08-21T09:00:00Z',
  },
];

export const MOCK_TRANSACTIONS = [
  {
    id: 't001',
    client_id: 'c002',
    account_number: 'ACC-003',
    type: 'deposit',
    amount: 480000,
    currency: 'FCFA',
    date: '2024-08-20T09:00:00Z',
    branch: 'Agence Cotonou Centre',
    description: 'Dépôt espèces',
    is_suspicious: true,
    created_at: '2024-08-20T09:01:00Z',
  },
  {
    id: 't002',
    client_id: 'c002',
    account_number: 'ACC-003',
    type: 'deposit',
    amount: 480000,
    currency: 'FCFA',
    date: '2024-08-20T11:30:00Z',
    branch: 'Agence Cotonou Centre',
    description: 'Dépôt espèces',
    is_suspicious: true,
    created_at: '2024-08-20T11:31:00Z',
  },
  {
    id: 't003',
    client_id: 'c001',
    account_number: 'ACC-001',
    type: 'withdrawal',
    amount: 50000,
    currency: 'FCFA',
    date: '2024-08-18T10:00:00Z',
    branch: 'Agence Haie Vive',
    description: 'Retrait guichet',
    is_suspicious: false,
    created_at: '2024-08-18T10:01:00Z',
  },
];

export const MOCK_DASHBOARD = {
  total_clients: 45,
  total_transactions: 234,
  alerts_summary: { pending: 12, confirmed: 8, high_risk: 5 },
  recent_alerts: MOCK_ALERTS.slice(0, 5),
  risk_distribution: { low: 30, medium: 10, high: 5 },
  monthly_stats: { transactions: 234, alerts_generated: 23, declarations_filed: 8 },
};
