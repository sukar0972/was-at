'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchTokens, rotateShortcutToken } from '@/lib/client';
import { Modal } from './Modal';
import { ClipboardDocumentIcon, CheckIcon, ExclamationTriangleIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

function CopyField({ label, value, display, mono = true }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };
  return (
    <div className="mb-2">
      {label && <div className="vt-xs text-body-secondary mb-1">{label}</div>}
      <div className="input-group input-group-sm">
        <code className={`form-control vt-token bg-body-tertiary ${mono ? '' : 'font-sans-serif'}`}>{display ?? value}</code>
        <button type="button" className="btn btn-outline-secondary" onClick={copy} aria-label={`Copy ${label || 'value'}`}>
          {copied ? <CheckIcon className="vt-i-xs text-success" /> : <ClipboardDocumentIcon className="vt-i-xs" />}
        </button>
      </div>
    </div>
  );
}

/** Shows the Shortcut token status (and lets the user rotate it) plus the exact Shortcut actions. */
export function ShortcutTokenPanel({ onToken }) {
  const queryClient = useQueryClient();
  const { data: tokens = [] } = useQuery({ queryKey: ['tokens'], queryFn: fetchTokens });
  const current = tokens.find(t => t.kind === 'shortcut');
  const [fresh, setFresh] = useState(null);
  const [confirmRotate, setConfirmRotate] = useState(false);

  const rotate = useMutation({
    mutationFn: rotateShortcutToken,
    onSuccess: (data) => {
      setFresh(data.token);
      onToken?.(data.token);
      setConfirmRotate(false);
      queryClient.invalidateQueries({ queryKey: ['tokens'] });
    },
  });

  if (fresh) {
    return (
      <div className="alert alert-warning small mb-0">
        <div className="d-flex gap-2 mb-2">
          <ExclamationTriangleIcon className="vt-i-sm mt-1" />
          <div><strong>Copy this token now.</strong> It is shown only once. Paste it into the Shortcut&apos;s Authorization header.</div>
        </div>
        <CopyField value={fresh} />
      </div>
    );
  }

  return (
    <div className="border rounded p-3 small">
      {current ? (
        <div className="mb-2">
          <span className="badge text-bg-success me-2">Active</span>
          Shortcut token created {new Date(current.created_at).toLocaleDateString()}
          {' · '}{current.last_used_at ? `last used ${new Date(current.last_used_at).toLocaleString()}` : 'never used yet'}
        </div>
      ) : (
        <div className="mb-2 text-body-secondary">You don&apos;t have a Shortcut token yet.</div>
      )}
      {rotate.error && <div className="text-danger mb-2">{rotate.error.message}</div>}
      {current && !confirmRotate ? (
        <button type="button" className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1" onClick={() => setConfirmRotate(true)}>
          <ArrowPathIcon className="vt-i-xs" />Generate a new token
        </button>
      ) : (
        <div className="d-flex flex-wrap align-items-center gap-2">
          {current && <span className="text-danger">Your existing Shortcuts will stop working until you paste the new token.</span>}
          <button type="button" className="btn btn-sm btn-primary" disabled={rotate.isPending} onClick={() => rotate.mutate()}>
            {rotate.isPending ? 'Generating…' : current ? 'Replace token' : 'Generate token'}
          </button>
          {current && <button type="button" className="btn btn-sm btn-link text-body-secondary" onClick={() => setConfirmRotate(false)}>Cancel</button>}
        </div>
      )}
    </div>
  );
}

function ManualSetup({ locationName, endpoint }) {
  const [token, setToken] = useState(null);
  const auth = `Bearer ${token || '<your Shortcut token>'}`;
  const body = JSON.stringify({ name: locationName });
  const curl = `curl -X POST "${endpoint}" -H "Authorization: ${auth}" -H "Content-Type: application/json" -d '${body.replace(/'/g, "'\\''")}'`;

  return (
    <div className="modal-body small">
      <h6 className="fw-semibold">1. Your Shortcut token</h6>
      <p className="text-body-secondary mb-2">One token covers every location. If it&apos;s already in your Shortcuts, skip this step.</p>
      <ShortcutTokenPanel onToken={setToken} />

      <h6 className="fw-semibold mt-4">2. Create the automation</h6>
      <ol className="ps-3 mb-3">
        <li>Shortcuts → <strong>Automation</strong> → <strong>+</strong> → <strong>Arrive</strong>, pick the place, choose <strong>Run Immediately</strong>.</li>
        <li>Add <strong>Get Contents of URL</strong>, expand <strong>Show More</strong> and set:</li>
      </ol>
      <div className="ps-3">
        <CopyField label="URL" value={endpoint} />
        <div className="vt-xs text-body-secondary mb-2">Method: <strong className="text-body">POST</strong> · Request Body: <strong className="text-body">JSON</strong></div>
        <CopyField label="Header: Authorization" value={auth} display={token ? auth : 'Bearer <your Shortcut token>'} />
        <CopyField label="JSON field: name (Text)" value={locationName} mono={false} />
      </div>
      <ol className="ps-3 mb-0" start={3}>
        <li>Add <strong>Get Dictionary Value</strong> → key <code>ok</code> from <em>Contents of URL</em>.</li>
        <li>Add <strong>If</strong> <em>Dictionary Value</em> <strong>is not</strong> <code>true</code> → <strong>Show Notification</strong> “Visit not logged: <em>Contents of URL</em>”. This way you hear about failures like a revoked token.</li>
      </ol>

      <details className="mt-4">
        <summary className="text-body-secondary">Test from a terminal</summary>
        <div className="mt-2"><CopyField value={curl} /></div>
        <div className="vt-xs text-body-secondary">
          A success returns <code>{'{"ok":true,…}'}</code>. A repeat within 30 minutes returns <code>{'"duplicate":true'}</code>.
          Unknown names create a new location; send <code>{'"create":false'}</code> to reject them instead.
        </div>
      </details>
    </div>
  );
}

export function ShortcutSetupModal({ locationName = 'Gym', onClose }) {
  const endpoint = `${window.location.origin}/api/visits/hit`;
  return (
    <Modal title={`iOS Shortcut for “${locationName}”`} onClose={onClose} size="lg">
      <ManualSetup locationName={locationName} endpoint={endpoint} />
    </Modal>
  );
}
