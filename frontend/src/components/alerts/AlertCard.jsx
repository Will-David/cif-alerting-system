// AlertCard — carte individuelle d'alerte

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { RiskBadge, StatusBadge } from '../ui';
import { fromNow, RULE_LABELS } from '../../lib/utils';

export default function AlertCard({ alert }) {
  const navigate = useNavigate();

  return (
    <div
      className="alert-row"
      onClick={() => navigate(`/alerts/${alert.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/alerts/${alert.id}`)}
      aria-label={`Alerte de ${alert.client_name}`}
    >
      {/* Indicateur de risque */}
      <div
        className={`risk-dot mt-1.5 shrink-0 ${
          alert.risk_level === 'high'
            ? 'risk-dot-high'
            : alert.risk_level === 'medium'
            ? 'risk-dot-medium'
            : 'risk-dot-low'
        }`}
      />

      {/* Contenu */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-gray-900 truncate">{alert.client_name}</span>
          <div className="flex items-center gap-2 shrink-0">
            <RiskBadge level={alert.risk_level} />
            <StatusBadge status={alert.status} />
          </div>
        </div>
        <div className="text-xs text-gray-500 mt-0.5">
          {RULE_LABELS[alert.rule_triggered] || alert.rule_triggered} · Score {alert.risk_score}/100
        </div>
        <div className="text-xs text-gray-400 mt-0.5">{fromNow(alert.created_at)}</div>
      </div>
    </div>
  );
}
