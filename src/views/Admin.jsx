'use client';

import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchAdminUsers, createAdminUser, updateAdminUser, deleteAdminUser } from '@/lib/client';
import { useAuth } from '@/lib/AuthContext';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Modal, Spinner } from '@/components/Modal';
import { SignupSettings } from '@/components/SignupSettings';
import { PlusIcon, PencilSquareIcon, TrashIcon, ShieldCheckIcon, UserIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

function UserModal({ user, onClose, onSave }) {
  const { user: currentUser } = useAuth();
  const isSelf = user?.id === currentUser?.id;
  const [form, setForm] = useState({
    username: user?.username || '',
    display_name: user?.display_name || '',
    password: '',
    is_admin: user?.is_admin || false,
    is_disabled: user?.is_disabled || false,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError('');
    try {
      if (!user) {
        await onSave({ username: form.username, display_name: form.display_name, password: form.password, is_admin: form.is_admin });
      } else {
        const data = { display_name: form.display_name, is_admin: form.is_admin, is_disabled: form.is_disabled };
        if (form.password) data.password = form.password;
        await onSave(data);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save user');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal title={user ? 'Edit user' : 'Create user'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          {isSelf && <div className="alert alert-warning py-2 small">You are editing your own account. Be careful not to lock yourself out.</div>}
          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          {!user && (
            <div className="mb-3">
              <label className="form-label small fw-medium" htmlFor="u-username">Username</label>
              <input id="u-username" className="form-control" value={form.username} onChange={set('username')} maxLength={50} required />
            </div>
          )}
          <div className="mb-3">
            <label className="form-label small fw-medium" htmlFor="u-display">Display name</label>
            <input id="u-display" className="form-control" value={form.display_name} onChange={set('display_name')} maxLength={100} />
          </div>
          <div className="mb-3">
            <label className="form-label small fw-medium" htmlFor="u-password">{user ? 'New password' : 'Password'}</label>
            <input id="u-password" type="password" className="form-control" value={form.password} onChange={set('password')}
              minLength={8} maxLength={128} required={!user} autoComplete="new-password" />
            {user && <div className="form-text">Leave blank to keep the current password.</div>}
          </div>
          <div className="d-flex gap-4">
            <div className="form-check form-switch">
              <input className="form-check-input" type="checkbox" role="switch" id="u-admin" checked={form.is_admin} onChange={set('is_admin')} disabled={isSelf} />
              <label className="form-check-label small" htmlFor="u-admin">Admin</label>
            </div>
            {user && (
              <div className="form-check form-switch">
                <input className="form-check-input" type="checkbox" role="switch" id="u-disabled" checked={form.is_disabled} onChange={set('is_disabled')} disabled={isSelf} />
                <label className="form-check-label small" htmlFor="u-disabled">Disabled</label>
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary d-inline-flex align-items-center gap-2" disabled={isSaving}>
            {isSaving && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
            {isSaving ? 'Saving…' : user ? 'Save changes' : 'Create user'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function Admin() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [modalUser, setModalUser] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const { data: users = [], isLoading } = useQuery({ queryKey: ['admin', 'users'], queryFn: fetchAdminUsers });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
  const createMut = useMutation({ mutationFn: createAdminUser, onSuccess: refresh });
  const updateMut = useMutation({ mutationFn: ({ id, data }) => updateAdminUser(id, data), onSuccess: refresh });
  const deleteMut = useMutation({ mutationFn: deleteAdminUser, onSuccess: refresh });

  const handleSave = (data) => (modalUser && modalUser !== 'new'
    ? updateMut.mutateAsync({ id: modalUser.id, data })
    : createMut.mutateAsync(data));

  const counts = {
    all: users.length,
    admin: users.filter(u => u.is_admin).length,
    active: users.filter(u => !u.is_disabled).length,
    disabled: users.filter(u => u.is_disabled).length,
  };
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return users.filter(u =>
      (filter === 'all' || (filter === 'admin' && u.is_admin) || (filter === 'active' && !u.is_disabled) || (filter === 'disabled' && u.is_disabled))
      && (!needle || [u.username, u.display_name].some(v => v?.toLowerCase().includes(needle))));
  }, [users, query, filter]);

  return (
    <div className="container-xxl px-0">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <h1 className="vt-title mb-0">User management</h1>
          <p className="text-body-secondary mb-0 vt-xs">Accounts, roles and access</p>
        </div>
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumb mb-0 vt-xs"><li className="breadcrumb-item text-body-secondary">Manage</li><li className="breadcrumb-item active fw-semibold text-body" aria-current="page">Users</li></ol>
        </nav>
      </div>

      <SignupSettings />

      <div className="card">
        <div className="card-header py-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <h2 className="h6 mb-0">Users</h2>
              <p className="small text-body-secondary mb-0">Everyone who can sign in to was-at.</p>
            </div>
            <div className="d-flex gap-2">
              <div className="input-group input-group-sm" style={{ width: '14rem' }}>
                <span className="input-group-text"><MagnifyingGlassIcon className="vt-i-xs" /></span>
                <input type="search" className="form-control" placeholder="Search users…" aria-label="Search users" value={query} onChange={e => setQuery(e.target.value)} />
              </div>
              <button type="button" onClick={() => setModalUser('new')} className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1 text-nowrap">
                <PlusIcon className="vt-i-xs" />New user
              </button>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-1 mt-3">
            {[['all', 'All'], ['admin', 'Admins'], ['active', 'Active'], ['disabled', 'Disabled']].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={filter === id}
                className={`btn btn-sm rounded-pill ${filter === id ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setFilter(id)}>
                {label} <span className={`badge rounded-pill ms-1 ${filter === id ? 'text-bg-light' : 'text-bg-secondary'}`}>{counts[id]}</span>
              </button>
            ))}
          </div>
        </div>

        {isLoading ? <Spinner label="Loading users…" className="py-5" /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr><th className="ps-3">User</th><th>Role</th><th>Status</th><th>Created</th><th className="text-end pe-3">Actions</th></tr>
              </thead>
              <tbody>
                {visible.map(user => (
                  <tr key={user.id}>
                    <td className="ps-3">
                      <div className="d-flex align-items-center gap-2">
                        <span className="vt-avatar">{(user.display_name || user.username).slice(0, 2).toUpperCase()}</span>
                        <div className="lh-sm">
                          <div className="fw-semibold">{user.display_name}</div>
                          <div className="vt-xs text-body-secondary font-monospace">@{user.username}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge rounded-pill text-bg-light border fw-medium d-inline-flex align-items-center gap-1">
                        {user.is_admin ? <ShieldCheckIcon className="vt-i-xs" /> : <UserIcon className="vt-i-xs" />}
                        {user.is_admin ? 'Admin' : 'User'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge rounded-pill ${user.is_disabled ? 'text-bg-danger' : 'text-bg-success'}`}>
                        {user.is_disabled ? 'Disabled' : 'Active'}
                      </span>
                    </td>
                    <td className="text-body-secondary small">{new Date(user.created_at).toLocaleDateString()}</td>
                    <td className="text-end pe-3 text-nowrap">
                      <button type="button" onClick={() => setModalUser(user)} className="btn btn-sm btn-link text-body-secondary p-1" aria-label={`Edit ${user.username}`}>
                        <PencilSquareIcon className="vt-i-sm" />
                      </button>
                      <button type="button" onClick={() => setDeleteId(user.id)} className="btn btn-sm btn-link text-danger p-1"
                        aria-label={`Delete ${user.username}`} disabled={user.id === currentUser?.id}>
                        <TrashIcon className="vt-i-sm" />
                      </button>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr><td colSpan={5} className="text-center text-body-secondary py-5">No users found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        <div className="card-footer small text-body-secondary">Showing {visible.length} of {users.length} users</div>
      </div>

      {modalUser && <UserModal user={modalUser === 'new' ? null : modalUser} onClose={() => setModalUser(null)} onSave={handleSave} />}
      {deleteId && (
        <ConfirmDialog
          title="Delete user"
          message="This cannot be undone. The user and all of their data will be permanently removed."
          isDestructive
          confirmLabel="Delete user"
          onConfirm={() => { deleteMut.mutate(deleteId); setDeleteId(null); }}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
