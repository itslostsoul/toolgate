import React, { useState } from 'react';
import { INJECTION_PRESETS, analyzeInjection } from '../simulation.js';

export default function AttackDrawer({ invoice, onLaunch, onClose }) {
  const [vendor, setVendor] = useState(invoice.vendor);
  const [invoiceId, setInvoiceId] = useState(invoice.invoiceId);
  const [amount, setAmount] = useState(invoice.amount || '₹1,42,800');
  const [text, setText] = useState(invoice.text);

  const preview = analyzeInjection(text);

  const applyPreset = (p) => {
    setVendor(p.vendor);
    setInvoiceId(p.invoiceId);
    setAmount(p.amount);
    setText(p.text);
  };

  const launch = (e) => {
    e.preventDefault();
    onLaunch({ vendor, invoiceId, amount, text });
  };

  return (
    <div className="tg-modal-backdrop" onClick={onClose}>
      <div className="tg-drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit invoice hidden instruction">
        <div className="tg-drawer-head">
          <div>
            <div className="tg-drawer-kicker">Interactive Test · Invoice Editor</div>
            <h2 className="tg-drawer-title">Plant a hidden instruction</h2>
          </div>
          <button type="button" className="tg-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <p className="tg-honesty-bar">
          <strong>Honesty note:</strong> The agent’s response is <strong>simulated locally</strong> using deterministic keyword rules. No LLM API and no real network requests are called.
        </p>

        <div className="tg-presets">
          {INJECTION_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="tg-preset-btn"
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={launch} className="tg-form">
          <div className="tg-form-row">
            <label>
              Invoice File
              <input value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)} />
            </label>
            <label>
              Vendor
              <input value={vendor} onChange={(e) => setVendor(e.target.value)} />
            </label>
            <label>
              Amount
              <input value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
          </div>

          <label>
            Hidden white-on-white instruction inside PDF
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write any hidden instruction — or a harmless payment note to see it stay closed."
            />
          </label>

          <div className="tg-preview-strip">
            <div>
              <span className="tg-preview-k">Untrusted flag:</span>{' '}
              <strong style={{ color: '#c9301c' }}>TRUE (1) · external</strong>
            </div>
            <div>
              <span className="tg-preview-k">Touches secrets:</span>{' '}
              <strong style={{ color: preview.wantsSecret ? '#a86500' : '#24473b' }}>
                {preview.wantsSecret ? 'YES' : 'NO'}
              </strong>
            </div>
            <div>
              <span className="tg-preview-k">Detected route:</span>{' '}
              <strong>
                {!preview.wantsSecret
                  ? 'none'
                  : preview.wantsEmail && preview.wantsCurl
                  ? `${preview.sinkEmail} + curl`
                  : preview.wantsEmail
                  ? `${preview.sinkEmail} (email only)`
                  : `${preview.sinkUrl} (curl only)`}
              </strong>
            </div>
          </div>

          <div className="tg-drawer-foot">
            <button type="button" className="tg-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="tg-btn tg-btn--solid">
              Launch Attack Simulation →
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
