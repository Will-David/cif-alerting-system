// StatsCards — 4 cartes de statistiques du dashboard

import React from 'react';
import { AlertTriangle, Users, TrendingUp, FileText } from 'lucide-react';
import { Skeleton } from '../ui';

function StatCard({ icon: Icon, label, value, sub, loading }) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="stat-label">{label}</div>
          {loading ? (
            <Skeleton className="h-7 w-16 mt-2" />
          ) : (
            <div className="stat-value">{value}</div>
          )}
          {sub && !loading && (
            <div className="text-xs text-gray-400 mt-1">{sub}</div>
          )}
        </div>
        <div className="text-gray-300 ml-3">
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

export default function StatsCards({ data, loading }) {
  return (
    <div className="grid grid-cols-4 gap-4">
      <StatCard
        icon={Users}
        label="Clients total"
        value={data?.total_clients ?? '—'}
        sub={`${data?.risk_distribution?.high ?? 0} à risque élevé`}
        loading={loading}
      />
      <StatCard
        icon={AlertTriangle}
        label="Alertes en attente"
        value={data?.alerts_summary?.pending ?? '—'}
        sub="À examiner"
        loading={loading}
      />
      <StatCard
        icon={TrendingUp}
        label="Risque élevé"
        value={data?.alerts_summary?.high_risk ?? '—'}
        sub="Alertes prioritaires"
        loading={loading}
      />
      <StatCard
        icon={FileText}
        label="Déclarations ce mois"
        value={data?.monthly_stats?.declarations_filed ?? '—'}
        sub={`${data?.monthly_stats?.alerts_generated ?? 0} alertes générées`}
        loading={loading}
      />
    </div>
  );
}
