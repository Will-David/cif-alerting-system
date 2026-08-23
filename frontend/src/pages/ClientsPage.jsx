// ClientsPage — liste et détail des clients
// Route : /clients

import React, { useState, useEffect, useCallback } from 'react';
import { Search, User } from 'lucide-react';
import Header from '../components/layout/Header';
import {
  RiskBadge,
  Skeleton,
  EmptyState,
  ErrorBanner,
  Pagination,
  Modal,
  Button,
} from '../components/ui';
import { api } from '../lib/api';
import { MOCK_CLIENTS, MOCK_TRANSACTIONS, MOCK_ALERTS } from '../lib/mock';
import {
  formatAmount,
  formatDate,
  fromNow,
  TX_TYPE_LABELS,
  RULE_LABELS,
  riskBadgeClass,
  statusBadgeClass,
} from '../lib/utils';
import { cn } from '../lib/utils';

const USE_MOCK = false;

const RISK_OPTIONS = [
  { value: '', label: 'Tous les niveaux' },
  { value: 'high', label: 'Élevé' },
  { value: 'medium', label: 'Moyen' },
  { value: 'low', label: 'Faible' },
];

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [selected, setSelected] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [clientDetail, setClientDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (USE_MOCK) {
        let filtered = MOCK_CLIENTS;
        if (riskFilter) filtered = filtered.filter((c) => c.risk_level === riskFilter);
        if (search) {
          filtered = filtered.filter((c) =>
            `${c.first_name} ${c.last_name}`.toLowerCase().includes(search.toLowerCase())
          );
        }
        const limit = 20;
        const start = (page - 1) * limit;
        setClients(filtered.slice(start, start + limit));
        setPagination({ page, pages: Math.ceil(filtered.length / limit), total: filtered.length });
      } else {
        const params = { page, limit: 20 };
        if (riskFilter) params.risk_level = riskFilter;
        if (search) params.search = search;
        const data = await api.clients.list(params);
        setClients(data.clients);
        setPagination(data.pagination);
      }
    } catch {
      setError('Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  }, [page, riskFilter, search]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (client) => {
    setSelected(client);
    setModalOpen(true);
    setDetailLoading(true);
    try {
      if (USE_MOCK) {
        const txs = MOCK_TRANSACTIONS.filter((t) => t.client_id === client.id);
        const alerts = MOCK_ALERTS.filter((a) => a.client_id === client.id);
        setClientDetail({ client, transactions: txs, alerts, total_balance: client.total_balance });
      } else {
        const data = await api.clients.get(client.id);
        setClientDetail(data);
      }
    } catch {
      setClientDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Clients"
        subtitle={`${pagination.total} clients enregistrés`}
      />

      <div className="page-content">
        <ErrorBanner message={error} />

        {/* Filtres */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1 min-w-48">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              id="clients-search"
              type="text"
              className="input pl-8"
              placeholder="Rechercher un client…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select
            id="clients-risk-filter"
            className="select text-sm"
            value={riskFilter}
            onChange={(e) => { setRiskFilter(e.target.value); setPage(1); }}
          >
            {RISK_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Niveau de risque</th>
                <th>Score</th>
                <th>Comptes</th>
                <th>Solde total</th>
                <th>Créé le</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j}><Skeleton className="h-4 w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState title="Aucun client trouvé" />
                  </td>
                </tr>
              ) : (
                clients.map((client) => (
                  <tr
                    key={client.id}
                    className="cursor-pointer"
                    onClick={() => openDetail(client)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && openDetail(client)}
                    aria-label={`Voir le client ${client.first_name} ${client.last_name}`}
                  >
                    <td>
                      <div className="flex items-center gap-2">
                        <User size={14} className="text-gray-300 shrink-0" />
                        <div>
                          <div className="font-medium text-gray-900">
                            {client.first_name} {client.last_name}
                          </div>
                          {client.is_pep && (
                            <div className="text-[10px] text-orange-600 font-medium">PPE</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td><RiskBadge level={client.risk_level} /></td>
                    <td>
                      <span className="text-sm font-medium text-gray-900">{client.risk_score}</span>
                      <span className="text-xs text-gray-400">/100</span>
                    </td>
                    <td className="text-gray-600">{client.account_numbers?.length ?? 0}</td>
                    <td className="text-gray-700">{formatAmount(client.total_balance)}</td>
                    <td className="text-gray-400 text-xs">{formatDate(client.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={page} pages={pagination.pages} onPage={setPage} />
      </div>

      {/* Modal détail client */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setClientDetail(null); }}
        title={selected ? `${selected.first_name} ${selected.last_name}` : ''}
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : clientDetail ? (
          <div className="space-y-5 text-sm">
            {/* Infos perso */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Informations</h4>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {[
                  ['Téléphone', clientDetail.client?.phone],
                  ['Adresse', clientDetail.client?.address],
                  ['ID national', clientDetail.client?.national_id],
                  ['Date de naissance', clientDetail.client?.date_of_birth],
                  ['Solde total', formatAmount(clientDetail.total_balance)],
                  ['Comptes', (clientDetail.client?.account_numbers || []).join(', ')],
                ].map(([label, val]) => (
                  <div key={label}>
                    <span className="text-gray-400">{label} : </span>
                    <span className="text-gray-700">{val || '—'}</span>
                  </div>
                ))}
              </div>
              {clientDetail.client?.is_pep && (
                <div className="mt-1 text-orange-600 font-medium">
                  PPE — {clientDetail.client.pep_function}
                </div>
              )}
            </div>

            {/* Transactions */}
            <div>
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Transactions récentes ({clientDetail.transactions?.length ?? 0})
              </h4>
              {clientDetail.transactions?.length === 0 ? (
                <p className="text-gray-400 text-xs">Aucune transaction</p>
              ) : (
                <div className="space-y-1.5">
                  {(clientDetail.transactions || []).slice(0, 5).map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0"
                    >
                      <div>
                        <span className="text-gray-700 font-medium">
                          {TX_TYPE_LABELS[tx.type] || tx.type}
                        </span>
                        {tx.branch && (
                          <span className="text-gray-400 ml-2 text-xs">· {tx.branch}</span>
                        )}
                        <div className="text-[10px] text-gray-400">{formatDate(tx.date)}</div>
                      </div>
                      <div className="text-right">
                        <div className={cn(
                          'font-medium',
                          tx.type === 'deposit' ? 'text-green-700' :
                          tx.type === 'withdrawal' ? 'text-red-600' : 'text-gray-700'
                        )}>
                          {tx.type === 'deposit' ? '+' : tx.type === 'withdrawal' ? '−' : ''}
                          {formatAmount(tx.amount)}
                        </div>
                        {tx.is_suspicious && (
                          <span className="text-[10px] text-red-500 font-medium">⚠ Suspecte</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Alertes liées */}
            <div>
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Alertes ({clientDetail.alerts?.length ?? 0})
              </h4>
              {clientDetail.alerts?.length === 0 ? (
                <p className="text-gray-400 text-xs">Aucune alerte</p>
              ) : (
                <div className="space-y-1.5">
                  {(clientDetail.alerts || []).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0"
                    >
                      <div>
                        <span className="text-gray-700">
                          {RULE_LABELS[a.rule_triggered] || a.rule_triggered}
                        </span>
                        <div className="text-[10px] text-gray-400">{fromNow(a.created_at)}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <RiskBadge level={a.risk_level} />
                        <span className={cn('badge', statusBadgeClass(a.status))}>
                          {a.status === 'pending' ? 'En attente' : a.status === 'confirmed' ? 'Confirmée' : a.status === 'rejected' ? 'Rejetée' : 'Envoyée'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500">Impossible de charger le détail du client.</p>
        )}
      </Modal>
    </div>
  );
}
