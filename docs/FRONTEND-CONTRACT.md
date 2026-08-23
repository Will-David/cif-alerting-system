# Contrat Frontend -- Tout ce que le frontend dev doit savoir

Ce document est la reference exhaustive pour le developpeur frontend. Il contient chaque endpoint appele, les types de donnees exacts, les formats d'erreur, et comment chaque page les utilise.

Base URL : `VITE_API_URL` (defaut: `http://localhost:3001/api`)

En prod : `https://cif-alerting-backend.onrender.com/api`

---

## 1. Client API (lib/api.js)

Tous les appels passent par ce module. Aucun fetch direct ailleurs.

```javascript
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
```

### Helper generique

```javascript
async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw { status: res.status, ...data };
  return data;
}
```

### Endpoints disponibles

```javascript
export const api = {
  // Dashboard
  dashboard: {
    get: () => request('/dashboard'),
  },

  // Clients
  clients: {
    list: (params) => request(`/clients?${new URLSearchParams(params)}`),
    get: (id) => request(`/clients/${id}`),
    create: (data) => request('/clients', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  },

  // Transactions
  transactions: {
    list: (params) => request(`/transactions?${new URLSearchParams(params)}`),
    get: (id) => request(`/transactions/${id}`),
    create: (data) => request('/transactions', { method: 'POST', body: JSON.stringify(data) }),
    listByClient: (clientId) => request(`/transactions/client/${clientId}`),
  },

  // Alerts
  alerts: {
    list: (params) => request(`/alerts?${new URLSearchParams(params)}`),
    get: (id) => request(`/alerts/${id}`),
    validate: (id, notes) => request(`/alerts/${id}/validate`, {
      method: 'PUT',
      body: JSON.stringify({ notes }),
    }),
    reject: (id, reason) => request(`/alerts/${id}/reject`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    }),
    stats: () => request('/alerts/stats'),
  },

  // Declarations
  declarations: {
    list: (params) => request(`/declarations?${new URLSearchParams(params)}`),
    get: (id) => request(`/declarations/${id}`),
    update: (id, data) => request(`/declarations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
    submit: (id) => request(`/declarations/${id}/submit`, { method: 'POST' }),
  },

  // Sanctions
  sanctions: {
    list: (params) => request(`/sanctions?${new URLSearchParams(params)}`),
    check: (name) => request(`/sanctions/check/${encodeURIComponent(name)}`),
  },
};
```

---

## 2. Types de donnees (a utiliser partout)

```typescript
// Ces types doivent correspondre exactement aux reponses API

interface Client {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  national_id: string | null;
  phone: string | null;
  address: string | null;
  account_numbers: string[];
  is_pep: boolean;
  pep_function: string | null;
  risk_level: 'low' | 'medium' | 'high';
  risk_score: number; // 0-100
  total_balance: number;
  created_at: string;
  updated_at: string;
}

interface Transaction {
  id: string;
  client_id: string;
  account_number: string;
  type: 'deposit' | 'withdrawal' | 'transfer';
  amount: number;
  currency: string;
  date: string;
  branch: string | null;
  description: string | null;
  is_suspicious: boolean;
  created_at: string;
}

interface Alert {
  id: string;
  client_id: string;
  client_name: string;
  transaction_id: string | null;
  risk_level: 'low' | 'medium' | 'high';
  risk_score: number;
  rule_triggered: string;
  rules_detail: RuleDetail[];
  justification: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'filed';
  notes: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
}

interface RuleDetail {
  rule: string;
  score: number;
  description: string;
}

