// DashboardPage — écran d'accueil du compliance officer
// Route : /

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/layout/Header';
import StatsCards from '../components/dashboard/StatsCards';
import RiskChart from '../components/dashboard/Charts';
import AlertCard from '../components/alerts/AlertCard';
import { Skeleton, ErrorBanner } from '../components/ui';
import { api } from '../lib/api';
import { MOCK_DASHBOARD } from '../lib/mock';

const USE_MOCK = false;

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = USE_MOCK ? MOCK_DASHBOARD : await api.dashboard.get();
        setData(res);
      } catch {
        setError('Impossible de contacter le serveur');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Dashboard"
        subtitle="Vue d'ensemble du système de détection AML/FT"
      />

      <div className="page-content space-y-6">
        <ErrorBanner message={error} />

        {/* Stats cards */}
        <StatsCards data={data} loading={loading} />

        {/* Graphique + Alertes récentes */}
        <div className="grid grid-cols-3 gap-4">
          {/* Graphique */}
          <div>
            {loading ? (
              <div className="card p-5 space-y-3">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-full" />
              </div>
            ) : (
              <RiskChart data={data?.risk_distribution} />
            )}
          </div>

          {/* Alertes récentes */}
          <div className="col-span-2">
            <div className="card">
              <div className="card-header flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Alertes récentes</h3>
                <button
                  id="dashboard-see-all-alerts"
                  className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
                  onClick={() => navigate('/alerts')}
                >
                  Voir toutes →
                </button>
              </div>

              <div className="divide-y divide-gray-100">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="p-4 flex gap-3">
                      <Skeleton className="w-2 h-2 rounded-full mt-1.5" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-56" />
                      </div>
                    </div>
                  ))
                ) : data?.recent_alerts?.length === 0 ? (
                  <div className="p-6 text-center text-sm text-gray-400">Aucune alerte récente</div>
                ) : (
                  (data?.recent_alerts || []).map((alert) => (
                    <AlertCard key={alert.id} alert={alert} />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Stats mensuelles */}
        {data && (
          <div className="card">
            <div className="card-header">
              <h3 className="text-sm font-semibold text-gray-900">Activité mensuelle</h3>
            </div>
            <div className="card-body">
              <div className="grid grid-cols-3 gap-6 text-center">
                <div>
                  <div className="text-xl font-semibold text-gray-900">
                    {data.monthly_stats?.transactions ?? '—'}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">Transactions</div>
                </div>
                <div>
                  <div className="text-xl font-semibold text-gray-900">
                    {data.monthly_stats?.alerts_generated ?? '—'}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">Alertes générées</div>
                </div>
                <div>
                  <div className="text-xl font-semibold text-gray-900">
                    {data.monthly_stats?.declarations_filed ?? '—'}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">Déclarations envoyées</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
