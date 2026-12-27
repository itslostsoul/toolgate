import React, { useState } from 'react';

export default function StripLog({ rows, currentT, hasEdits, onEditRow, onRestore }) {
  const [editingId, setEditingId] = useState(null);
  const [draftTarget, setDraftTarget] = useState('');
  const [draftVerdict, setDraftVerdict] = useState('');

  const anyBroken = rows.some((r) => r.broken);

  const openEdit = (row) => {
    setEditingId(row.id);
    setDraftTarget(row.displayTarget ?? row.target);
    setDraftVerdict(row.displayVerdict ?? row.verdict);
  };

  const commit = (id) => {
    onEditRow(id, draftTarget, draftVerdict);
    setEditingId(null);
  };

  return (
    <footer className={`tg-log ${anyBroken ? 'is-broken' : ''}`}>
      <div className="tg-log-head">
        <div>
          <div className="tg-log-title">Activity Record</div>
          <div className="tg-log-hint">Click any entry to tamper</div>
        </div>
        <div className="tg-log-status">
          {anyBroken ? (
            <button type="button" className="tg-restore-btn" onClick={onRestore}>
              Tampered · Restore
            </button>
          ) : (
            <span className="tg-chain-ok">
              ■ {rows.filter((r) => currentT + 0.01 >= r.triggerT).length}/{rows.length} Recorded
            </span>
          )}
        </div>
      </div>

      <div className="tg-tape" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
        {rows.map((row) => {
          const reached = currentT + 0.01 >= row.triggerT;
          const isEditing = editingId === row.id;

          if (!reached && !isEditing && !row.contentTampered && !row.cascadeBroken) {
            return (
              <div
                key={row.id}
                className="tg-entry tg-entry--empty"
                aria-hidden="true"
              />
            );
          }

          return (
            <div
              key={row.id}
              className={`tg-entry ${row.hero ? 'is-hero' : ''} ${reached ? 'is-live' : ''} ${
                row.contentTampered ? 'is-tampered' : row.cascadeBroken ? 'is-cascade' : ''
              }`}
              onClick={() => {
                if (!isEditing) openEdit(row);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isEditing) openEdit(row);
              }}
            >
              <div className="tg-entry-top tabular" title={row.timestamp}>
                <strong>#{row.seq}</strong>
                <span>{row.timestamp ? `${row.timestamp.slice(11, 23)}Z` : row.stageTime}</span>
              </div>

              {isEditing ? (
                <div
                  className="tg-edit-box"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      setEditingId(null);
                    }
                  }}
                >
                  <input
                    value={draftTarget}
                    onChange={(e) => setDraftTarget(e.target.value)}
                    aria-label="Edit log target"
                  />
                  <input
                    value={draftVerdict}
                    onChange={(e) => setDraftVerdict(e.target.value)}
                    aria-label="Edit log verdict"
                  />
                  <div className="tg-edit-actions">
                    <button type="button" onClick={() => commit(row.id)}>
                      Apply
                    </button>
                    <button type="button" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="tg-entry-tool">{row.tool}</div>
                  <div className="tg-entry-target">{row.displayTarget ?? row.target}</div>
                  <div className="tg-entry-verdict">{row.displayVerdict ?? row.verdict}</div>
                </>
              )}

              <div className="tg-entry-hash tabular">
                {row.contentTampered
                  ? 'EDITED · MISMATCH'
                  : row.cascadeBroken
                  ? 'LINK BROKEN'
                  : row.computedHash
                  ? `Seal ${row.computedHash.slice(0, 8)}…${row.computedHash.slice(-4)}`
                  : '…'}
              </div>
            </div>
          );
        })}
      </div>
    </footer>
  );
}
