// AlertList — liste des alertes avec filtres

import React, { useState, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';
import AlertCard from './AlertCard';
import { EmptyState, Skeleton, Pagination, ErrorBanner } from '../ui';
import { api } from '../../lib/api';
import { MOCK_ALERTS } from '../../lib/mock';

const USE_MOCK = false;

const RISK_OPTIONS = [
  { value: '', label: 'Tous les niveaux' },
  { value: 'high', label: 'Élevé' },
  { value: 'medium', label: 'Moyen' },
  { value: 'low', label: 'Faible' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'Tous les statuts' },
  { value: 'pending', label: 'En attente' },
  { value: 'confirmed', label: 'Confirmée' },
  { value: 'rejected', label: 'Rejetée' },
  { value: 'filed', label: 'Envoyée' },
];

export default function AlertList({ compact = false }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (USE_MOCK) {
        // Filtrage côté client sur les données mock
        let filtered = MOCK_ALERTS;
        if (riskFilter) filtered = filtered.filter((a) => a.risk_level === riskFilter);
        if (statusFilter) filtered = filtered.filter((a) => a.status === statusFilter);
        if (search) {
          filtered = filtered.filter((a) =>
            a.client_name.toLowerCase().includes(search.toLowerCase())
          );
        }
        const limit = compact ? 5 : 20;
        const start = (page - 1) * limit;
        setAlerts(filtered.slice(start, start + limit));
        setPagination({ page, pages: Math.ceil(filtered.length / limit), total: filtered.length });
      } else {
        const params = { page, limit: compact ? 5 : 20 };
        if (riskFilter) params.risk_level = riskFilter;
        if (statusFilter) params.status = statusFilter;
        const data = await api.alerts.list(params);
        setAlerts(data.alerts);
        setPagination(data.pagination);
      }
    } catch (err) {
      setError(err.status === 404 ? 'Ressource non trouvée' : 'Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  }, [page, riskFilter, statusFilter, search, compact]);

  useEffect(() => {
    load();
  }, [load]);

  const displayed = search && !USE_MOCK
    ? alerts.filter((a) => a.client_name.toLowerCase().includes(search.toLowerCase()))
    : alerts;

  return (
    <div>
      {!compact && (
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          {/* Recherche */}
          <div className="relative flex-1 min-w-48">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              id="alerts-search"
              type="text"
              className="input pl-8"
              placeholder="Rechercher par nom client…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>

          {/* Filtre risque */}
          <div className="relative">
            <select
              id="alerts-risk-filter"
              className="select text-sm"
              value={riskFilter}
              onChange={(e) => { setRiskFilter(e.target.value); setPage(1); }}
            >
              {RISK_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Filtre statut */}
          <div className="relative">
            <select
              id="alerts-status-filter"
              className="select text-sm"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      <ErrorBanner message={error} />

      <div className="card divide-y divide-gray-100">
        {loading ? (
          Array.from({ length: compact ? 3 : 5 }).map((_, i) => (
            <div key={i} className="p-4 flex items-start gap-4">
              <Skeleton className="w-2 h-2 rounded-full mt-1.5" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-64" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))
        ) : displayed.length === 0 ? (
          <EmptyState
            title="Aucune alerte"
            description="Aucune alerte ne correspond aux filtres sélectionnés."
          />
        ) : (
          displayed.map((alert) => <AlertCard key={alert.id} alert={alert} />)
        )}
      </div>

      {!compact && <Pagination page={page} pages={pagination.pages} onPage={setPage} />}
    </div>
  );
}
