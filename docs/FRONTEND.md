# Frontend React -- CIF Alerting System

## 1. Stack technique

| Composant | Technologie | Role |
|-----------|-------------|------|
| Framework | React 18 | UI library |
| Build | Vite 5 | Bundler rapide |
| Routing | React Router 6 | Navigation |
| Styles | TailwindCSS 3.4 | CSS utility-first |
| Icons | Lucide React | Icones vectorielles |
| Utils | date-fns, clsx | Dates, classes CSS |

## 2. Structure des pages

```
+---------------------------------------------------------+
|                    SIDEBAR (menu)                        |
|  +-------------------------------------------------+   |
|  |  Dashboard                                       |   |
|  |  Alertes (12 en attente)                        |   |
|  |  Clients                                         |   |
|  |  Declarations                                    |   |
|  +-------------------------------------------------+   |
|                                                         |
|  +-------------------------------------------------+   |
|  |  CONTENU PRINCIPAL (selon la page)              |   |
|  |                                                 |   |
|  |  Dashboard: Stats + alertes recentes            |   |
|  |  Alertes: Liste filtrable des alertes           |   |
|  |  Client: Detail client + transactions           |   |
|  |  Declaration: Edition brouillon CENTIF          |   |
|  +-------------------------------------------------+   |
+---------------------------------------------------------+
```

## 3. Pages et composants

### DashboardPage
L'ecran d'accueil du compliance officer.

```
DashboardPage
+-- StatsCards (4 cartes)
|   +-- Total alertes
|   +-- Alertes en attente
|   +-- Alertes haute priorite
|   +-- Clients a risque
+-- RecentAlerts (liste des 5 dernieres alertes)
|   +-- AlertCard (pour chaque alerte)
+-- RiskChart (repartition par niveau de risque)
```

### AlertsPage
Liste de toutes les alertes avec filtres.

```
AlertsPage
+-- FiltersBar
|   +-- SearchInput (recherche par nom client)
|   +-- RiskLevelFilter (faible/moyen/eleve)
|   +-- StatusFilter (en attente/confirmee/rejetee)
|   +-- DateRange (periode)
+-- AlertList
|   +-- AlertCard (pour chaque alerte)
|       +-- AlertBadge (niveau de risque)
|       +-- ClientInfo (nom, montant)
|       +-- RulesTriggered (regles declenchees)
|       +-- ActionButtons (valider/rejeter)
+-- Pagination
```

### AlertDetailPage
Detail d'une alerte specifique.

```
AlertDetailPage
+-- AlertHeader
|   +-- AlertBadge (niveau de risque)
|   +-- RiskScore (score numerique)
|   +-- StatusBadge (statut actuel)
+-- ClientInfo
|   +-- Nom complet
|   +-- Numero de compte
|   +-- Fonction PPE (si applicable)
|   +-- Historique de risque
+-- RulesDetail
|   +-- RuleItem (pour chaque regle declenchee)
|   |   +-- Nom de la regle
|   |   +-- Score contribue
|   |   +-- Description
|   +-- ScoreTotal
+-- JustificationCard
|   +-- Texte justification auto-genere
+-- TransactionsList
|   +-- Transactions liees a l'alerte
+-- ActionPanel
    +-- ConfirmButton --> "Confirmer l'alerte"
    +-- RejectButton --> "Rejeter l'alerte" (+ motif)
    +-- GenerateDeclaration --> "Generer declaration"
```

### ClientsPage
Liste et detail des clients.

```
ClientsPage
+-- SearchBar (recherche par nom)
+-- RiskFilter (faible/moyen/eleve)
+-- ClientList
|   +-- ClientRow (pour chaque client)
|       +-- Nom + Prenom
|       +-- Niveau de risque (badge)
|       +-- Score
|       +-- PPE (si applicable)
+-- ClientDetailModal
    +-- Informations personnelles
    +-- Comptes associes
    +-- Historique transactions
    +-- Alertes passees
```

### DeclarationsPage
Brouillons de declarations a editer.

```
DeclarationsPage
+-- DeclarationList
|   +-- DeclarationCard
|       +-- Statut (brouillon/pret/envoye)
|       +-- Client concerne
|       +-- Alerte associee
|       +-- Date de creation
+-- DeclarationEditor
|   +-- ContentEditable (texte edite)
|   +-- FormatInfo (format CENTIF requis)
|   +-- SaveButton
|   +-- SubmitButton --> "Marquer comme pret"
+-- DeclarationPreview
    +-- Apercu avant envoi
```

