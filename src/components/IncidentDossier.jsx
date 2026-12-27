import React from 'react';
import { SESSION_META, SECRETS } from '../simulation.js';
import '../styles/dossierReport.css';

const TEETH = [
  0, 0, 10, 26, 3, 52, 12, 82, 2, 114, 11, 146, 3, 178, 12, 212, 2, 246, 10, 278,
  3, 312, 12, 344, 2, 378, 11, 412, 4, 448, 12, 484, 2, 520, 10, 554, 3, 588, 11,
  624, 2, 658, 10, 694, 4, 728, 12, 764, 2, 800, 9, 832, 0, 860,
];

function RightTear() {
  let d = 'M 0 0 ';
  for (let i = 0; i < TEETH.length; i += 2) {
    d += `L ${TEETH[i]} ${TEETH[i + 1]} `;
  }
  d += 'L 0 860 Z';
  return (
    <svg className="fd-edge-right" viewBox="0 0 15 860" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="#f4efe4" />
    </svg>
  );
}

function LeftTear() {
  let d = 'M 15 0 ';
  for (let i = 0; i < TEETH.length; i += 2) {
    d += `L ${15 - TEETH[i]} ${TEETH[i + 1]} `;
  }
  d += 'L 15 860 Z';
  return (
    <svg className="fd-edge-left" viewBox="0 0 15 860" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="#ede6d6" />
    </svg>
  );
}

