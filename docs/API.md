# API REST -- CIF Alerting System

Base URL : `http://localhost:3001/api`

## Authentification

Pour le MVP, pas d'authentification. A implementer en production.

---

## 1. Clients

### GET /api/clients
Liste tous les clients.

**Query Parameters :**
| Parametre | Type | Description |
|-----------|------|-------------|
| `page` | number | Numero de page (defaut: 1) |
| `limit` | number | Resultats par page (defaut: 20) |
| `search` | string | Recherche par nom |
| `risk_level` | string | Filtrer par niveau de risque (low/medium/high) |
| `is_pep` | boolean | Filtrer les PPE |

**Response :**
```json
{
  "clients": [
    {
      "id": "uuid",
      "first_name": "Amadou",
      "last_name": "Kone",
      "date_of_birth": "1985-03-15",
      "national_id": "1234567890",
      "phone": "+229 97 12 34 56",
      "address": "Quartier Haie Vive, Cotonou",
      "account_numbers": ["ACC-001", "ACC-002"],
      "is_pep": false,
      "pep_function": null,
      "risk_level": "low",
      "risk_score": 15,
      "created_at": "2024-01-15T10:00:00Z",
      "updated_at": "2024-08-20T14:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

### GET /api/clients/:id
Detail d'un client avec ses transactions et alertes.

**Response :**
```json
{
  "client": {
    "id": "uuid",
    "first_name": "Amadou",
    "last_name": "Kone",
    "risk_level": "medium",
    "risk_score": 45,
    "is_pep": false
  },
  "transactions": [
    {
      "id": "uuid",
      "amount": 480000,
      "type": "deposit",
      "date": "2024-08-20T09:00:00Z",
      "branch": "Agence Cotonou Centre"
    }
  ],
  "alerts": [
    {
      "id": "uuid",
      "risk_level": "medium",
      "rule_triggered": "structuring",
      "status": "pending",
      "created_at": "2024-08-20T09:05:00Z"
    }
  ],
  "total_balance": 1440000
}
```

### POST /api/clients
Creer un nouveau client.

**Request Body :**
```json
{
  "first_name": "string (required)",
  "last_name": "string (required)",
  "date_of_birth": "string (ISO date)",
  "national_id": "string",
  "phone": "string",
  "address": "string",
  "is_pep": "boolean (defaut: false)",
  "pep_function": "string | null"
}
```

**Response :** `201 Created` avec le client cree.

### PUT /api/clients/:id
Mettre a jour un client.

**Request Body :** Meme format que POST, tous les champs optionnels.

---

## 2. Transactions

### GET /api/transactions
Liste toutes les transactions.

**Query Parameters :**
| Parametre | Type | Description |
|-----------|------|-------------|
| `page` | number | Numero de page |
| `limit` | number | Resultats par page |
| `client_id` | uuid | Filtrer par client |
| `type` | string | deposit, withdrawal, transfer |
| `min_amount` | number | Montant minimum |
| `max_amount` | number | Montant maximum |
| `date_from` | string | Date debut (ISO) |
| `date_to` | string | Date fin (ISO) |

**Response :**
```json
{
  "transactions": [
    {
      "id": "uuid",
      "client_id": "uuid",
      "account_number": "ACC-001",
      "type": "deposit",
      "amount": 480000,
      "currency": "FCFA",
      "date": "2024-08-20T09:00:00Z",
      "branch": "Agence Cotonou Centre",
      "description": "Depot especes",
      "triggered_alert": true
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 50 }
}
```

### POST /api/transactions
Creer une transaction (declenche le moteur de detection).

**Request Body :**
```json
{
  "client_id": "uuid (required)",
  "account_number": "string (required)",
  "type": "deposit | withdrawal | transfer",
  "amount": "number (required, > 0)",
  "currency": "FCFA (defaut)",
  "date": "string (ISO, defaut: now)",
  "branch": "string",
  "description": "string"
}
```

**Response :** `201 Created`
```json
{
  "transaction": { ... },
  "alerts_generated": [
    {
      "id": "uuid",
      "risk_level": "medium",
      "rule_triggered": "structuring",
      "score": 55,
      "justification": "Client a effectue 4 depots de 480 000 FCFA en 24h..."
    }
  ]
}
```

### GET /api/transactions/:id
Detail d'une transaction.

### GET /api/transactions/client/:client_id
Toutes les transactions d'un client specifique.

---

## 3. Alerts

### GET /api/alerts
Liste toutes les alertes.

**Query Parameters :**
| Parametre | Type | Description |
|-----------|------|-------------|
| `page` | number | Numero de page |
| `limit` | number | Resultats par page |
| `risk_level` | string | low, medium, high |
| `status` | string | pending, confirmed, rejected, filed |
| `client_id` | uuid | Filtrer par client |
| `rule` | string | Filtrer par regle declenchee |

**Response :**
```json
{
  "alerts": [
    {
      "id": "uuid",
      "client_id": "uuid",
      "client_name": "Amadou Kone",
      "transaction_id": "uuid",
      "risk_level": "high",
      "risk_score": 85,
      "rule_triggered": "structuring",
      "rules_detail": [
        {
          "rule": "structuring",
          "score": 40,
          "description": "4 depots de 480 000 FCFA en 24h"
        },
        {
          "rule": "unusual_amount",
          "score": 25,
          "description": "Montant 6x superieur a la moyenne"
        }
      ],
      "justification": "Le client Amadou Kone a effectue 4 depots successifs...",
      "status": "pending",
      "created_at": "2024-08-20T09:05:00Z",
      "reviewed_at": null,
      "reviewed_by": null
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 23 },
  "stats": {
    "pending": 12,
    "confirmed": 8,
    "rejected": 3,
    "total": 23
  }
}
```

### GET /api/alerts/:id
Detail d'une alerte avec la justification complete.

### PUT /api/alerts/:id/validate
Valider une alerte (passe en statut "confirmed").

**Request Body :**
```json
{
  "notes": "string (optionnel)"
}
```

**Response :**
```json
{
  "alert": { ... },
  "declaration_draft": {
    "id": "uuid",
    "content": "CONTENU DE LA DECLARATION CENTIF...",
    "format": "central"
  }
}
```

### PUT /api/alerts/:id/reject
Rejeter une alerte.

**Request Body :**
```json
{
  "reason": "string (required)"
}
```

### GET /api/alerts/stats
Statistiques globales des alertes.

**Response :**
```json
{
  "total_alerts": 23,
  "by_risk_level": { "low": 10, "medium": 8, "high": 5 },
  "by_status": { "pending": 12, "confirmed": 8, "rejected": 3 },
  "by_rule": {
    "structuring": 8,
    "unusual_amount": 6,
    "velocity": 4,
    "sanctions_match": 2,
    "pep_flag": 2,
    "cumulative_balance": 1
  },
  "recent_alerts_7d": 15
}
```

---

## 4. Declarations (Draft)

### GET /api/declarations
Liste des brouillons de declaration.

### GET /api/declarations/:id
Detail d'un brouillon.

### PUT /api/declarations/:id
Modifier un brouillon (le compliance officer edite avant envoi).

**Request Body :**
```json
{
  "content": "string (contenu edite)",
  "notes": "string"
}
```

### POST /api/declarations/:id/submit
Marquer la declaration comme prete pour envoi a la CENTIF.

---

## 5. Sanctions

### GET /api/sanctions
Liste des personnes/entites sanctionnees.

### GET /api/sanctions/check/:name
Verifier si un nom correspond a une entree de la liste.

**Response :**
```json
{
  "matches": [
    {
      "sanction_id": "uuid",
      "name": "Amidou Zoumarou",
      "similarity_score": 0.92,
      "status": "confirmed",
      "reason": "Personne sur liste GIABA"
    }
  ],
  "has_match": true
}
```

### POST /api/sanctions/sync
Synchroniser la liste de sanctions (appele periodiquement).

---

## 6. Dashboard

### GET /api/dashboard
Donnees agregees pour le tableau de bord.

**Response :**
```json
{
  "total_clients": 45,
  "total_transactions": 234,
  "alerts_summary": { "pending": 12, "confirmed": 8, "high_risk": 5 },
  "recent_alerts": [ ... ],
  "risk_distribution": { "low": 30, "medium": 10, "high": 5 },
  "monthly_stats": {
    "transactions": 234,
    "alerts_generated": 23,
    "declarations_filed": 8
  }
}
```

---

## Codes de reponse HTTP

| Code | Signification |
|------|--------------|
| 200 | Succes |
| 201 | Cree avec succes |
| 400 | Requete invalide (donnees manquantes/incorrectes) |
| 404 | Ressource non trouvee |
| 500 | Erreur serveur |

## Validation

Toutes les requetes POST/PUT sont validees avec **Zod**. Les erreurs de validation retournent :
```json
{
  "error": "Validation error",
  "details": [
    {
      "field": "amount",
      "message": "Le montant doit etre superieur a 0"
    }
  ]
}
```