## 4. Composants UI reutilisables (ui/)

### AlertBadge.jsx
Affiche le niveau de risque avec couleurs.

| Niveau | Couleur | Texte |
|--------|---------|-------|
| `low` | Vert | "Faible" |
| `medium` | Orange | "Moyen" |
| `high` | Rouge | "Eleve" |

### StatusBadge.jsx
Affiche le statut d'une alerte.

| Statut | Couleur | Texte |
|--------|---------|-------|
| `pending` | Gris | "En attente" |
| `confirmed` | Vert | "Confirmee" |
| `rejected` | Rouge | "Rejetee" |
| `filed` | Bleu | "Envoyee" |

### Button.jsx
Boutons standardises.

Variants :
- `primary` : Action principale (valider, confirmer)
- `danger` : Action destructive (rejeter)
- `secondary` : Action secondaire
- `ghost` : Sans bordure

### Modal.jsx
Modale pour confirmations et details.

### DataTable.jsx
Tableau generique avec tri et pagination.

## 5. Communication API (lib/api.js)

```javascript
// Client API centralise
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const api = {
  clients: {
    list: (params) => fetch(`${API_BASE}/clients?${new URLSearchParams(params)}`),
    get: (id) => fetch(`${API_BASE}/clients/${id}`),
  },
  transactions: {
    list: (params) => fetch(`${API_BASE}/transactions?${new URLSearchParams(params)}`),
    create: (data) => fetch(`${API_BASE}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  },
  alerts: {
    list: (params) => fetch(`${API_BASE}/alerts?${new URLSearchParams(params)}`),
    get: (id) => fetch(`${API_BASE}/alerts/${id}`),
    validate: (id) => fetch(`${API_BASE}/alerts/${id}/validate`, { method: 'PUT' }),
    reject: (id, reason) => fetch(`${API_BASE}/alerts/${id}/reject`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    }),
  },
  declarations: {
    get: (id) => fetch(`${API_BASE}/declarations/${id}`),
    update: (id, data) => fetch(`${API_BASE}/declarations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  },
  dashboard: {
    get: () => fetch(`${API_BASE}/dashboard`),
  },
};
```

## 6. Theme et design

### Palette de couleurs

```javascript
// tailwind.config.js
colors: {
  risk: {
    low: '#22c55e',      // Vert
    medium: '#f97316',   // Orange
    high: '#ef4444',     // Rouge
  },
  status: {
    pending: '#6b7280',  // Gris
    confirmed: '#22c55e',// Vert
    rejected: '#ef4444', // Rouge
    filed: '#3b82f6',    // Bleu
  }
}
```

### Typographie

```css
/* Police principale */
font-family: 'Inter', system-ui, sans-serif;

/* Titres */
h1 { font-size: 2rem; font-weight: 700; }
h2 { font-size: 1.5rem; font-weight: 600; }
h3 { font-size: 1.25rem; font-weight: 600; }
```

### Espacement

Utiliser le systeme Tailwind : `p-4`, `m-2`, `gap-4`, etc.

## 7. Responsive

Le dashboard doit etre utilisable sur :
- **Desktop** (1200px+) : Layout complet avec sidebar
- **Tablette** (768px - 1199px) : Sidebar reduite aux icones
- **Mobile** (< 768px) : Menu hamburger, layout empile

## 8. Accessibilite

- Contraste suffisant (WCAG AA minimum)
- Labels associes aux inputs
- Navigation au clavier
- Textes alternatifs pour icones
- Focus visible

## 9. Performance

- **Lazy loading** des routes (`React.lazy`)
- **Pagination** cote client et serveur
- **Debounce** sur la recherche (300ms)
- **Skeletons** pendant le chargement

## 10. Routeurs

```jsx
// App.jsx
<Routes>
  <Route path="/" element={<DashboardPage />} />
  <Route path="/alerts" element={<AlertsPage />} />
  <Route path="/alerts/:id" element={<AlertDetailPage />} />
  <Route path="/clients" element={<ClientsPage />} />
  <Route path="/clients/:id" element={<ClientDetailPage />} />
  <Route path="/declarations" element={<DeclarationsPage />} />
  <Route path="/declarations/:id" element={<DeclarationDetailPage />} />
</Routes>
```
