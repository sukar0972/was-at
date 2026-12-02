'use client';

import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { Modal } from './Modal';

export function ConfirmDialog({ title, message, onConfirm, onCancel, isDestructive = false, confirmLabel = 'Confirm' }) {
  return (
    <Modal
      title={title}
      role="alertdialog"
      onClose={onCancel}
      footer={<>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel} autoFocus>Cancel</button>
        <button type="button" className={`btn ${isDestructive ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmLabel}</button>
      </>}
    >
      <div className="modal-body d-flex gap-3">
        {isDestructive && <ExclamationTriangleIcon className="vt-i text-danger mt-1" />}
        <p className="mb-0 text-body-secondary">{message}</p>
      </div>
    </Modal>
  );
}
