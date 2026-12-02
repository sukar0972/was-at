'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMe, updateProfile } from '@/lib/client';
import { ApiTokens } from '@/components/ApiTokens';
import { Spinner } from '@/components/Modal';
import { KeyIcon, CheckCircleIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';

export function Profile() {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useQuery({ queryKey: ['me'], queryFn: fetchMe });

  const [displayName, setDisplayName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Reset the field when fresh profile data arrives (render-time sync instead of an effect)
  const [syncedUser, setSyncedUser] = useState(null);
  if (user && user !== syncedUser) {
    setSyncedUser(user);
    setDisplayName(user.display_name || '');
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    if (newPassword && newPassword !== confirmPassword) {
      setMessage({ type: 'danger', text: 'New passwords do not match' });
      return;
    }
    setIsSaving(true);
    try {
      const payload = { display_name: displayName };
      if (newPassword) {
        payload.current_password = currentPassword;
        payload.new_password = newPassword;
      }
      await updateProfile(payload);
      setMessage({ type: 'success', text: 'Profile updated successfully' });
      queryClient.invalidateQueries({ queryKey: ['me'] });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setMessage({ type: 'danger', text: err.message || 'Failed to update profile' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <Spinner className="py-5" />;

  return (
    <div className="container-xxl px-0">
      <div className="mb-3">
        <h1 className="vt-title mb-0">My profile</h1>
        <p className="text-body-secondary mb-0 vt-xs">Account details, password and API tokens</p>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <div className="card">
            <div className="card-header py-3"><h2 className="h6 mb-0">Account details</h2></div>
            <form onSubmit={handleSubmit} className="card-body">
              {message && (
                <div className={`alert alert-${message.type} py-2 small d-flex align-items-center gap-2`} role="status">
                  {message.type === 'danger' ? <ExclamationCircleIcon className="vt-i-sm" /> : <CheckCircleIcon className="vt-i-sm" />}
                  {message.text}
                </div>
              )}
              <div className="mb-3">
                <label className="form-label small fw-medium" htmlFor="p-username">Username</label>
                <input id="p-username" className="form-control" value={user?.username || ''} disabled />
                <div className="form-text">Username cannot be changed.</div>
              </div>
              <div className="mb-4">
                <label className="form-label small fw-medium" htmlFor="p-display">Display name</label>
                <input id="p-display" className="form-control" value={displayName} maxLength={100} onChange={e => setDisplayName(e.target.value)} />
              </div>

              <h3 className="small fw-semibold d-flex align-items-center gap-1 border-top pt-3 mb-3">
                <KeyIcon className="vt-i-sm" />Change password
              </h3>
              <div className="vstack gap-2 mb-4">
                <input type="password" className="form-control" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="Current password" aria-label="Current password" autoComplete="current-password" />
                <input type="password" className="form-control" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="New password" aria-label="New password" minLength={8} autoComplete="new-password" />
                <input type="password" className="form-control" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm new password" aria-label="Confirm new password" autoComplete="new-password" />
              </div>

              <button type="submit" disabled={isSaving} className="btn btn-primary d-inline-flex align-items-center gap-2">
                {isSaving && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
                {isSaving ? 'Saving…' : 'Save changes'}
              </button>
            </form>
          </div>
        </div>
        <div className="col-12 col-lg-6">
          <ApiTokens />
        </div>
      </div>
    </div>
  );
}
