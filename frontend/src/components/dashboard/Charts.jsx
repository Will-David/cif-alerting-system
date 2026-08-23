// Charts — répartition du risque (barres SVG simples, pas de librairie externe)

import React from 'react';

export default function RiskChart({ data }) {
  if (!data) return null;

  const { low = 0, medium = 0, high = 0 } = data;
  const total = low + medium + high || 1;

  const bars = [
    { label: 'Faible', value: low, color: '#22c55e', pct: Math.round((low / total) * 100) },
    { label: 'Moyen', value: medium, color: '#f97316', pct: Math.round((medium / total) * 100) },
    { label: 'Élevé', value: high, color: '#ef4444', pct: Math.round((high / total) * 100) },
  ];

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-sm font-semibold text-gray-900">Répartition par niveau de risque</h3>
      </div>
      <div className="card-body space-y-3">
        {bars.map((bar) => (
          <div key={bar.label}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-600">{bar.label}</span>
              <span className="text-xs font-medium text-gray-900">
                {bar.value} clients ({bar.pct}%)
              </span>
            </div>
            <div className="score-bar-track">
              <div
                className="score-bar-fill"
                style={{ width: `${bar.pct}%`, backgroundColor: bar.color }}
              />
            </div>
          </div>
        ))}

        {/* Mini légende totaux */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <span className="text-xs text-gray-400">Total clients</span>
          <span className="text-sm font-semibold text-gray-900">{total}</span>
        </div>
      </div>
    </div>
  );
}
