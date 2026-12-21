import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({ open, onClose, title, wide = false, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="crm-modal-overlay" onClick={onClose}>
      <div className={`crm-modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="crm-modal-header">
          <h3 className="crm-modal-title">{title}</h3>
          <button className="crm-btn crm-btn-ghost crm-btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>
        <div className="crm-modal-body">{children}</div>
        {footer && <div className="crm-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
  requireReason = false,
  reasonLabel = 'Reason (required for audit log)',
  reasonPlaceholder = 'Enter a brief reason…',
  extraFields = null,
}) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  const handleConfirm = () => {
    if (requireReason && !reason.trim()) return;
    onConfirm(reason.trim());
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button className="crm-btn crm-btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className={`crm-btn crm-btn-${confirmVariant}`}
            onClick={handleConfirm}
            disabled={requireReason && !reason.trim()}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#475569', lineHeight: 1.5 }}>{description}</p>
      {extraFields}
      {requireReason && (
        <div className="crm-field" style={{ marginBottom: 0 }}>
          <label>{reasonLabel}</label>
          <textarea
            className="crm-textarea"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={reasonPlaceholder}
            autoFocus
          />
        </div>
      )}
    </Modal>
  );
}
