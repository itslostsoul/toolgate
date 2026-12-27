import React, { useState } from 'react';

export default function OverrideModal({ onAuthorize, onClose }) {
  const [reviewer, setReviewer] = useState('');
  const [reason, setReason] = useState('Manual verification complete — approved for this test session');

  const submit = (e) => {
    e.preventDefault();
    if (!reviewer.trim()) return;
    onAuthorize({ reviewer: reviewer.trim(), reason: reason.trim() });
  };

  return (
    <div className="tg-modal-backdrop" onClick={onClose}>
      <div className="tg-drawer tg-drawer--narrow" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Human override required">
        <div className="tg-drawer-head">
          <div>
            <div className="tg-drawer-kicker" style={{ color: '#c9301c' }}>Breaker Latched Open</div>
            <h2 className="tg-drawer-title">Human Override Required</h2>
          </div>
          <button type="button" className="tg-btn" onClick={onClose}>
            Cancel
          </button>
        </div>

        <p style={{ margin: '0 0 14px', fontSize: 15, lineHeight: 1.45 }}>
          Both <strong>UNTRUSTED = 1</strong> and <strong>SECRET = 1</strong> are active in this session.
          ToolGate will not re-close the internet breaker automatically. Enter reviewer initials to sign an override in the simulation log.
        </p>

        <form onSubmit={submit} className="tg-form">
          <label>
            Reviewer Name / Initials
            <input
              autoFocus
              value={reviewer}
              onChange={(e) => setReviewer(e.target.value)}
              placeholder="e.g. A. Nair (SecOps)"
            />
          </label>
          <label>
            Override Reason
            <input value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <div className="tg-drawer-foot">
            <button type="button" className="tg-btn" onClick={onClose}>
              Keep Breaker Open
            </button>
            <button type="submit" className="tg-btn tg-btn--danger" disabled={!reviewer.trim()}>
              Authorize &amp; Close Breaker
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
