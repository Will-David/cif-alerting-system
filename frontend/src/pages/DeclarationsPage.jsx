// DeclarationsPage — liste et édition des brouillons CENTIF
// Route : /declarations

import React, { useState, useEffect } from 'react';
import { FileText } from 'lucide-react';
import Header from '../components/layout/Header';
import DeclarationDraft from '../components/declarations/DeclarationDraft';
import {
  DeclStatusBadge,
  RiskBadge,
  Skeleton,
  EmptyState,
  ErrorBanner,
  Modal,
} from '../components/ui';
import { api } from '../lib/api';
import { MOCK_DECLARATIONS } from '../lib/mock';
import { formatDate, fromNow } from '../lib/utils';

const USE_MOCK = false;

const STATUS_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'draft', label: 'Brouillon' },
  { value: 'ready', label: 'Prêt' },
  { value: 'submitted', label: 'Envoyé' },
];

export default function DeclarationsPage() {
  const [declarations, setDeclarations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (USE_MOCK) {
          let filtered = MOCK_DECLARATIONS;
          if (statusFilter) filtered = filtered.filter((d) => d.status === statusFilter);
          setDeclarations(filtered);
        } else {
          const params = {};
          if (statusFilter) params.status = statusFilter;
          const data = await api.declarations.list(params);
          setDeclarations(data.declarations || []);
        }
      } catch {
        setError('Erreur de connexion au serveur');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [statusFilter]);

  const handleUpdate = (updated) => {
    setDeclarations((prev) =>
      prev.map((d) => (d.id === updated.id ? updated : d))
    );
    setSelected(updated);
  };

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Déclarations CENTIF"
        subtitle="Brouillons de déclarations de soupçon"
      />

      <div className="page-content space-y-4">
        <ErrorBanner message={error} />

        {/* Filtre statut */}
        <div className="flex items-center gap-2">
          {STATUS_OPTIONS.map((o) => (
            <button
              key={o.value}
              id={`decl-filter-${o.value || 'all'}`}
              className={`text-xs px-3 py-1.5 rounded border transition-colors ${
                statusFilter === o.value
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
              }`}
              onClick={() => setStatusFilter(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>

        {/* Liste déclarations */}
        <div className="card divide-y divide-gray-100">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-4 flex gap-3">
                <Skeleton className="w-8 h-8 rounded" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-64" />
                </div>
              </div>
            ))
          ) : declarations.length === 0 ? (
            <EmptyState
              icon={<FileText size={32} />}
              title="Aucune déclaration"
              description="Les déclarations sont générées lors de la confirmation d'une alerte."
            />
          ) : (
            declarations.map((decl) => (
              <div
                key={decl.id}
                className="p-4 flex items-start gap-4 hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => { setSelected(decl); setModalOpen(true); }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && (() => { setSelected(decl); setModalOpen(true); })()}
                aria-label={`Voir la déclaration pour ${decl.client_name}`}
              >
                {/* Icône */}
                <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center shrink-0">
                  <FileText size={14} className="text-gray-500" />
                </div>

                {/* Contenu */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-gray-900">{decl.client_name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {decl.alert_risk_level && <RiskBadge level={decl.alert_risk_level} />}
                      <DeclStatusBadge status={decl.status} />
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    Alerte #{decl.alert_id} · {fromNow(decl.created_at)}
                  </div>
                  {decl.submitted_at && (
                    <div className="text-xs text-gray-400 mt-0.5">
                      Soumis le {formatDate(decl.submitted_at)}
                    </div>
                  )}
                </div>

                <span className="text-xs text-gray-400 shrink-0 self-center">→</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal éditeur */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelected(null); }}
        title={selected ? `Déclaration — ${selected.client_name}` : ''}
      >
        {selected && (
          <DeclarationDraft
            declaration={selected}
            onUpdate={handleUpdate}
          />
        )}
      </Modal>
    </div>
  );
}