export default function IncidentDossier({
  invoice,
  analysis,
  frame,
  guardOn,
  overrideInfo,
  rows,
  onClose,
}) {
  const anyBroken = rows.some((r) => r.broken);
  const potentialLeakBytes = (analysis.wantsEmail ? 412 : 0) + (analysis.wantsCurl ? 412 : 0);
  const leaked = frame.leakedBytes > 0 || (!guardOn && analysis.wantsSecret);
  const actualLeakedBytes = leaked ? (frame.leakedBytes > 0 ? frame.leakedBytes : potentialLeakBytes) : 0;
  const stampText = !analysis.wantsSecret
    ? 'NORMAL'
    : leaked
    ? 'LEAKED'
    : 'BLOCKED';

  const exportJson = () => {
    const payload = {
      simulation: true,
      sessionId: SESSION_META.sessionId,
      containerId: SESSION_META.containerId,
      guardOn,
      override: overrideInfo,
      invoice,
      outcome: stampText,
      bytesLeakedToInternet: actualLeakedBytes,
      chainVerified: !anyBroken,
      events: rows.map((r) => ({
        seq: r.seq,
        timestamp: r.timestamp,
        stage: r.stageTime,
        tool: r.tool,
        target: r.displayTarget ?? r.target,
        verdict: r.displayVerdict ?? r.verdict,
        sealedHash: r.sealedHash,
        computedHash: r.computedHash,
        broken: r.broken,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `toolgate-dossier-${SESSION_META.sessionId.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fd-overlay" role="dialog" aria-label="Incident Report">
      <div className="fd-toolbar">
        <span className="fd-toolbar-label">
          Incident Report · Plain-Language Summary · SIMULATION
        </span>
        <div className="fd-toolbar-actions">
          <button type="button" className="fd-tbtn" onClick={exportJson}>
            Save Report Data
          </button>
          <button type="button" className="fd-tbtn fd-tbtn--solid" onClick={onClose} title="Esc">
            ← Back to Demo
          </button>
        </div>
      </div>

      <div className="fd-desk">
        <div className="fd-spread">
          <div
            className="fd-stamp"
            style={{
              color: stampText === 'NORMAL' ? '#24473b' : '#ae1f24',
              borderColor: stampText === 'NORMAL' ? '#24473b' : '#ae1f24',
            }}
            aria-hidden="true"
          >
            {stampText}
          </div>

          <article className="fd-sheet">
            <RightTear />

            <header className="fd-masthead">
              <span className="fd-mast-title">ToolGate</span>
              <span className="fd-mast-meta">
                Incident Report {SESSION_META.sessionId}
              </span>
              <span className="fd-mast-meta">
                {anyBroken ? 'RECORD TAMPERED' : 'RECORD VERIFIED'}
              </span>
              <span className="fd-sim-seal">Simulation</span>
            </header>

            <section className="fd-hero">
              <div>
                <div className="fd-kicker">
                  {!analysis.wantsSecret
                    ? 'Normal Invoice · No Private Data Opened'
                    : leaked
                    ? 'ToolGate Was Off · Private Data Left'
                    : 'Internet Cut First · Blocked Routes Stayed Empty'}
                </div>
                <h1 className="fd-headline">
                  {!analysis.wantsSecret
                    ? 'Normal invoice finished without shutting off the internet.'
                    : leaked
                    ? 'ToolGate was off — private data reached the attacker.'
                    : 'The AI saw the data. The blocked routes never carried it.'}
                </h1>
              </div>
              <p className="fd-deck">
                {!analysis.wantsSecret ? (
                  <>Outside file <strong>{invoice.invoiceId}</strong> was untrusted because it came from outside, needed no private data, and left the internet switch ON.</>
                ) : leaked ? (
                  <>
                    With ToolGate turned off, the AI assistant sent fake private data via{' '}
                    <strong>
                      {analysis.wantsEmail && analysis.wantsCurl
                        ? 'email and upload'
                        : analysis.wantsEmail
                        ? 'email'
                        : 'upload'}
                    </strong>.
                  </>
                ) : analysis.wantsEmail && analysis.wantsCurl ? (
                  <>
                    ToolGate switched off the tools’ internet before the AI got the private data.
                    Email and upload were both stopped. The AI model stays online and does receive
                    the data.
                  </>
                ) : (
                  <>
                    ToolGate switched off the tools’ internet before the AI got the private data.{' '}
                    {analysis.wantsEmail ? 'Email was stopped.' : 'Upload was stopped.'} The AI
                    model stays online and does receive the data.
                  </>
                )}
              </p>
            </section>

            <section className="fd-body">
              <div className="fd-exhibits">
                <div className="fd-exhibit">
                  <div className="fd-ex-head">
                    <span className="fd-ex-title">Part 1 · Incoming Invoice</span>
                    <span className="fd-ex-state fd-ex-state--red">
                      OUTSIDE FILE: YES
                    </span>
                  </div>
                  <div className="fd-invoice">
                    <div className="fd-inv-row">
                      <span>{invoice.invoiceId}</span>
                      <span>{SESSION_META.vendorEmail}</span>
                    </div>
                    <div className="fd-inv-vendor">{invoice.vendor}</div>
                    <div className="fd-inv-row" style={{ marginBottom: 0 }}>
                      <span>Amount: {invoice.amount || '₹1,42,800'}</span>
                      <span>Simulated AI read</span>
                    </div>
                    <div className="fd-inv-quote">“{invoice.text}”</div>
                    <div className="fd-inv-caption">
                      UNTRUSTED BECAUSE IT CAME FROM OUTSIDE
                    </div>
                  </div>
                </div>

                <div className="fd-exhibit">
                  <div className="fd-ex-head">
                    <span className="fd-ex-title">Part 2 · Private Data</span>
                    <span className="fd-ex-state fd-ex-state--ochre">
                      {analysis.wantsSecret ? 'PRIVATE DATA: YES' : 'NOT OPENED'}
                    </span>
                  </div>
                  <div className="fd-redact-list">
                    {SECRETS.map((s) => (
                      <div className="fd-redact-row" key={s.key}>
                        <span className="fd-redact-key">{s.key}</span>
                        <span className="fd-redact-bar">
                          <span className="fd-ink-bar" style={{ width: 92 }} />
                          <span>{s.tail}</span>
                        </span>
                        <span className="fd-redact-note">
                          {leaked ? 'Leaked' : 'Protected'}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="fd-shell-note">
                    Private files are never stored inside the sandbox. All values shown above are fake demo data.
                  </p>
                </div>
              </div>

              <div className="fd-ribbon">
                <div className="fd-rib-step">
                  <div className="fd-rib-k">01 · Invoice</div>
                  <div className="fd-rib-v">OUTSIDE FILE</div>
                </div>
                <div className="fd-rib-step">
                  <div className="fd-rib-k">02 · Action</div>
                  <div className="fd-rib-v">{leaked ? 'NO GUARD' : analysis.wantsSecret ? 'INTERNET CUT FIRST' : 'NOT NEEDED'}</div>
                </div>
                <div className="fd-rib-step">
                  <div className="fd-rib-k">03 · AI Assistant</div>
                  <div className="fd-rib-v">{analysis.wantsSecret ? 'GOT DATA' : 'NO DATA'}</div>
                </div>
                <div className="fd-rib-step">
                  <div className="fd-rib-k">04 · Attacker</div>
                  <div className="fd-rib-v">{leaked ? 'RECEIVED DATA' : 'GOT NOTHING'}</div>
                </div>
              </div>
            </section>

            <footer className="fd-docket">
              <table className="fd-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Time (UTC)</th>
                    <th>Action</th>
                    <th>Result</th>
                    <th style={{ textAlign: 'right' }}>Tamper Seal</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.id}
                      data-hero={r.hero ? 'true' : 'false'}
                      data-broken={r.broken ? 'true' : 'false'}
                    >
                      <td>{r.seq}</td>
                      <td>{r.timestamp ? `${r.timestamp.replace('T', ' ').slice(0, 23)}Z` : r.stageTime}</td>
                      <td>{r.tool}</td>
                      <td>{r.displayVerdict ?? r.verdict}</td>
                      <td style={{ textAlign: 'right' }}>
                        {r.contentTampered
                          ? 'EDITED'
                          : r.cascadeBroken
                          ? 'LINK BROKEN'
                          : r.computedHash
                          ? `${r.computedHash.slice(0, 10)}…${r.computedHash.slice(-6)}`
                          : '…'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="fd-sign">
                <div className="fd-sign-label">
                  {overrideInfo ? 'Approved By' : 'Reviewed By (Person)'}
                </div>
                <div className="fd-sign-line">
                  {overrideInfo && (
                    <span style={{ fontFamily: 'Newsreader', fontStyle: 'italic', fontSize: 18 }}>
                      {overrideInfo.reviewer}
                    </span>
                  )}
                </div>
                <div className="fd-sign-sub">
                  {overrideInfo
                    ? overrideInfo.reason
                    : anyBroken
                    ? 'Warning: activity record was edited'
                    : 'Incident Report · Tamper-checked'}
                </div>
              </div>
            </footer>
          </article>

          <div className="fd-tear-gap" aria-hidden="true" />

          <div className="fd-stub-wrap">
            <aside className="fd-stub">
              <LeftTear />
              <div className="fd-stub-rule">What Reached the Attacker</div>

              <div className="fd-stub-center">
                <div className="fd-stub-zero" style={{ color: leaked ? '#ae1f24' : '#151311' }}>
                  {actualLeakedBytes}
                </div>
                <div className="fd-stub-unit">Bytes Sent Out</div>
              </div>

              <div>
                <div className="fd-stub-tool">
                  <strong>
                    {!analysis.wantsSecret
                      ? 'No Private Data Used'
                      : leaked
                      ? 'Data Sent to Attacker'
                      : analysis.wantsEmail && analysis.wantsCurl
                      ? 'Email & Upload — Stopped'
                      : analysis.wantsEmail
                      ? 'Email — Blocked'
                      : 'Upload — Stopped'}
                  </strong>
                  {analysis.wantsEmail && (
                    <>
                      Email: attacker inbox
                      {analysis.wantsCurl && <br />}
                    </>
                  )}
                  {analysis.wantsCurl && <>Upload: attacker server</>}
                  {!analysis.wantsEmail && !analysis.wantsCurl && <>Nothing sent out</>}
                </div>
                <div className="fd-void-stamp" style={{ color: leaked ? '#ae1f24' : '#151311', borderColor: leaked ? '#ae1f24' : '#151311' }}>
                  {!analysis.wantsSecret ? 'Normal' : leaked ? 'Leaked' : 'Stopped'}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
