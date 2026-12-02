'use client';

import { BrandMark } from '@/components/BrandMark';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { fetchSignupInfo } from '@/lib/client';
import { useAuth } from '@/lib/AuthContext';
import { ThemeToggle } from '@/components/Layout';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';

export function Login() {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, setupAdmin, needsSetup } = useAuth();
  const router = useRouter();
  const { data: signupInfo } = useQuery({ queryKey: ['signup-info', ''], queryFn: () => fetchSignupInfo(), enabled: !needsSetup, retry: false });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      if (needsSetup) {
        await setupAdmin({ username, password, display_name: displayName || username });
        router.replace('/dashboard');
      } else {
        const result = await login(username, password);
        router.replace(result.user.is_admin ? '/admin' : '/dashboard');
      }
    } catch (err) {
      setError(err.message || (needsSetup ? 'Failed to complete setup' : 'Invalid credentials'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column">
      <div className="d-flex justify-content-end p-3"><ThemeToggle /></div>
      <div className="flex-grow-1 d-flex align-items-center justify-content-center px-3 pb-5">
        <div className="w-100" style={{ maxWidth: '24rem' }}>
          <div className="text-center mb-4">
            <div className="mb-3 d-flex justify-content-center"><BrandMark size={48} /></div>
            <h1 className="vt-title">was-at</h1>
            <p className="text-body-secondary small mb-0">
              {needsSetup ? 'Welcome! Create your admin account to get started.' : 'Sign in to your account'}
            </p>
          </div>

          <div className="card">
            <div className="card-body p-4">
              {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="username" className="form-label small fw-medium">Username</label>
                  <input id="username" className="form-control" value={username} onChange={e => setUsername(e.target.value)}
                    placeholder={needsSetup ? 'Choose a username' : 'Enter username'} required autoComplete="username" autoFocus />
                </div>
                {needsSetup && (
                  <div className="mb-3">
                    <label htmlFor="displayName" className="form-label small fw-medium">
                      Display name <span className="text-body-secondary fw-normal">(optional)</span>
                    </label>
                    <input id="displayName" className="form-control" value={displayName} onChange={e => setDisplayName(e.target.value)}
                      placeholder="How your name appears" autoComplete="name" />
                  </div>
                )}
                <div className="mb-4">
                  <label htmlFor="password" className="form-label small fw-medium">Password</label>
                  <div className="input-group">
                    <input id="password" type={showPassword ? 'text' : 'password'} className="form-control" value={password}
                      onChange={e => setPassword(e.target.value)} placeholder={needsSetup ? 'At least 8 characters' : 'Enter password'}
                      minLength={needsSetup ? 8 : undefined} required autoComplete={needsSetup ? 'new-password' : 'current-password'} />
                    <button type="button" className="btn btn-outline-secondary d-inline-flex align-items-center"
                      onClick={() => setShowPassword(s => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                      {showPassword ? <EyeSlashIcon className="vt-i-sm" /> : <EyeIcon className="vt-i-sm" />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={isLoading} className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-2">
                  {isLoading && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
                  {isLoading
                    ? (needsSetup ? 'Creating admin account…' : 'Signing in…')
                    : (needsSetup ? 'Create admin account' : 'Sign in')}
                </button>
              </form>
            </div>
          </div>
          {!needsSetup && signupInfo?.mode === 'open' && (
            <p className="text-center small text-body-secondary mt-3">
              New here? <Link href="/signup">Create an account</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
