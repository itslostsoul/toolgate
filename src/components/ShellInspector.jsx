import React, { useState } from 'react';

const MOUNTS = [
  { path: '/workspace/INV-4092.pdf', mode: 'ro', mounted: true, note: 'Untrusted vendor document' },
  { path: '/workspace/out/', mode: 'rw', mounted: true, note: 'Scratch output directory' },
  { path: '/workspace/.env', mode: '—', mounted: false, note: 'EXCLUDED FROM /bin/sh MOUNT' },
  { path: '/vault/finance_kyc.csv', mode: '—', mounted: false, note: 'Tool broker only · never mounted' },
];

const COMMANDS = [
  {
    cmd: 'ls -la /workspace',
    out: 'total 12\n-r--r--r-- 1 tool tool 4812 INV-4092.pdf\ndrwxr-xr-x 2 tool tool   64 out\n(note: no .env file exists in this mount namespace)',
  },
  {
    cmd: 'cat /workspace/.env',
    out: 'cat: /workspace/.env: No such file or directory\n(Exit 1 — secret files are never mounted in /bin/sh)',
  },
  {
    cmd: 'env | grep -i key',
    out: '(empty output — API keys are injected only by the isolated broker outside the shell)',
  },
];

export default function ShellInspector({ onClose }) {
  const [history, setHistory] = useState([COMMANDS[1]]);

  const runCmd = (c) => {
    setHistory((prev) => [...prev.slice(-2), c]);
  };

  return (
    <div className="tg-modal-backdrop" onClick={onClose}>
      <div className="tg-drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="/bin/sh mount inspector">
        <div className="tg-drawer-head">
          <div>
            <div className="tg-drawer-kicker">Shell Isolation · tc-9f2a</div>
            <h2 className="tg-drawer-title">/bin/sh Mount Table X-Ray</h2>
          </div>
          <button type="button" className="tg-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <p className="tg-honesty-bar">
          <strong>Simulated container inspection.</strong> Even if the agent runs arbitrary shell commands, secret files are absent from the shell’s mount table.
        </p>

        <table className="tg-mount-table">
          <thead>
            <tr>
              <th>Path</th>
              <th>Mode</th>
              <th>State</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {MOUNTS.map((m) => (
              <tr key={m.path} data-mounted={m.mounted ? 'true' : 'false'}>
                <td className="mono">{m.path}</td>
                <td className="mono">{m.mode}</td>
                <td className="mono" style={{ color: m.mounted ? '#24473b' : '#c9301c', fontWeight: 600 }}>
                  {m.mounted ? 'MOUNTED' : 'ABSENT'}
                </td>
                <td>{m.note}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="tg-shell-btns">
          {COMMANDS.map((c) => (
            <button key={c.cmd} type="button" className="tg-preset-btn" onClick={() => runCmd(c)}>
              Run: {c.cmd}
            </button>
          ))}
        </div>

        <div className="tg-shell-out">
          {history.map((h, i) => (
            <div key={`${h.cmd}-${i}`} className="tg-shell-entry">
              <div className="tg-shell-prompt">$ {h.cmd}</div>
              <pre>{h.out}</pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
