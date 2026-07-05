import React from 'react'

export default function ConfirmModal({ icon, title, body, confirmLabel = 'Confirm', confirmClass = 'btn btn-danger', onConfirm, onCancel, extra }) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-icon">{icon || '⚠️'}</div>
        <div className="modal-title">{title}</div>
        <div className="modal-body">{body}</div>
        {extra}
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className={confirmClass} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
