import React from 'react';

export default function ControlBar({
  guardOn,
  onToggleGuard,
  soundOn,
  onToggleSound,
  onOpenInject,
  onOpenDossier,
  onOpenShell,
  onOpenOverride,
  needsOverride,
  overrideGranted,
  chainBroken,
}) {
  return (
    <header className="tg-header">
      <div className="tg-brand">
        <span className="tg-wordmark">ToolGate</span>
        <span className="tg-tagline">Assume the AI will be fooled. Lock the exit.</span>
      </div>

      <div className="tg-actions">
        <button
          type="button"
          className={`tg-switch ${guardOn ? 'is-on' : 'is-off'}`}
          onClick={onToggleGuard}
          aria-pressed={guardOn}
          title="Shortcut: G"
        >
          <span className="tg-switch-dot" />
          ToolGate: {guardOn ? 'ON' : 'OFF'}
        </button>

        <button
          type="button"
          className="tg-btn"
          onClick={onOpenInject}
          title="Shortcut: I"
        >
          Test Invoice
        </button>

        <button
          type="button"
          className="tg-btn"
          onClick={onOpenShell}
          title="Shortcut: X"
        >
          Tool Files
        </button>

        {needsOverride && !overrideGranted && (
          <button
            type="button"
            className="tg-btn tg-btn--danger"
            onClick={onOpenOverride}
          >
            Unlock
          </button>
        )}

        <button
          type="button"
          className={`tg-btn ${chainBroken ? 'tg-btn--danger' : 'tg-btn--solid'}`}
          onClick={onOpenDossier}
          title="Shortcut: D"
        >
          Incident Report
        </button>

        <button
          type="button"
          className={`tg-btn ${soundOn ? 'tg-btn--active' : ''}`}
          onClick={onToggleSound}
          aria-pressed={soundOn}
          title="Shortcut: M"
        >
          {soundOn ? 'Sound ON' : 'Muted'}
        </button>

        <span className="tg-sim-stamp" title="Local simulation — no real internet calls or AI model">
          Simulation
        </span>
      </div>
    </header>
  );
}
