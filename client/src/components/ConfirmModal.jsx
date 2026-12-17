import React from 'react';

export default function ConfirmModal({
  show,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}) {
  if (!show) return null;

  return (
    <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(11,20,55,0.58)', zIndex: 1090 }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content rounded-4 border-0 shadow-lg">
          <div className="modal-header border-0 pb-1">
            <h6 className="modal-title fw-bold">{title}</h6>
            <button type="button" className="btn-close" onClick={onCancel} />
          </div>
          <div className="modal-body small text-muted">{message}</div>
          <div className="modal-footer border-0 pt-1">
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className={`btn btn-sm btn-${confirmVariant}`} onClick={onConfirm}>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