interface Declaration {
  id: string;
  alert_id: string;
  client_id: string;
  client_name?: string;
  alert_risk_level?: string;
  content: string;
  format: string;
  status: 'draft' | 'ready' | 'submitted';
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

interface Sanction {
  id: string;
  name: string;
  aliases: string[];
  type: 'person' | 'entity';
  country: string;
  list_source: string;
  reason: string;
  status: 'active' | 'inactive';
  added_at: string;
  updated_at: string;
}

interface SanctionMatch {
  sanction_id: string;
  name: string;
  similarity_score: number;
  status: string;
  reason: string;
  algorithm_scores: {
    exact: number;
    fuzzy: number;
    phonetic: number;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface ApiError {
  status: number;
  error: string;
  details?: { field: string; message: string }[];
}
```

---

## 3. Chaque page et ses appels API

### DashboardPage (`/`)

**Appels :**
```
GET /api/dashboard
GET /api/alerts?limit=5&status=pending
```

**Donnees utilisees :**
```javascript
// dashboardData.total_clients        --> StatsCards (carte 1)
// dashboardData.alerts_summary.pending  --> StatsCards (carte 2)
// dashboardData.alerts_summary.high_risk  --> StatsCards (carte 3)
// dashboardData.risk_distribution    --> Charts (graphique)
// dashboardData.recent_alerts        --> AlertList (5 dernieres)
// dashboardData.monthly_stats        --> StatsCards (carte 4)
```

**Mapping dashboardData -> UI :**
| Donnee API | Composant | Affichage |
|------------|-----------|-----------|
| `total_clients` | StatsCards | "Clients total: 45" |
| `alerts_summary.pending` | StatsCards | "Alertes en attente: 12" |
| `alerts_summary.high_risk` | StatsCards | "Risque eleve: 5" |
| `risk_distribution.low` | Charts | Segment vert |
| `risk_distribution.medium` | Charts | Segment orange |
| `risk_distribution.high` | Charts | Segment rouge |
| `recent_alerts[].risk_level` | AlertCard | Badge colore |
| `recent_alerts[].client_name` | AlertCard | Nom du client |
| `recent_alerts[].rule_triggered` | AlertCard | Nom de la regle |
| `recent_alerts[].created_at` | AlertCard | Date relative |

### AlertsPage (`/alerts`)

**Appels :**
```
GET /api/alerts?page=1&limit=20&status=pending&risk_level=high
```

**Parametres de filtre (cote UI) :**
| Filtre UI | Parametre API | Valeurs possibles |
|-----------|---------------|-------------------|
| Barre de recherche | (pas de filtre serveur, filtrer cote client sur `client_name`) | -- |
| Niveau de risque | `risk_level` | `low`, `medium`, `high` |
| Statut | `status` | `pending`, `confirmed`, `rejected`, `filed` |
| Page | `page` | integer |

**Mapping donnee -> UI :**
| Donnee API | Composant | Affichage |
|------------|-----------|-----------|
| `alerts[].risk_level` | AlertBadge | Badge vert/orange/rouge |
| `alerts[].client_name` | AlertCard | Nom en gras |
| `alerts[].rule_triggered` | AlertCard | "Regle: structuring" |
| `alerts[].risk_score` | AlertCard | Score numerique |
| `alerts[].status` | StatusBadge | Badge colore |
| `alerts[].created_at` | AlertCard | "Il y a 2h" (date-fns) |
| `stats.pending` | Filtre badge | "(12)" a cote du filtre |

### AlertDetailPage (`/alerts/:id`)

**Appels :**
```
GET /api/alerts/:id
```

**Mapping donnee -> UI :**
| Donnee API | Composant | Affichage |
|------------|-----------|-----------|
| `alert.risk_level` | AlertBadge | Badge colore en haut |
| `alert.risk_score` | RiskScore | "Score: 85/100" |
| `alert.status` | StatusBadge | "En attente" |
| `alert.client_name` | ClientInfo | Nom complet |
| `alert.rules_detail` | RulesDetail | Liste des regles |
| `alert.rules_detail[].rule` | RuleItem | Nom de la regle |
| `alert.rules_detail[].score` | RuleItem | "+40 points" |
| `alert.rules_detail[].description` | RuleItem | Description texte |
| `alert.justification` | JustificationCard | Texte complet |
| `alert.status` | ActionPanel | Afficher/masquer boutons |

**Actions disponibles :**
| Bouton | Action API | Condition |
|--------|-----------|-----------|
| "Confirmer" | `PUT /api/alerts/:id/validate` | `status === 'pending'` |
| "Rejeter" | `PUT /api/alerts/:id/reject` | `status === 'pending'` |
| "Voir declaration" | `GET /api/declarations/:id` | `status === 'confirmed'` |

**Workflow de confirmation :**
1. User clique "Confirmer"
2. Appel `api.alerts.validate(id, notes)`
3. Si succes -> afficher `declaration_draft` dans une modale
4. User peut editer la declaration puis la soumettre

**Workflow de rejet :**
1. User clique "Rejeter"
2. Modale demandant le motif (`reason` requis)
3. Appel `api.alerts.reject(id, reason)`
4. Si succes -> retour a la liste, badge "Rejetee"

### ClientsPage (`/clients`)

**Appels :**
```
GET /api/clients?page=1&limit=20&search=Kone&risk_level=high
GET /api/clients/:id  (au clic sur un client)
```

**Mapping donnee -> UI :**
| Donnee API | Composant | Affichage |
|------------|-----------|-----------|
| `clients[].first_name` + `last_name` | ClientRow | "Amadou Kone" |
| `clients[].risk_level` | AlertBadge | Badge colore |
| `clients[].risk_score` | ClientRow | "Score: 15" |
| `clients[].is_pep` | ClientRow | Icone PPE si true |
| `clients[].account_numbers` | ClientDetail | Liste des comptes |
| `clients[].total_balance` | ClientDetail | "150 000 FCFA" |
| `client.transactions` | ClientDetail | Historique |
| `client.alerts` | ClientDetail | Alertes passees |

### DeclarationsPage (`/declarations`)

**Appels :**
```
GET /api/declarations?status=draft
GET /api/declarations/:id  (au clic)
PUT /api/declarations/:id  (apres edition)
POST /api/declarations/:id/submit  (pour soumettre)
```

**Mapping donnee -> UI :**
| Donnee API | Composant | Affichage |
|------------|-----------|-----------|
| `declarations[].status` | DeclarationCard | Badge draft/ready/submitted |
| `declarations[].client_name` | DeclarationCard | Nom du client |
| `declarations[].alert_risk_level` | DeclarationCard | Badge de risque |
| `declarations[].created_at` | DeclarationCard | Date |
| `declaration.content` | DeclarationEditor | Texte editable |
| `declaration.status` | ActionPanel | Boutons disponibles |

**Workflow :**
1. User voit la liste des declarations en `draft`
2. Clique sur une declaration -> edition du contenu
3. Enregistre les modifications -> `PUT /api/declarations/:id`
4. Soumet -> `POST /api/declarations/:id/submit`
5. Statut passe a `submitted`

---

## 4. Gestion des erreurs

### Affichage des erreurs

```javascript
// Dans chaque page, attraper les erreurs API :
try {
  const data = await api.alerts.list({ status: 'pending' });
  setAlerts(data.alerts);
} catch (err) {
  if (err.status === 400) {
    // Afficher les messages d'erreur de validation
    setError(err.details.map(d => d.message).join(', '));
  } else if (err.status === 404) {
    setError('Ressource non trouvee');
  } else {
    setError('Erreur de connexion au serveur');
  }
}
```

### Messages d'erreur a afficher

| Code API | Message utilisateur |
|----------|-------------------|
| 400 | "Donnees invalides : [details]" |
| 404 | "Ressource non trouvee" |
| 409 | "Conflit : cette donnee existe deja" |
| 500 | "Erreur du serveur, reessayez plus tard" |
| Network error | "Impossible de contacter le serveur" |

---

## 5. Donnees de test pour le dev frontend

En attendant le backend, le frontend peut utiliser ces donnees mock :

```javascript
const MOCK_CLIENTS = [
  {
    id: "c001",
    first_name: "Amadou",
    last_name: "Kone",
    date_of_birth: "1985-03-15",
    national_id: "BJ-1985-03-15-1234",
    phone: "+229 97 12 34 56",
    address: "Quartier Haie Vive, Cotonou",
    account_numbers: ["ACC-001", "ACC-002"],
    is_pep: false,
    pep_function: null,
    risk_level: "low",
    risk_score: 15,
    total_balance: 150000,
    created_at: "2024-01-15T10:00:00Z",
    updated_at: "2024-08-20T14:30:00Z"
  },
  {
    id: "c002",
    first_name: "Ibrahim",
    last_name: "Toure",
    date_of_birth: "1978-07-22",
    national_id: "BJ-1978-07-22-5678",
    phone: "+229 96 23 45 67",
    address: "Quartier Godomey, Abomey-Calavi",
    account_numbers: ["ACC-003"],
    is_pep: false,
    pep_function: null,
    risk_level: "medium",
    risk_score: 40,
    total_balance: 1920000,
    created_at: "2024-01-15T10:00:00Z",
    updated_at: "2024-08-20T14:30:00Z"
  },
  {
    id: "c004",
    first_name: "Hamidou",
    last_name: "Zoumarou",
    date_of_birth: "1982-05-30",
    national_id: "BJ-1982-05-30-3456",
    phone: "+229 94 45 67 89",
    address: "Quartier Vedoko, Cotonou",
    account_numbers: ["ACC-005"],
    is_pep: false,
    pep_function: null,
    risk_level: "high",
    risk_score: 50,
    total_balance: 320000,
    created_at: "2024-01-15T10:00:00Z",
    updated_at: "2024-08-20T14:30:00Z"
  },
  {
    id: "c005",
    first_name: "Giscard",
    last_name: "Agossa",
    date_of_birth: "1975-02-14",
    national_id: "BJ-1975-02-14-7890",
    phone: "+229 93 56 78 90",
    address: "Quartier Zongo, Porto-Novo",
    account_numbers: ["ACC-006"],
    is_pep: true,
    pep_function: "Conseiller municipal de Porto-Novo",
    risk_level: "medium",
    risk_score: 20,
    total_balance: 800000,
    created_at: "2024-01-15T10:00:00Z",
    updated_at: "2024-08-20T14:30:00Z"
  }
];

const MOCK_ALERTS = [
  {
    id: "a001",
    client_id: "c002",
    client_name: "Ibrahim Toure",
    transaction_id: "t005",
    risk_level: "medium",
    risk_score: 40,
    rule_triggered: "structuring",
    rules_detail: [
      {
        rule: "structuring",
        score: 40,
        description: "4 depots de 480 000 FCFA en 24h dans 2 agences differentes"
      }
    ],
    justification: "Le client Ibrahim Toure a effectue 4 depots successifs de 480 000 FCFA le 20/08/2024 dans deux agences differentes (Cotonou Centre et Godomey), totalisant 1 920 000 FCFA. Chaque depot pris isolement reste sous le seuil de declaration de 500 000 FCFA, mais le cumul revele un pattern de structuring.",
    status: "pending",
    notes: null,
    reviewed_at: null,
    reviewed_by: null,
    created_at: "2024-08-20T09:05:00Z",
    updated_at: "2024-08-20T09:05:00Z"
  },
  {
    id: "a002",
    client_id: "c004",
    client_name: "Hamidou Zoumarou",
    transaction_id: null,
    risk_level: "high",
    risk_score: 50,
    rule_triggered: "sanctions_match",
    rules_detail: [
      {
        rule: "sanctions_match",
        score: 50,
        description: "Correspondance probable (82%) avec 'Amidou Zoumarou' sur la liste GIABA"
      }
    ],
    justification: "Le nom du client Hamidou Zoumarou presente une correspondance probable (82%) avec l'entree Amidou Zoumarou sur la liste GIABA (raison : soupcon de blanchiment d'argent). Une verification manuelle est recommandee.",
    status: "pending",
    notes: null,
    reviewed_at: null,
    reviewed_by: null,
    created_at: "2024-08-20T10:00:00Z",
    updated_at: "2024-08-20T10:00:00Z"
  },
  {
    id: "a003",
    client_id: "c005",
    client_name: "Giscard Agossa",
    transaction_id: "t010",
    risk_level: "medium",
    risk_score: 60,
    rule_triggered: "structuring",
    rules_detail: [
      {
        rule: "structuring",
        score: 40,
        description: "3 depots de 450 000 FCFA en 12h"
      },
      {
        rule: "pep_flag",
        score: 20,
        description: "Client identifie comme PPE - Conseiller municipal"
      }
    ],
    justification: "Le client Giscard Agossa, identifie comme Personne Politiquement Exposee (PPE) - Fonction : Conseiller municipal de Porto-Novo, a effectue 3 depots de 450 000 FCFA en 12h. Selon les directives BCEAO, les comptes PPE font l'objet d'une surveillance renforcee.",
    status: "pending",
    notes: null,
    reviewed_at: null,
    reviewed_by: null,
    created_at: "2024-08-20T11:00:00Z",
    updated_at: "2024-08-20T11:00:00Z"
  }
];

const MOCK_DASHBOARD = {
  total_clients: 45,
  total_transactions: 234,
  alerts_summary: { pending: 12, confirmed: 8, high_risk: 5 },
  recent_alerts: MOCK_ALERTS.slice(0, 3),
  risk_distribution: { low: 30, medium: 10, high: 5 },
  monthly_stats: { transactions: 234, alerts_generated: 23, declarations_filed: 8 }
};
```

---

## 6. Constantes UI

### Couleurs par niveau de risque

| Valeur | Classe Tailwind | Couleur hex |
|--------|-----------------|-------------|
| `low` | `bg-risk-low` | `#22c55e` |
| `medium` | `bg-risk-medium` | `#f97316` |
| `high` | `bg-risk-high` | `#ef4444` |

### Textes par niveau de risque

| Valeur | Texte affiche |
|--------|--------------|
| `low` | "Faible" |
| `medium` | "Moyen" |
| `high` | "Eleve" |

### Textes par statut d'alerte

| Valeur | Texte affiche | Couleur |
|--------|--------------|---------|
| `pending` | "En attente" | Gris |
| `confirmed` | "Confirmee" | Vert |
| `rejected` | "Rejetee" | Rouge |
| `filed` | "Envoyee" | Bleu |

### Textes par statut de declaration

| Valeur | Texte affiche |
|--------|--------------|
| `draft` | "Brouillon" |
| `ready` | "Pret" |
| `submitted` | "Envoye" |

### Labels des regles

| Valeur API | Label UI |
|------------|----------|
| `unusual_amount` | "Montant inhabituel" |
| `structuring` | "Structuring" |
| `velocity` | "Velo cite anormale" |
| `sanctions_match` | "Liste de sanctions" |
| `pep_flag` | "Client PPE" |
| `cumulative_balance` | "Solde global cumule" |
