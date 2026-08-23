# Frontend Source -- CIF Alerting System

## Vue d'ensemble

Ce dossier contient le code source React du dashboard de detection. L'architecture est organisee par domaine fonctionnel (pages, composants, lib).

## Structure

```
src/
+-- main.jsx              # Point d'entree React (rendu dans index.html)
+-- App.jsx               # Router principal avec React Router
+-- index.css             # Styles globaux + directives Tailwind
+-- components/
|   +-- layout/
|   |   +-- Sidebar.jsx   # Menu lateral de navigation
|   |   +-- Header.jsx    # En-tete de page
|   +-- alerts/
|   |   +-- AlertList.jsx     # Liste des alertes avec filtres
|   |   +-- AlertCard.jsx     # Carte individuelle d'alerte
|   |   +-- AlertDetail.jsx   # Vue detaillee d'une alerte
|   |   +-- AlertBadge.jsx    # Badge niveau de risque (vert/orange/rouge)
|   +-- dashboard/
|   |   +-- StatsCards.jsx    # 4 cartes de statistiques
|   |   +-- Charts.jsx        # Graphiques de repartition
|   +-- declarations/
|   |   +-- DeclarationDraft.jsx  # Editeur de brouillon CENTIF
|   +-- ui/
|       +-- Button.jsx        # Bouton standardise (primary/danger/secondary)
|       +-- Badge.jsx         # Badge generique
|       +-- Modal.jsx         # Fenetre modale
+-- pages/
|   +-- DashboardPage.jsx     # Ecran d'accueil (route: /)
|   +-- AlertsPage.jsx        # Liste des alertes (route: /alerts)
|   +-- AlertDetailPage.jsx   # Detail d'une alerte (route: /alerts/:id)
|   +-- ClientsPage.jsx       # Liste des clients (route: /clients)
|   +-- DeclarationsPage.jsx  # Brouillons (route: /declarations)
+-- lib/
    +-- api.js                # Client API centralise
    +-- utils.js              # Helpers (formatage dates, etc.)
```

## Fichiers detailles

### main.jsx
Point d'entree. Charge `<App />` dans le DOM.

### App.jsx
Definit les routes avec React Router :
```jsx
<Routes>
  <Route path="/" element={<DashboardPage />} />
  <Route path="/alerts" element={<AlertsPage />} />
  <Route path="/alerts/:id" element={<AlertDetailPage />} />
  <Route path="/clients" element={<ClientsPage />} />
  <Route path="/declarations" element={<DeclarationsPage />} />
</Routes>
```

### index.css
Contient les directives Tailwind :
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### components/
Composants React reutilisables, organises par domaine :

- **layout/** : Composants de mise en page (Sidebar, Header)
- **alerts/** : Composants liees aux alertes (liste, carte, detail, badge)
- **dashboard/** : Composants du tableau de bord (stats, graphiques)
- **declarations/** : Editeur de brouillons
- **ui/** : Composants UI generiques (boutons, badges, modales)

### pages/
Chaque page est un composant React qui correspond a une route. Les pages composent les composants et gerent les appels API.

### lib/
- **api.js** : Client API centralise. Tous les appels fetch passent par ce module.
- **utils.js** : Fonctions utilitaires (formatage de dates, troncature de texte, etc.).

## Flux d'execution

```
Navigateur
    |
    v
main.jsx --> App.jsx (Router)
    |
    v
DashboardPage.jsx
    |
    v
lib/api.js (fetch /api/dashboard)
    |
    v
Response JSON
    |
    v
StatsCards.jsx + AlertList.jsx (render)
    |
    v
DOM affiche
```

## Dependances

Voir `../package.json`. Dependances principales :

- `react` + `react-dom` -- UI library
- `react-router-dom` -- Routing
- `lucide-react` -- Icones
- `date-fns` -- Dates
- `clsx` -- Classes CSS conditionnelles
- `tailwind-merge` -- Fusion de classes Tailwind
