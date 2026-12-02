'use client';

import { BrandMark } from '@/components/BrandMark';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { fetchSignupInfo } from '@/lib/client';
import { ThemeToggle } from '@/components/Layout';
import { Spinner } from '@/components/Modal';
import { EyeIcon, EyeSlashIcon, LockClosedIcon } from '@heroicons/react/24/outline';

function Shell({ subtitle, children }) {
  return (
    <div className="min-vh-100 d-flex flex-column">
      <div className="d-flex justify-content-end p-3"><ThemeToggle /></div>
      <div className="flex-grow-1 d-flex align-items-center justify-content-center px-3 pb-5">
        <div className="w-100" style={{ maxWidth: '24rem' }}>
          <div className="text-center mb-4">
            <div className="mb-3 d-flex justify-content-center"><BrandMark size={48} /></div>
            <h1 className="vt-title">was-at</h1>
            <p className="text-body-secondary small mb-0">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Signup() {
  const params = useSearchParams();
  const invite = params.get('invite') || '';
  const router = useRouter();
  const { signup } = useAuth();
  const [form, setForm] = useState({ username: '', display_name: '', password: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const { data: info, isLoading, error: infoError } = useQuery({
    queryKey: ['signup-info', invite],
    queryFn: () => fetchSignupInfo(invite),
    retry: false,
  });

  if (isLoading) return <Spinner className="min-vh-100" />;

  const inviteValid = info?.invite?.valid;
  const allowed = info && (info.mode === 'open' || (invite && inviteValid));

  if (infoError || !allowed) {
    let message = 'Sign-up is currently closed. Ask an administrator to create an account for you.';
    if (infoError) message = infoError.message;
    else if (invite) message = 'This invite link is invalid, has already been used, or has expired. Ask for a new one.';
    else if (info?.mode === 'invite') message = 'Sign-up is by invitation only. Open the invite link you were sent.';
    return (
      <Shell subtitle="Create an account">
        <div className="card">
          <div className="card-body p-4 text-center">
            <LockClosedIcon className="vt-i text-body-secondary mb-2" />
            <p className="small mb-3">{message}</p>
            <Link href="/login" className="btn btn-outline-secondary btn-sm">Back to sign in</Link>
          </div>
        </div>
      </Shell>
    );
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Passwords do not match');
      return;
    }
    setIsSaving(true);
    try {
      await signup({ username: form.username, password: form.password, display_name: form.display_name, invite: invite || undefined });
      router.replace('/dashboard');
    } catch (err) {
      setError(err.message || 'Sign-up failed');
    } finally {
      setIsSaving(false);
    }
  };

  const expires = info?.invite?.expires_at ? new Date(info.invite.expires_at) : null;

  return (
    <Shell subtitle={invite ? 'You have been invited to create an account' : 'Create an account'}>
      <div className="card">
        <div className="card-body p-4">
          {expires && <div className="alert alert-info py-2 small">This invite expires {expires.toLocaleString()}.</div>}
          {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="s-username" className="form-label small fw-medium">Username</label>
              <input id="s-username" className="form-control" value={form.username} onChange={set('username')}
                minLength={2} maxLength={50} pattern="[A-Za-z0-9._\-]+" title="Letters, numbers, dots, dashes and underscores"
                required autoComplete="username" autoFocus />
            </div>
            <div className="mb-3">
              <label htmlFor="s-display" className="form-label small fw-medium">
                Display name <span className="text-body-secondary fw-normal">(optional)</span>
              </label>
              <input id="s-display" className="form-control" value={form.display_name} onChange={set('display_name')} maxLength={100} autoComplete="name" />
            </div>
            <div className="mb-3">
              <label htmlFor="s-password" className="form-label small fw-medium">Password</label>
              <div className="input-group">
                <input id="s-password" type={showPassword ? 'text' : 'password'} className="form-control" value={form.password}
                  onChange={set('password')} placeholder="At least 8 characters" minLength={8} maxLength={128} required autoComplete="new-password" />
                <button type="button" className="btn btn-outline-secondary d-inline-flex align-items-center"
                  onClick={() => setShowPassword(s => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeSlashIcon className="vt-i-sm" /> : <EyeIcon className="vt-i-sm" />}
                </button>
              </div>
            </div>
            <div className="mb-4">
              <label htmlFor="s-confirm" className="form-label small fw-medium">Confirm password</label>
              <input id="s-confirm" type={showPassword ? 'text' : 'password'} className="form-control" value={form.confirm}
                onChange={set('confirm')} required autoComplete="new-password" />
            </div>
            <button type="submit" disabled={isSaving} className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-2">
              {isSaving && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
              {isSaving ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
      <p className="text-center small text-body-secondary mt-3">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </Shell>
  );
}
