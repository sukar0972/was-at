'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchTokens, createToken, deleteToken } from '@/lib/client';
import { ConfirmDialog } from './ConfirmDialog';
import { ShortcutTokenPanel } from './ShortcutSetup';
import { KeyIcon, ClipboardDocumentIcon, CheckIcon, PlusIcon, TrashIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

export function ApiTokens() {
  const queryClient = useQueryClient();
  const [newToken, setNewToken] = useState(null);
  const [copied, setCopied] = useState(null);
  const [revokeId, setRevokeId] = useState(null);

  const { data: tokens = [], isLoading } = useQuery({ queryKey: ['tokens'], queryFn: fetchTokens });

  const createMut = useMutation({
    mutationFn: () => createToken('API token'),
    onSuccess: (data) => { setNewToken(data); queryClient.invalidateQueries({ queryKey: ['tokens'] }); },
  });
  const deleteMut = useMutation({
    mutationFn: deleteToken,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tokens'] });
      setRevokeId(null);
    },
  });

  const copy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };
  const curlFor = (token) => `curl -X POST "${window.location.origin}/api/visits/hit" -H "Authorization: Bearer ${token}" -H "Content-Type: application/json" -d '{"name":"Gym"}'`;

  return (
    <div className="card">
      <div className="card-header py-3 d-flex align-items-center justify-content-between">
        <div>
          <h2 className="h6 mb-0 d-flex align-items-center gap-1"><KeyIcon className="vt-i-sm" />API tokens</h2>
          <p className="vt-xs text-body-secondary mb-0">Your iOS Shortcut token, plus any tokens for other scripts.</p>
        </div>
        <button type="button" onClick={() => { setNewToken(null); createMut.mutate(); }} disabled={createMut.isPending}
          className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1">
          <PlusIcon className="vt-i-xs" />New token
        </button>
      </div>

      {newToken && (
        <div className="card-body border-bottom">
          <div className="alert alert-warning mb-0 small">
            <div className="d-flex gap-2 mb-2">
              <ExclamationTriangleIcon className="vt-i-sm mt-1" />
              <div><strong>Copy this token now.</strong> You won&apos;t be able to see it again.</div>
            </div>
            <div className="input-group input-group-sm mb-2">
              <code className="form-control vt-token bg-body">{newToken.token}</code>
              <button type="button" className="btn btn-outline-secondary" onClick={() => copy('token', newToken.token)} aria-label="Copy token">
                {copied === 'token' ? <CheckIcon className="vt-i-xs text-success" /> : <ClipboardDocumentIcon className="vt-i-xs" />}
              </button>
            </div>
            <button type="button" className="btn btn-sm btn-link p-0 fw-semibold" onClick={() => copy('curl', curlFor(newToken.token))}>
              {copied === 'curl' ? 'Copied cURL!' : 'Copy example cURL'}
            </button>
          </div>
        </div>
      )}

      <div className="card-body border-bottom">
        <div className="small fw-semibold mb-2">iOS Shortcut token</div>
        <ShortcutTokenPanel />
      </div>

      <ul className="list-group list-group-flush">
        {isLoading && <li className="list-group-item small text-body-secondary">Loading…</li>}
        {tokens.map(t => (
          <li key={t.id} className="list-group-item d-flex align-items-center justify-content-between">
            <div>
              <div className="fw-medium">{t.name} {t.kind === 'shortcut' && <span className="badge text-bg-light border fw-medium ms-1">Shortcut</span>}</div>
              <div className="vt-xs text-body-secondary">
                Created {new Date(t.created_at).toLocaleDateString()} · {t.last_used_at ? `last used ${new Date(t.last_used_at).toLocaleDateString()}` : 'never used'}
              </div>
            </div>
            <button type="button" onClick={() => setRevokeId(t.id)} className="btn btn-sm btn-link text-danger p-1" aria-label={`Revoke ${t.name}`}>
              <TrashIcon className="vt-i-sm" />
            </button>
          </li>
        ))}
        {!isLoading && tokens.length === 0 && (
          <li className="list-group-item text-center small text-body-secondary py-4">No tokens yet.</li>
        )}
      </ul>

      {revokeId && (
        <ConfirmDialog
          title="Revoke token"
          message="Any Shortcut using this token will stop logging visits."
          isDestructive
          confirmLabel="Revoke"
          onConfirm={() => deleteMut.mutate(revokeId)}
          onCancel={() => setRevokeId(null)}
        />
      )}
    </div>
  );
}
