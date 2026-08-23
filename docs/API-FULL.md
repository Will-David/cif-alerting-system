# Contrat API Complet -- Backend Dev

Ce document est la reference exhaustive pour le developpeur backend. Chaque endpoint est defini avec les champs exacts, les types, les codes de reponse et les erreurs possibles.

Base URL : `http://localhost:3001/api`

---

## Format general des reponses

### Reussite
```json
{
  "data": { ... }
}
```

### Erreur
```json
{
  "error": "string",
  "details": [
    { "field": "string", "message": "string" }
  ]
}
```

### Pagination
```json
{
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

### Codes HTTP
| Code | Quand |
|------|-------|
| 200 | Reussite (GET, PUT) |
| 201 | Cree avec succes (POST) |
| 400 | Donnees invalides (validation Zod echoue) |
| 404 | Ressource non trouvee |
| 409 | Conflit (ex: national_id deja existe) |
| 500 | Erreur serveur interne |

---

## 1. Health

### GET /api/health

Pas de parametres.

**Reponse 200 :**
```json
{
  "status": "ok",
  "version": "0.1.0",
  "uptime": 12345.67,
  "database": "connected"
}
```

---

## 2. Dashboard

### GET /api/dashboard

Pas de parametres.

**Reponse 200 :**
```json
{
  "total_clients": 45,
  "total_transactions": 234,
  "alerts_summary": {
    "pending": 12,
    "confirmed": 8,
    "high_risk": 5
  },
  "recent_alerts": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "client_id": "550e8400-e29b-41d4-a716-446655440001",
      "client_name": "Amadou Kone",
      "risk_level": "high",
      "risk_score": 85,
      "rule_triggered": "structuring",
      "status": "pending",
      "created_at": "2024-08-20T09:05:00Z"
    }
  ],
  "risk_distribution": {
    "low": 30,
    "medium": 10,
    "high": 5
  },
  "monthly_stats": {
    "transactions": 234,
    "alerts_generated": 23,
    "declarations_filed": 8
  }
}
```

---

## 3. Clients

### GET /api/clients

**Query Parameters :**
| Parametre | Type | Defaut | Obligatoire | Description |
|-----------|------|--------|-------------|-------------|
| `page` | integer | 1 | Non | Numero de page |
| `limit` | integer | 20 | Non | Resultats par page (max 100) |
| `search` | string | null | Non | Recherche par nom (first_name ou last_name) |
| `risk_level` | string | null | Non | Filtrer : `low`, `medium`, `high` |
| `is_pep` | boolean | null | Non | Filtrer les PPE uniquement |

**Reponse 200 :**
```json
{
  "clients": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "first_name": "Amadou",
      "last_name": "Kone",
      "date_of_birth": "1985-03-15",
      "national_id": "BJ-1985-03-15-1234",
      "phone": "+229 97 12 34 56",
      "address": "Quartier Haie Vive, Rue 123, Cotonou",
      "account_numbers": ["ACC-001", "ACC-002"],
      "is_pep": false,
      "pep_function": null,
      "risk_level": "low",
      "risk_score": 15,
      "total_balance": 150000,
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

**Types des champs client :**
| Champ | Type | Nullable | Description |
|-------|------|----------|-------------|
| `id` | string (uuid) | Non | Identifiant unique |
| `first_name` | string | Non | Prenom |
| `last_name` | string | Non | Nom de famille |
| `date_of_birth` | string (ISO date) | Oui | Date de naissance |
| `national_id` | string | Oui | Numero national (unique) |
| `phone` | string | Oui | Telephone |
| `address` | string | Oui | Adresse |
| `account_numbers` | string[] | Non | Numeros de compte |
| `is_pep` | boolean | Non | PPE (defaut: false) |
| `pep_function` | string | Oui | Fonction publique si PPE |
| `risk_level` | string | Non | `low` / `medium` / `high` |
| `risk_score` | integer | Non | 0-100 |
| `total_balance` | integer | Non | Solde total tous comptes (FCFA) |
| `created_at` | string (ISO datetime) | Non | Date de creation |
| `updated_at` | string (ISO datetime) | Non | Derniere mise a jour |

### GET /api/clients/:id

**Parametre de route :**
| Parametre | Type | Description |
|-----------|------|-------------|
| `id` | string (uuid) | ID du client |

**Reponse 200 :**
```json
{
  "client": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "first_name": "Amadou",
    "last_name": "Kone",
    "date_of_birth": "1985-03-15",
    "national_id": "BJ-1985-03-15-1234",
    "phone": "+229 97 12 34 56",
    "address": "Quartier Haie Vive, Rue 123, Cotonou",
    "account_numbers": ["ACC-001", "ACC-002"],
    "is_pep": false,
    "pep_function": null,
    "risk_level": "low",
    "risk_score": 15,
    "total_balance": 150000,
    "created_at": "2024-01-15T10:00:00Z",
    "updated_at": "2024-08-20T14:30:00Z"
  },
  "transactions": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440010",
      "client_id": "550e8400-e29b-41d4-a716-446655440000",
      "account_number": "ACC-001",
      "type": "deposit",
      "amount": 75000,
      "currency": "FCFA",
      "date": "2024-08-01T09:00:00Z",
      "branch": "Agence Cotonou Centre",
      "description": "Depot especes mensuel",
      "is_suspicious": false,
      "created_at": "2024-08-01T09:00:00Z"
    }
  ],
  "alerts": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440020",
      "client_id": "550e8400-e29b-41d4-a716-446655440000",
      "transaction_id": "550e8400-e29b-41d4-a716-446655440010",
      "risk_level": "medium",
      "risk_score": 45,
      "rule_triggered": "structuring",
      "rules_detail": [],
      "justification": "...",
      "status": "pending",
      "created_at": "2024-08-20T09:05:00Z"
    }
  ],
  "total_balance": 150000
}
```

**Erreurs :**
- 404 : `{ "error": "Client non trouve" }`

### POST /api/clients

**Request Body :**
```json
{
  "first_name": "string (required, min 1 char)",
  "last_name": "string (required, min 1 char)",
  "date_of_birth": "string (ISO date, optionnel)",
  "national_id": "string (optionnel, unique)",
  "phone": "string (optionnel)",
  "address": "string (optionnel)",
  "is_pep": "boolean (defaut: false)",
  "pep_function": "string (optionnel, requis si is_pep=true)"
}
```

**Reponse 201 :**
```json
{
  "client": {
    "id": "550e8400-e29b-41d4-a716-446655440099",
    "first_name": "Nouveau",
    "last_name": "Client",
    "date_of_birth": null,
    "national_id": null,
    "phone": null,
    "address": null,
    "account_numbers": [],
    "is_pep": false,
    "pep_function": null,
    "risk_level": "low",
    "risk_score": 0,
    "total_balance": 0,
    "created_at": "2024-08-23T10:00:00Z",
    "updated_at": "2024-08-23T10:00:00Z"
  }
}
```

**Erreurs :**
- 400 : Validation echouee (champs manquants ou invalides)
- 409 : `{ "error": "Ce national_id existe deja" }`

### PUT /api/clients/:id

**Request Body :** Meme schema que POST, tous les champs optionnels.

**Reponse 200 :**
```json
{
  "client": { ... }
}
```

**Erreurs :**
- 404 : Client non trouve
- 400 : Validation echouee

---

## 4. Transactions

### GET /api/transactions

**Query Parameters :**
| Parametre | Type | Defaut | Obligatoire | Description |
|-----------|------|--------|-------------|-------------|
| `page` | integer | 1 | Non | Numero de page |
| `limit` | integer | 20 | Non | Resultats par page (max 100) |
| `client_id` | string (uuid) | null | Non | Filtrer par client |
| `type` | string | null | Non | `deposit`, `withdrawal`, `transfer` |
| `min_amount` | integer | null | Non | Montant minimum (FCFA) |
| `max_amount` | integer | null | Non | Montant maximum (FCFA) |
| `date_from` | string (ISO datetime) | null | Non | Date debut |
| `date_to` | string (ISO datetime) | null | Non | Date fin |

**Reponse 200 :**
```json
{
  "transactions": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440010",
      "client_id": "550e8400-e29b-41d4-a716-446655440000",
      "account_number": "ACC-001",
      "type": "deposit",
      "amount": 480000,
      "currency": "FCFA",
      "date": "2024-08-20T09:00:00Z",
      "branch": "Agence Cotonou Centre",
      "description": "Depot especes",
      "is_suspicious": false,
      "created_at": "2024-08-20T09:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 50,
    "pages": 3
  }
}
```

**Types des champs transaction :**
| Champ | Type | Nullable | Description |
|-------|------|----------|-------------|
| `id` | string (uuid) | Non | Identifiant unique |
| `client_id` | string (uuid) | Non | FK vers client |
| `account_number` | string | Non | Numero de compte |
| `type` | string | Non | `deposit` / `withdrawal` / `transfer` |
| `amount` | integer | Non | Montant en FCFA (> 0) |
| `currency` | string | Non | Devise (defaut: `FCFA`) |
| `date` | string (ISO datetime) | Non | Date de la transaction |
| `branch` | string | Oui | Nom de l'agence |
| `description` | string | Oui | Description libre |
| `is_suspicious` | boolean | Non | Flag detection (defaut: false) |
| `created_at` | string (ISO datetime) | Non | Date de creation en DB |

### GET /api/transactions/:id

**Reponse 200 :** Objet transaction unique.

**Erreurs :**
- 404 : `{ "error": "Transaction non trouvee" }`

### GET /api/transactions/client/:client_id

**Reponse 200 :** Meme format que GET /api/transactions mais filtre par client.

### POST /api/transactions

**Request Body :**
```json
{
  "client_id": "string (uuid, required)",
  "account_number": "string (required)",
  "type": "string (required) : deposit | withdrawal | transfer",
  "amount": "integer (required, > 0)",
  "currency": "string (optionnel, defaut: FCFA)",
  "date": "string (optionnel, ISO datetime, defaut: now)",
  "branch": "string (optionnel)",
  "description": "string (optionnel)"
}
```

**Reponse 201 :**
```json
{
  "transaction": {
    "id": "550e8400-e29b-41d4-a716-446655440010",
    "client_id": "550e8400-e29b-41d4-a716-446655440000",
    "account_number": "ACC-001",
    "type": "deposit",
    "amount": 480000,
    "currency": "FCFA",
    "date": "2024-08-20T09:00:00Z",
    "branch": "Agence Cotonou Centre",
    "description": "Depot",
    "is_suspicious": false,
    "created_at": "2024-08-20T09:00:00Z"
  },
  "alerts_generated": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440020",
      "client_id": "550e8400-e29b-41d4-a716-446655440000",
      "transaction_id": "550e8400-e29b-41d4-a716-446655440010",
      "risk_level": "medium",
      "risk_score": 55,
      "rule_triggered": "structuring",
      "rules_detail": [
        {
          "rule": "structuring",
          "score": 40,
          "description": "4 depots de 480 000 FCFA en 24h"
        }
      ],
      "justification": "Le client a effectue 4 depots successifs...",
      "status": "pending",
      "created_at": "2024-08-20T09:05:00Z"
    }
  ]
}
```

**Effets de bord :**
- La creation d'une transaction declenche automatiquement le moteur de detection
- Si des alertes sont generees, elles sont incluses dans la reponse
- Le risk_score du client est mis a jour

**Erreurs :**
- 400 : Validation echouee
- 404 : Client non trouve

---

## 5. Alerts

### GET /api/alerts

**Query Parameters :**
| Parametre | Type | Defaut | Obligatoire | Description |
|-----------|------|--------|-------------|-------------|
| `page` | integer | 1 | Non | Numero de page |
| `limit` | integer | 20 | Non | Resultats par page |
| `risk_level` | string | null | Non | `low`, `medium`, `high` |
| `status` | string | null | Non | `pending`, `confirmed`, `rejected`, `filed` |
| `client_id` | string (uuid) | null | Non | Filtrer par client |
| `rule` | string | null | Non | Filtrer par regle declenchee |

**Reponse 200 :**
```json
{
  "alerts": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440020",
      "client_id": "550e8400-e29b-41d4-a716-446655440000",
      "client_name": "Amadou Kone",
      "transaction_id": "550e8400-e29b-41d4-a716-446655440010",
      "risk_level": "high",
      "risk_score": 85,
      "rule_triggered": "structuring",
      "rules_detail": [
        {
          "rule": "structuring",
          "score": 40,
          "description": "4 depots de 480 000 FCFA en 24h dans 2 agences"
        },
        {
          "rule": "unusual_amount",
          "score": 25,
          "description": "Montant total 6x superieur a la moyenne mensuelle"
        },
        {
          "rule": "pep_flag",
          "score": 20,
          "description": "Client identifie comme PPE"
        }
      ],
      "justification": "Le client Amadou Kone a effectue 4 depots successifs de 480 000 FCFA le 20/08/2024 dans deux agences differentes (Cotonou Centre et Godomey), totalisant 1 920 000 FCFA. Chaque depot pris isolement reste sous le seuil de declaration de 500 000 FCFA, mais le cumul revele un pattern de structuring. Le montant total represents 6x ses transactions habituelles (moyenne: 320 000 FCFA/mois).",
      "status": "pending",
      "notes": null,
      "reviewed_at": null,
      "reviewed_by": null,
      "created_at": "2024-08-20T09:05:00Z",
      "updated_at": "2024-08-20T09:05:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 23,
    "pages": 2
  },
  "stats": {
    "pending": 12,
    "confirmed": 8,
    "rejected": 3,
    "total": 23
  }
}
```

**Types des champs alert :**
| Champ | Type | Nullable | Description |
|-------|------|----------|-------------|
| `id` | string (uuid) | Non | Identifiant unique |
| `client_id` | string (uuid) | Non | FK vers client |
| `client_name` | string | Non | Nom complet du client (precompute) |
| `transaction_id` | string (uuid) | Oui | FK vers transaction (null si alerte client) |
| `risk_level` | string | Non | `low` / `medium` / `high` |
| `risk_score` | integer | Non | 0-100 |
| `rule_triggered` | string | Non | Principale regle declenchee |
| `rules_detail` | array | Non | Toutes les regles avec score et description |
| `justification` | string | Non | Texte auto-genere |
| `status` | string | Non | `pending` / `confirmed` / `rejected` / `filed` |
| `notes` | string | Oui | Notes du compliance officer |
| `reviewed_at` | string (ISO datetime) | Oui | Date de decision |
| `reviewed_by` | string | Oui | Qui a decide |
| `created_at` | string (ISO datetime) | Non | Date de creation |
| `updated_at` | string (ISO datetime) | Non | Derniere mise a jour |

### GET /api/alerts/:id

**Reponse 200 :** Objet alert unique (meme schema que dans la liste).

**Erreurs :**
- 404 : `{ "error": "Alerte non trouvee" }`

### PUT /api/alerts/:id/validate

**Request Body :**
```json
{
  "notes": "string (optionnel)"
}
```

**Reponse 200 :**
```json
{
  "alert": {
    "id": "550e8400-e29b-41d4-a716-446655440020",
    "status": "confirmed",
    "notes": "Transaction suspecte confirmee",
    "reviewed_at": "2024-08-23T10:00:00Z",
    "reviewed_by": "system",
    ...
  },
  "declaration_draft": {
    "id": "550e8400-e29b-41d4-a716-446655440030",
    "alert_id": "550e8400-e29b-41d4-a716-446655440020",
    "client_id": "550e8400-e29b-41d4-a716-446655440000",
    "content": "DECLARATION DE TRANSCATION SUSPECTE\n\nAu titre de l'article 48 de l'Instruction BCEAO n.007...\n\n1. IDENTIFICATION DU CLIENT\nNom : Amadou Kone\nCompte : ACC-001\n\n2. FAITS OBSERVES\nLe client a effectue 4 depots successifs...\n\n3. JUSTIFICATION\nStructuring detecte par le systeme...\n\n4. PIECES JOINTES\n- Releves de compte\n- Fiches de depot",
    "format": "central",
    "status": "draft",
    "submitted_at": null,
    "created_at": "2024-08-23T10:00:00Z",
    "updated_at": "2024-08-23T10:00:00Z"
  }
}
```

**Effets de bord :**
- Le statut de l'alerte passe de `pending` a `confirmed`
- Une declaration CENTIF est automatiquement generee

**Erreurs :**
- 404 : Alerte non trouvee
- 400 : Alerte deja traitee (statut != pending)

### PUT /api/alerts/:id/reject

**Request Body :**
```json
{
  "reason": "string (required, min 1 char)"
}
```

**Reponse 200 :**
```json
{
  "alert": {
    "id": "550e8400-e29b-41d4-a716-446655440020",
    "status": "rejected",
    "notes": "Transaction legitime - remise de salaire",
    "reviewed_at": "2024-08-23T10:00:00Z",
    "reviewed_by": "system",
    ...
  }
}
```

**Erreurs :**
- 404 : Alerte non trouvee
- 400 : Alerte deja traitee
- 400 : Champ `reason` manquant

### GET /api/alerts/stats

Pas de parametres.

**Reponse 200 :**
```json
{
  "total_alerts": 23,
  "by_risk_level": {
    "low": 10,
    "medium": 8,
    "high": 5
  },
  "by_status": {
    "pending": 12,
    "confirmed": 8,
    "rejected": 3,
    "filed": 0
  },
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

## 6. Declarations

### GET /api/declarations

**Query Parameters :**
| Parametre | Type | Defaut | Description |
|-----------|------|--------|-------------|
| `page` | integer | 1 | Numero de page |
| `limit` | integer | 20 | Resultats par page |
| `status` | string | null | `draft`, `ready`, `submitted` |

**Reponse 200 :**
```json
{
  "declarations": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440030",
      "alert_id": "550e8400-e29b-41d4-a716-446655440020",
      "client_id": "550e8400-e29b-41d4-a716-446655440000",
      "client_name": "Amadou Kone",
      "alert_risk_level": "high",
      "content": "DECLARATION DE TRANSCATION SUSPECTE...",
      "format": "central",
      "status": "draft",
      "submitted_at": null,
      "created_at": "2024-08-23T10:00:00Z",
      "updated_at": "2024-08-23T10:00:00Z"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 8, "pages": 1 }
}
```

### GET /api/declarations/:id

**Reponse 200 :** Objet declaration unique avec `alert` et `client` imbriques.

### PUT /api/declarations/:id

**Request Body :**
```json
{
  "content": "string (contenu edite par le compliance officer)",
  "notes": "string (optionnel)"
}
```

**Reponse 200 :** Declaration mise a jour.

### POST /api/declarations/:id/submit

Pas de body.

**Reponse 200 :**
```json
{
  "declaration": {
    "status": "submitted",
    "submitted_at": "2024-08-23T12:00:00Z",
    ...
  }
}
```

**Effets de bord :**
- Le statut de l'alerte associee passe a `filed`
- Le statut de la declaration passe a `submitted`

---

## 7. Sanctions

### GET /api/sanctions

**Query Parameters :**
| Parametre | Type | Defaut | Description |
|-----------|------|--------|-------------|
| `page` | integer | 1 | Numero de page |
| `limit` | integer | 50 | Resultats par page |
| `type` | string | null | `person`, `entity` |
| `status` | string | null | `active`, `inactive` |

**Reponse 200 :**
```json
{
  "sanctions": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440040",
      "name": "Amidou Zoumarou",
      "aliases": ["Amidou Zoumarrou", "Hamidou Zoumarou", "Amidou Zoumaro"],
      "type": "person",
      "country": "Benin",
      "list_source": "GIABA",
      "reason": "Soupcon de blanchiment d'argent",
      "status": "active",
      "added_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": { "page": 1, "limit": 50, "total": 10, "pages": 1 }
}
```

### GET /api/sanctions/check/:name

**Parametre de route :**
| Parametre | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom a verifier (URL encode si necessaire) |

**Reponse 200 :**
```json
{
  "matches": [
    {
      "sanction_id": "550e8400-e29b-41d4-a716-446655440040",
      "name": "Amidou Zoumarou",
      "similarity_score": 0.92,
      "status": "active",
      "reason": "Personne sur liste GIABA",
      "algorithm_scores": {
        "exact": 0.3,
        "fuzzy": 0.97,
        "phonetic": 0.95
      }
    }
  ],
  "has_match": true
}
```

### POST /api/sanctions/sync

Pas de body. Synchronise la liste de sanctions.

**Reponse 200 :**
```json
{
  "synced": true,
  "count": 10,
  "synced_at": "2024-08-23T10:00:00Z"
}
```

---

## 8. Enums et valeurs possibles

### risk_level
`low` | `medium` | `high`

### alert_status
`pending` | `confirmed` | `rejected` | `filed`

### transaction_type
`deposit` | `withdrawal` | `transfer`

### sanctions_type
`person` | `entity`

### sanctions_status
`active` | `inactive`

### declaration_status
`draft` | `ready` | `submitted`

### rule_triggered
`unusual_amount` | `structuring` | `velocity` | `sanctions_match` | `pep_flag` | `cumulative_balance`

---

## 9. Format des erreurs

### Validation Zod (400)
```json
{
  "error": "Validation error",
  "details": [
    { "field": "first_name", "message": "Le prenom est requis" },
    { "field": "amount", "message": "Le montant doit etre superieur a 0" }
  ]
}
```

### Ressource non trouvee (404)
```json
{
  "error": "Client non trouve"
}
```

### Conflit (409)
```json
{
  "error": "Ce national_id existe deja"
}
```

### Erreur serveur (500)
```json
{
  "error": "Erreur interne du serveur"
}
```
