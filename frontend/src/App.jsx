// App.jsx — Router principal
// Conforme aux routes définies dans FRONTEND.md §10

import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import './index.css';

// Lazy loading des pages
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AlertsPage = lazy(() => import('./pages/AlertsPage'));
const AlertDetailPage = lazy(() => import('./pages/AlertDetailPage'));
const ClientsPage = lazy(() => import('./pages/ClientsPage'));
const DeclarationsPage = lazy(() => import('./pages/DeclarationsPage'));

function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-sm text-gray-400">Chargement…</div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/alerts/:id" element={<AlertDetailPage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/clients/:id" element={<ClientsPage />} />
              <Route path="/declarations" element={<DeclarationsPage />} />
              <Route path="/declarations/:id" element={<DeclarationsPage />} />
              <Route
                path="*"
                element={
                  <div className="flex-1 flex items-center justify-center flex-col gap-2">
                    <p className="text-2xl font-semibold text-gray-200">404</p>
                    <p className="text-sm text-gray-400">Page non trouvée</p>
                  </div>
                }
              />
            </Routes>
          </Suspense>
        </main>
      </div>
    </BrowserRouter>
  );
}
