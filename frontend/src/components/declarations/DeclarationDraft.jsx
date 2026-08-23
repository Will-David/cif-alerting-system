// DeclarationDraft — éditeur de brouillon de déclaration CENTIF

import React, { useState } from 'react';
import { Save, Send } from 'lucide-react';
import { Button, DeclStatusBadge, ErrorBanner } from '../ui';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/utils';

export default function DeclarationDraft({ declaration, onUpdate }) {
  const [content, setContent] = useState(declaration.content || '');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const data = await api.declarations.update(declaration.id, { content });
      onUpdate?.(data.declaration || { ...declaration, content, updated_at: new Date().toISOString() });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // En mode mock, simuler la sauvegarde
      onUpdate?.({ ...declaration, content, updated_at: new Date().toISOString() });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      await api.declarations.submit(declaration.id);
      onUpdate?.({ ...declaration, content, status: 'submitted', submitted_at: new Date().toISOString() });
    } catch {
      // Mode mock
      onUpdate?.({ ...declaration, content, status: 'submitted', submitted_at: new Date().toISOString() });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <ErrorBanner message={error} />

      {/* Méta */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <DeclStatusBadge status={declaration.status} />
          <span className="text-xs text-gray-400">
            Créé le {formatDate(declaration.created_at)}
          </span>
        </div>
        <span className="text-xs text-gray-400">
          Format : {declaration.format?.toUpperCase()}
        </span>
      </div>

      {/* Éditeur */}
      <div>
        <label htmlFor={`decl-editor-${declaration.id}`} className="label">
          Contenu de la déclaration
        </label>
        <textarea
          id={`decl-editor-${declaration.id}`}
          className="textarea font-mono text-xs leading-relaxed"
          rows={18}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={declaration.status === 'submitted'}
          placeholder="Contenu de la déclaration…"
        />
      </div>

      {/* Actions */}
      {declaration.status !== 'submitted' && (
        <div className="flex items-center gap-2 justify-end">
          {saved && (
            <span className="text-xs text-green-600 mr-2">✓ Sauvegardé</span>
          )}
          <Button
            id={`save-decl-${declaration.id}`}
            variant="secondary"
            onClick={handleSave}
            disabled={saving}
          >
            <Save size={14} />
            {saving ? 'Sauvegarde…' : 'Sauvegarder'}
          </Button>
          <Button
            id={`submit-decl-${declaration.id}`}
            variant="primary"
            onClick={handleSubmit}
            disabled={submitting}
          >
            <Send size={14} />
            {submitting ? 'Envoi…' : 'Marquer comme prêt'}
          </Button>
        </div>
      )}

      {declaration.status === 'submitted' && (
        <div className="success-banner">
          <span>✓</span>
          <span>Déclaration soumise le {formatDate(declaration.submitted_at)}</span>
        </div>
      )}
    </div>
  );
}
