// Utilitaires partagés

import { formatDistanceToNow, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Fusion classes Tailwind
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Formatage date relative : "il y a 2h"
export function fromNow(dateStr) {
  if (!dateStr) return '—';
  return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: fr });
}

// Formatage date absolue : "20/08/2024 09:05"
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return format(new Date(dateStr), 'dd/MM/yyyy HH:mm');
}

// Formatage montant FCFA
export function formatAmount(amount) {
  if (amount == null) return '—';
  return new Intl.NumberFormat('fr-FR').format(amount) + ' FCFA';
}

// Labels risque
export const RISK_LABELS = {
  low: 'Faible',
  medium: 'Moyen',
  high: 'Élevé',
};

// Labels statut alerte
export const STATUS_LABELS = {
  pending: 'En attente',
  confirmed: 'Confirmée',
  rejected: 'Rejetée',
  filed: 'Envoyée',
};

// Labels statut déclaration
export const DECL_STATUS_LABELS = {
  draft: 'Brouillon',
  ready: 'Prêt',
  submitted: 'Envoyé',
};

// Labels règles
export const RULE_LABELS = {
  unusual_amount: 'Montant inhabituel',
  structuring: 'Structuring',
  velocity: 'Vélocité anormale',
  sanctions_match: 'Liste de sanctions',
  pep_flag: 'Client PPE',
  cumulative_balance: 'Solde global cumulé',
};

// Labels type transaction
export const TX_TYPE_LABELS = {
  deposit: 'Dépôt',
  withdrawal: 'Retrait',
  transfer: 'Virement',
};

// Classe badge par niveau de risque
export function riskBadgeClass(level) {
  return {
    high: 'badge-high',
    medium: 'badge-medium',
    low: 'badge-low',
  }[level] || 'badge-pending';
}

// Classe badge par statut alerte
export function statusBadgeClass(status) {
  return {
    pending: 'badge-pending',
    confirmed: 'badge-confirmed',
    rejected: 'badge-rejected',
    filed: 'badge-filed',
  }[status] || 'badge-pending';
}

// Classe badge par statut déclaration
export function declBadgeClass(status) {
  return {
    draft: 'badge-draft',
    ready: 'badge-ready',
    submitted: 'badge-submitted',
  }[status] || 'badge-draft';
}

// Classe point de risque
export function riskDotClass(level) {
  return {
    high: 'risk-dot-high',
    medium: 'risk-dot-medium',
    low: 'risk-dot-low',
  }[level] || 'risk-dot-low';
}

// Couleur barre de score
export function scoreBarColor(score) {
  if (score >= 61) return 'bg-red-500';
  if (score >= 21) return 'bg-orange-500';
  return 'bg-green-500';
}
