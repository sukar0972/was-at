'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchAdminSettings, updateAdminSettings, fetchInvites, createInvite, revokeInvite } from '@/lib/client';
import { ConfirmDialog } from './ConfirmDialog';
import { LinkIcon, ClipboardDocumentIcon, CheckIcon, NoSymbolIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

const MODES = [
  { id: 'closed', label: 'Closed', help: 'Only admins can create accounts.' },
  { id: 'invite', label: 'Invite link only', help: 'People can sign up only with an invite link that hasn’t expired.' },
  { id: 'open', label: 'Open', help: 'Anyone who can reach this site can create an account.' },
];

const EXPIRY_OPTIONS = [
  { hours: 1, label: '1 hour' },
  { hours: 24, label: '24 hours' },
  { hours: 72, label: '3 days' },
  { hours: 168, label: '7 days' },
  { hours: 720, label: '30 days' },
];

const STATUS_BADGE = {
  active: 'text-bg-success',
  used: 'text-bg-secondary',
  expired: 'text-bg-light border',
  revoked: 'text-bg-danger',
};

function relative(date) {
  const ms = new Date(date) - Date.now();
  const abs = Math.abs(ms);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  if (abs < 3600e3) return rtf.format(Math.round(ms / 60e3), 'minute');
  if (abs < 86400e3) return rtf.format(Math.round(ms / 3600e3), 'hour');
  return rtf.format(Math.round(ms / 86400e3), 'day');
}

export function SignupSettings() {
  const queryClient = useQueryClient();
  const { data: settings } = useQuery({ queryKey: ['admin', 'settings'], queryFn: fetchAdminSettings });
  const { data: invites = [] } = useQuery({ queryKey: ['admin', 'invites'], queryFn: fetchInvites });
  const [expiry, setExpiry] = useState(24);
  const [maxUses, setMaxUses] = useState('1');
  const [note, setNote] = useState('');
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);
  const [revokeId, setRevokeId] = useState(null);

  const mode = settings?.signup_mode;
  const saveMode = useMutation({
    mutationFn: (signup_mode) => updateAdminSettings({ signup_mode }),
    onSuccess: (data) => queryClient.setQueryData(['admin', 'settings'], data),
  });
  const create = useMutation({
    mutationFn: () => createInvite({ expires_in_hours: expiry, max_uses: maxUses === '' ? null : Number(maxUses), note }),
    onSuccess: (data) => {
      setCreated(data);
      setCopied(false);
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'invites'] });
    },
  });
  const revoke = useMutation({
    mutationFn: revokeInvite,
    onSuccess: () => { setRevokeId(null); queryClient.invalidateQueries({ queryKey: ['admin', 'invites'] }); },
  });

  const link = created ? `${window.location.origin}/signup?invite=${created.token}` : '';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  return (
    <div className="card mb-4">
      <div className="card-header py-3">
        <h2 className="h6 mb-0">Sign-up</h2>
        <p className="small text-body-secondary mb-0">Control who can create an account.</p>
      </div>
      <div className="card-body">
        <div className="row g-2 mb-1" role="radiogroup" aria-label="Sign-up mode">
          {MODES.map(m => (
            <div className="col-12 col-md-4" key={m.id}>
              <label className={`border rounded p-3 h-100 d-flex gap-2 ${mode === m.id ? 'border-2 border-primary' : ''}`} style={{ cursor: 'pointer' }}>
                <input className="form-check-input mt-1 flex-shrink-0" type="radio" name="signup-mode" value={m.id}
                  checked={mode === m.id} disabled={!settings || saveMode.isPending} onChange={() => saveMode.mutate(m.id)} />
                <span>
                  <span className="d-block fw-semibold small">{m.label}</span>
                  <span className="d-block vt-xs text-body-secondary">{m.help}</span>
                </span>
              </label>
            </div>
          ))}
        </div>
        {saveMode.error && <div className="text-danger small mt-2">{saveMode.error.message}</div>}
        {mode === 'open' && (
          <div className="alert alert-warning py-2 small mt-3 mb-0 d-flex gap-2">
            <ExclamationTriangleIcon className="vt-i-sm mt-1" />
            Anyone who can reach this site can create an account. Prefer invite links if the site is public.
          </div>
        )}
      </div>

      <div className="card-body border-top">
        <h3 className="small fw-semibold d-flex align-items-center gap-1 mb-1"><LinkIcon className="vt-i-sm" />Invite links</h3>
        <p className="vt-xs text-body-secondary mb-3">
          {mode === 'closed'
            ? 'Sign-up is closed, so invite links won’t work until you switch to “Invite link only” or “Open”.'
            : 'Each link expires automatically. It is shown only once, so copy it when you create it.'}
        </p>

        <form className="row g-2 align-items-end" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <div className="col-6 col-md-3">
            <label className="form-label vt-xs mb-1" htmlFor="inv-exp">Expires after</label>
            <select id="inv-exp" className="form-select form-select-sm" value={expiry} onChange={e => setExpiry(Number(e.target.value))}>
              {EXPIRY_OPTIONS.map(o => <option key={o.hours} value={o.hours}>{o.label}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label vt-xs mb-1" htmlFor="inv-uses">Uses</label>
            <select id="inv-uses" className="form-select form-select-sm" value={maxUses} onChange={e => setMaxUses(e.target.value)}>
              <option value="1">1 person</option>
              <option value="5">5 people</option>
              <option value="25">25 people</option>
              <option value="">Unlimited</option>
            </select>
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label vt-xs mb-1" htmlFor="inv-note">Note <span className="text-body-secondary">(optional)</span></label>
            <input id="inv-note" className="form-control form-control-sm" placeholder="e.g. For Alex" maxLength={100} value={note} onChange={e => setNote(e.target.value)} />
          </div>
          <div className="col-12 col-md-3 d-grid">
            <button type="submit" className="btn btn-sm btn-primary" disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create invite link'}
            </button>
          </div>
        </form>
        {create.error && <div className="text-danger small mt-2">{create.error.message}</div>}

        {created && (
          <div className="alert alert-success small mt-3 mb-0">
            <div className="mb-2"><strong>Invite link created.</strong> Copy it now; it won’t be shown again. Expires {new Date(created.expires_at).toLocaleString()}.</div>
            <div className="input-group input-group-sm">
              <code className="form-control vt-token bg-body">{link}</code>
              <button type="button" className="btn btn-outline-secondary" onClick={copy} aria-label="Copy invite link">
                {copied ? <CheckIcon className="vt-i-xs text-success" /> : <ClipboardDocumentIcon className="vt-i-xs" />}
              </button>
            </div>
          </div>
        )}
      </div>

      {invites.length > 0 && (
        <div className="table-responsive border-top">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr><th className="ps-3">Note</th><th>Status</th><th>Uses</th><th>Expires</th><th>Created by</th><th className="pe-3" /></tr>
            </thead>
            <tbody>
              {invites.map(inv => (
                <tr key={inv.id}>
                  <td className="ps-3">{inv.note || <span className="text-body-secondary">—</span>}</td>
                  <td><span className={`badge rounded-pill ${STATUS_BADGE[inv.status]}`}>{inv.status}</span></td>
                  <td className="small">{inv.uses}{inv.max_uses ? ` / ${inv.max_uses}` : ' / ∞'}</td>
                  <td className="small text-body-secondary" title={new Date(inv.expires_at).toLocaleString()}>{relative(inv.expires_at)}</td>
                  <td className="small text-body-secondary">{inv.created_by_username || '—'}</td>
                  <td className="text-end pe-3">
                    {inv.status === 'active' && (
                      <button type="button" className="btn btn-sm btn-link text-danger p-1" aria-label="Revoke invite" title="Revoke" onClick={() => setRevokeId(inv.id)}>
                        <NoSymbolIcon className="vt-i-sm" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {revokeId && (
        <ConfirmDialog
          title="Revoke invite link"
          message="Nobody will be able to sign up with this link anymore."
          isDestructive
          confirmLabel="Revoke"
          onConfirm={() => revoke.mutate(revokeId)}
          onCancel={() => setRevokeId(null)}
        />
      )}
    </div>
  );
}
