// AlertDetailPage — vue détaillée d'une alerte
// Route : /alerts/:id

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, CheckCircle, XCircle } from 'lucide-react';
import Header from '../components/layout/Header';
import {
  Button,
  RiskBadge,
  StatusBadge,
  ScoreBar,
  Modal,
  ErrorBanner,
  Skeleton,
} from '../components/ui';
import { api } from '../lib/api';
import { MOCK_ALERTS, MOCK_CLIENTS } from '../lib/mock';
import {
  fromNow,
  formatDate,
  formatAmount,
  RULE_LABELS,
  TX_TYPE_LABELS,
} from '../lib/utils';

const USE_MOCK = false;

export default function AlertDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modales
  const [confirmModal, setConfirmModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [declarationDraft, setDeclarationDraft] = useState(null);
  const [declModal, setDeclModal] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (USE_MOCK) {
          const found = MOCK_ALERTS.find((a) => a.id === id);
          if (!found) throw { status: 404 };
          setAlert(found);
        } else {
          const data = await api.alerts.get(id);
          setAlert(data.alert || data);
        }
      } catch (err) {
        setError(err.status === 404 ? 'Alerte non trouvée' : 'Erreur de connexion au serveur');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  // Confirmer l'alerte
  const handleConfirm = async () => {
    setActionLoading(true);
    try {
      if (USE_MOCK) {
        setAlert((a) => ({ ...a, status: 'confirmed', notes, reviewed_at: new Date().toISOString() }));
        setDeclarationDraft({
          id: `d-${id}`,
          content: `DÉCLARATION DE SOUPÇON — CENTIF\n\nClient : ${alert.client_name}\nScore de risque : ${alert.risk_score}/100\n\n${alert.justification}`,
        });
        setDeclModal(true);
      } else {
        const data = await api.alerts.validate(id, notes);
        setAlert(data.alert);
        if (data.declaration_draft) {
          setDeclarationDraft(data.declaration_draft);
          setDeclModal(true);
        }
      }
      setConfirmModal(false);
    } catch {
      setError('Erreur lors de la confirmation');
    } finally {
      setActionLoading(false);
    }
  };

  // Rejeter l'alerte
  const handleReject = async () => {
    if (!reason.trim()) return;
    setActionLoading(true);
    try {
      if (USE_MOCK) {
        setAlert((a) => ({ ...a, status: 'rejected', notes: reason, reviewed_at: new Date().toISOString() }));
      } else {
        const data = await api.alerts.reject(id, reason);
        setAlert(data.alert || { ...alert, status: 'rejected' });
      }
      setRejectModal(false);
    } catch {
      setError('Erreur lors du rejet');
    } finally {
      setActionLoading(false);
    }
  };

  // Client lié
  const client = USE_MOCK ? MOCK_CLIENTS.find((c) => c.id === alert?.client_id) : null;

  if (loading) {
    return (
      <div className="flex flex-col h-full">
        <Header title="Détail alerte" />
        <div className="page-content space-y-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!alert) {
    return (
      <div className="flex flex-col h-full">
        <Header title="Alerte introuvable" />
        <div className="page-content">
          <ErrorBanner message={error || 'Alerte non trouvée'} />
          <Button variant="ghost" onClick={() => navigate('/alerts')}>
            <ArrowLeft size={14} /> Retour aux alertes
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Détail de l'alerte"
        subtitle={`Alerte #${alert.id} · ${fromNow(alert.created_at)}`}
        actions={
          <Button variant="ghost" size="sm" onClick={() => navigate('/alerts')}>
            <ArrowLeft size={14} /> Retour
          </Button>
        }
      />

      <div className="page-content space-y-5">
        <ErrorBanner message={error} />

        {/* En-tête alerte */}
        <div className="card p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <RiskBadge level={alert.risk_level} />
              <StatusBadge status={alert.status} />
              {alert.status !== 'pending' && alert.reviewed_at && (
                <span className="text-xs text-gray-400">
                  Examinée le {formatDate(alert.reviewed_at)}
                </span>
              )}
            </div>
            <div className="text-right">
              <div className="text-2xl font-semibold text-gray-900">{alert.risk_score}<span className="text-sm font-normal text-gray-400">/100</span></div>
              <div className="text-xs text-gray-400 mt-0.5">Score de risque</div>
            </div>
          </div>
          <div className="mt-3">
            <ScoreBar score={alert.risk_score} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Informations client */}
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <User size={14} className="text-gray-400" />
              <h3 className="text-sm font-semibold">Client concerné</h3>
            </div>
            <div className="card-body space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Nom</span>
                <span className="font-medium text-gray-900">{alert.client_name}</span>
              </div>
              {client && (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Téléphone</span>
                    <span className="text-gray-700">{client.phone || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Adresse</span>
                    <span className="text-gray-700 text-right max-w-40 truncate">{client.address || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Solde total</span>
                    <span className="text-gray-700">{formatAmount(client.total_balance)}</span>
                  </div>
                  {client.is_pep && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">PPE</span>
                      <span className="text-orange-600 font-medium">{client.pep_function}</span>
                    </div>
                  )}
                </>
              )}
              <button
                id="alert-detail-view-client"
                className="text-xs text-gray-500 hover:text-gray-900 underline mt-1 transition-colors"
                onClick={() => navigate(`/clients/${alert.client_id}`)}
              >
                Voir le profil client →
              </button>
            </div>
          </div>

          {/* Règles déclenchées */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-sm font-semibold">Règles déclenchées</h3>
            </div>
            <div className="card-body space-y-3">
              {(alert.rules_detail || []).map((r, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="text-xs font-semibold text-gray-900 bg-gray-100 px-2 py-0.5 rounded whitespace-nowrap">
                    +{r.score} pts
                  </span>
                  <div>
                    <div className="text-xs font-medium text-gray-900">
                      {RULE_LABELS[r.rule] || r.rule}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">{r.description}</div>
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-gray-100 flex justify-between text-sm">
                <span className="text-gray-500">Score total</span>
                <span className="font-semibold text-gray-900">{alert.risk_score}/100</span>
              </div>
            </div>
          </div>
        </div>

        {/* Justification */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold">Justification auto-générée</h3>
          </div>
          <div className="card-body">
            <p className="text-sm text-gray-700 leading-relaxed">{alert.justification}</p>
          </div>
        </div>

        {/* Notes si examinée */}
        {alert.notes && (
          <div className="card">
            <div className="card-header">
              <h3 className="text-sm font-semibold">Notes du compliance officer</h3>
            </div>
            <div className="card-body">
              <p className="text-sm text-gray-700">{alert.notes}</p>
            </div>
          </div>
        )}

        {/* Actions */}
        {alert.status === 'pending' && (
          <div className="flex items-center gap-3 justify-end pb-2">
            <Button
              id="alert-reject-btn"
              variant="secondary"
              onClick={() => setRejectModal(true)}
            >
              <XCircle size={14} />
              Rejeter l'alerte
            </Button>
            <Button
              id="alert-confirm-btn"
              variant="primary"
              onClick={() => setConfirmModal(true)}
            >
              <CheckCircle size={14} />
              Confirmer l'alerte
            </Button>
          </div>
        )}

        {alert.status === 'confirmed' && (
          <div className="flex justify-end">
            <Button
              id="alert-view-declaration"
              variant="secondary"
              onClick={() => navigate('/declarations')}
            >
              <ArrowLeft size={14} />
              Voir les déclarations
            </Button>
          </div>
        )}
      </div>

      {/* Modal confirmation */}
      <Modal
        open={confirmModal}
        onClose={() => setConfirmModal(false)}
        title="Confirmer l'alerte"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            En confirmant cette alerte, un brouillon de déclaration CENTIF sera généré automatiquement.
          </p>
          <div>
            <label htmlFor="confirm-notes" className="label">Notes (optionnel)</label>
            <textarea
              id="confirm-notes"
              className="textarea"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observations du compliance officer…"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setConfirmModal(false)}>
              Annuler
            </Button>
            <Button
              id="confirm-alert-submit"
              variant="primary"
              onClick={handleConfirm}
              disabled={actionLoading}
            >
              {actionLoading ? 'Confirmation…' : 'Confirmer'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal rejet */}
      <Modal
        open={rejectModal}
        onClose={() => setRejectModal(false)}
        title="Rejeter l'alerte"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Veuillez indiquer le motif de rejet pour la traçabilité.
          </p>
          <div>
            <label htmlFor="reject-reason" className="label">
              Motif de rejet <span className="text-red-500">*</span>
            </label>
            <textarea
              id="reject-reason"
              className="textarea"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Expliquer pourquoi cette alerte est rejetée…"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setRejectModal(false)}>
              Annuler
            </Button>
            <Button
              id="reject-alert-submit"
              variant="danger"
              onClick={handleReject}
              disabled={actionLoading || !reason.trim()}
            >
              {actionLoading ? 'Rejet…' : 'Rejeter'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal déclaration générée */}
      <Modal
        open={declModal}
        onClose={() => setDeclModal(false)}
        title="Brouillon de déclaration généré"
      >
        <div className="space-y-4">
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 px-3 py-2 rounded">
            ✓ L'alerte a été confirmée. Un brouillon CENTIF a été généré.
          </p>
          <pre className="text-xs font-mono bg-gray-50 border border-gray-200 rounded p-3 overflow-auto max-h-48 text-gray-700 whitespace-pre-wrap">
            {declarationDraft?.content}
          </pre>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setDeclModal(false)}>
              Fermer
            </Button>
            <Button
              id="goto-declarations"
              variant="primary"
              onClick={() => { setDeclModal(false); navigate('/declarations'); }}
            >
              Voir les déclarations →
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
