'use client';

import { useEffect, useId, useRef } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

/** Bootstrap-styled modal rendered by React (no Bootstrap JS). Escape closes; focus moves into the dialog. */
export function Modal({ title, onClose, children, footer, size, role = 'dialog' }) {
  const titleId = useId();
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    (el?.querySelector('[autofocus], input, select, textarea, button:not(.btn-close)') || el)?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open');
      prev?.focus?.();
    };
  }, []);

  return (
    <div className="modal d-block" tabIndex={-1} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal-dialog modal-dialog-centered ${size ? `modal-${size}` : ''}`}>
        <div className="modal-content shadow" role={role} aria-modal="true" aria-labelledby={titleId} ref={ref} tabIndex={-1}>
          <div className="modal-header">
            <h5 className="modal-title fs-6 fw-semibold" id={titleId}>{title}</h5>
            <button type="button" className="btn btn-sm btn-link text-body-secondary p-1" aria-label="Close" onClick={onClose}>
              <XMarkIcon className="vt-i" />
            </button>
          </div>
          {children}
          {footer && <div className="modal-footer">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export function Spinner({ label = 'Loading…', className = '' }) {
  return (
    <div className={`d-flex align-items-center justify-content-center gap-2 text-body-secondary ${className}`}>
      <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      {label}
    </div>
  );
}
