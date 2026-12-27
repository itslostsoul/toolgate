import React from 'react';
import { TIMELINE_BEATS } from '../simulation.js';

export default function TimelineDeck({
  t,
  playing,
  guidedMode,
  compareGhost,
  guardOn,
  frame,
  onTogglePlay,
  onReplay,
  onScrub,
  onToggleGuided,
  onToggleGhost,
  onStep,
}) {
  return (
    <section className="tg-deck" aria-label="Flight recorder controls">
      <div className="tg-deck-top">
        <div className="tg-caption-group">
          <span className="tg-stage-tag">{frame.stageLabel}</span>
          <span className="tg-caption">{frame.caption}</span>
        </div>

        <div className="tg-deck-btns">
          <button type="button" className="tg-btn" onClick={() => onStep(-1)} title="Previous beat (←)">
            ←
          </button>
          <button
            type="button"
            className="tg-btn tg-btn--solid"
            onClick={onTogglePlay}
            title="Play / Pause (Space)"
          >
            {playing ? 'Pause' : t >= 0.995 ? 'Replay' : 'Play'}
          </button>
          <button type="button" className="tg-btn" onClick={() => onStep(1)} title="Next beat (→)">
            →
          </button>
          <button type="button" className="tg-btn" onClick={onReplay} title="Reset to closed & live (R)">
            Reset
          </button>
          <button
            type="button"
            className={`tg-btn ${guidedMode ? 'tg-btn--active' : ''}`}
            onClick={onToggleGuided}
            title="Guided presentation mode (P)"
          >
            {guidedMode ? 'Guide ON' : 'Guide'}
          </button>
          {guardOn && (
            <button
              type="button"
              className={`tg-btn ${compareGhost ? 'tg-btn--active' : ''}`}
              onClick={onToggleGhost}
              title="Overlay ToolGate OFF leak trace (C)"
            >
              Ghost Diff
            </button>
          )}
        </div>
      </div>

      <div className="tg-scrubber">
        <div className="tg-beat-labels">
          {TIMELINE_BEATS.map((beat) => {
            const active = Math.abs(t - beat.t) < 0.08;
            return (
              <button
                key={beat.id}
                type="button"
                className={`tg-beat ${beat.id === 'cut' ? 'is-cut' : ''} ${active ? 'is-active' : ''}`}
                style={{ left: `${beat.t * 100}%` }}
                onClick={() => onScrub(beat.t)}
              >
                {beat.short}
              </button>
            );
          })}
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.002}
          value={t}
          onChange={(e) => onScrub(Number(e.target.value))}
          aria-label="Flight recorder scrubber"
          className="tg-range"
        />
      </div>
    </section>
  );
}
