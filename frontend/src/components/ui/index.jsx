// Composants UI de base

import React from 'react';
import { cn } from '../../lib/utils';

// ── Button ─────────────────────────────────────────────────────────────
export function Button({ variant = 'primary', size = '', className, children, ...props }) {
  const base = cn(
    'btn',
    variant === 'primary' && 'btn-primary',
    variant === 'secondary' && 'btn-secondary',
    variant === 'danger' && 'btn-danger',
    variant === 'ghost' && 'btn-ghost',
    size === 'sm' && 'btn-sm',
    className
  );
  return (
    <button className={base} {...props}>
      {children}
    </button>
  );
}

// ── Badge générique ──────────────────────────────────────────────────
export function Badge({ className, children }) {
  return <span className={cn('badge', className)}>{children}</span>;
}

// ── Badge niveau de risque ───────────────────────────────────────────
export function RiskBadge({ level }) {
  const labels = { low: 'Faible', medium: 'Moyen', high: 'Élevé' };
  const cls = { low: 'badge-low', medium: 'badge-medium', high: 'badge-high' }[level] || 'badge-pending';
  return <span className={cn('badge', cls)}>{labels[level] || level}</span>;
}

// ── Badge statut alerte ───────────────────────────────────────────────
export function StatusBadge({ status }) {
  const labels = { pending: 'En attente', confirmed: 'Confirmée', rejected: 'Rejetée', filed: 'Envoyée' };
  const cls = {
    pending: 'badge-pending',
    confirmed: 'badge-confirmed',
    rejected: 'badge-rejected',
    filed: 'badge-filed',
  }[status] || 'badge-pending';
  return <span className={cn('badge', cls)}>{labels[status] || status}</span>;
}

// ── Badge statut déclaration ─────────────────────────────────────────
export function DeclStatusBadge({ status }) {
  const labels = { draft: 'Brouillon', ready: 'Prêt', submitted: 'Envoyé' };
  const cls = {
    draft: 'badge-draft',
    ready: 'badge-ready',
    submitted: 'badge-submitted',
  }[status] || 'badge-draft';
  return <span className={cn('badge', cls)}>{labels[status] || status}</span>;
}

// ── Modal ─────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors text-lg leading-none"
            aria-label="Fermer"
          >
            ×
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

// ── Score bar ─────────────────────────────────────────────────────────
export function ScoreBar({ score }) {
  const color = score >= 61 ? 'bg-red-500' : score >= 21 ? 'bg-orange-500' : 'bg-green-500';
  return (
    <div className="score-bar-track">
      <div
        className={cn('score-bar-fill', color)}
        style={{ width: `${Math.min(score, 100)}%` }}
      />
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────
export function EmptyState({ icon, title, description }) {
  return (
    <div className="empty-state">
      {icon && <div className="text-gray-300 mb-3">{icon}</div>}
      <p className="text-sm font-medium text-gray-500">{title}</p>
      {description && <p className="text-xs text-gray-400 mt-1">{description}</p>}
    </div>
  );
}

// ── Skeleton ───────────────────────────────────────────────────────────
export function Skeleton({ className }) {
  return <div className={cn('skeleton', className)} />;
}

// ── Error banner ───────────────────────────────────────────────────────
export function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div className="error-banner mb-4">
      <span>⚠</span>
      <span>{message}</span>
    </div>
  );
}

// ── Pagination ─────────────────────────────────────────────────────────
export function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="pagination justify-end">
      <button
        className="page-btn"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
      >
        ‹
      </button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          className={cn('page-btn', p === page && 'active')}
          onClick={() => onPage(p)}
        >
          {p}
        </button>
      ))}
      <button
        className="page-btn"
        onClick={() => onPage(page + 1)}
        disabled={page >= pages}
      >
        ›
      </button>
    </div>
  );
}
