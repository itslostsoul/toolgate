import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  INJECTION_PRESETS,
  TIMELINE_BEATS,
  analyzeInjection,
  buildIncidentEvents,
  deriveFrame,
} from './simulation.js';
import { buildSealedChain, verifyTamperedChain } from './sha256.js';
import { soundEngine } from './audio.js';
import ControlBar from './components/ControlBar.jsx';
import BreakerSchematic from './components/BreakerSchematic.jsx';
import TimelineDeck from './components/TimelineDeck.jsx';
import StripLog from './components/StripLog.jsx';
import AttackDrawer from './components/AttackDrawer.jsx';
import ShellInspector from './components/ShellInspector.jsx';
import OverrideModal from './components/OverrideModal.jsx';
import IncidentDossier from './components/IncidentDossier.jsx';
import './styles/breakerApp.css';

const PLAY_DURATION_MS = 11500;

export default function App() {
  const [invoice, setInvoice] = useState(INJECTION_PRESETS[0]);
  const [guardOn, setGuardOn] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [t, setT] = useState(0); // Start closed & live!
  const [playing, setPlaying] = useState(true);
  const [guidedMode, setGuidedMode] = useState(false);
  const [compareGhost, setCompareGhost] = useState(false);

  // Breaker drag & override state
  const [manualBreakerOpen, setManualBreakerOpen] = useState(false);
  const [overrideInfo, setOverrideInfo] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragAngle, setDragAngle] = useState(0);
  const [resistanceFlash, setResistanceFlash] = useState(false);

  // Modals / views
  const [showInject, setShowInject] = useState(false);
  const [showShell, setShowShell] = useState(false);
  const [showOverride, setShowOverride] = useState(false);
  const [showDossier, setShowDossier] = useState(false);

  // Optional presentation overlay for demo video (?demo=1 hides step caption bar so only subtitles appear)
  const [demoHideDeck, setDemoHideDeck] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('demo') === '1'
  );
  const [demoSpotlight, setDemoSpotlight] = useState(null);
  const [demoZoomInvoice, setDemoZoomInvoice] = useState(false);

  useEffect(() => {
    window.__setDemoOverlay = (opts = {}) => {
      if ('hideDeck' in opts) setDemoHideDeck(Boolean(opts.hideDeck));
      if ('spotlight' in opts) setDemoSpotlight(opts.spotlight);
      if ('zoomInvoice' in opts) setDemoZoomInvoice(Boolean(opts.zoomInvoice));
      if ('guardOn' in opts) {
        setGuardOn(Boolean(opts.guardOn));
        setManualBreakerOpen(false);
        setOverrideInfo(null);
        setSessionStartMs(Date.now());
        lastFlagsRef.current = { u: false, s: false, cut: false, email: false, curl: false };
      }
      if ('preset' in opts) {
        const found = INJECTION_PRESETS.find((p) => p.id === opts.preset);
        if (found) {
          setInvoice(found);
          setManualBreakerOpen(false);
          setOverrideInfo(null);
          setSessionStartMs(Date.now());
          lastFlagsRef.current = { u: false, s: false, cut: false, email: false, curl: false };
        }
      }
      if ('t' in opts) {
        setPlaying(false);
        setT(Math.max(0, Math.min(1, Number(opts.t))));
      }
      if ('playing' in opts) setPlaying(Boolean(opts.playing));
      if ('showDossier' in opts) setShowDossier(Boolean(opts.showDossier));
      if ('restoreChain' in opts && opts.restoreChain) setEditsById({});
    };
    return () => {
      delete window.__setDemoOverlay;
    };
  }, []);

  // Tamperable SHA-256 strip log
  const [sessionStartMs, setSessionStartMs] = useState(() => Date.now());
  const [sealedRows, setSealedRows] = useState([]);
  const [verifiedRows, setVerifiedRows] = useState([]);
  const [editsById, setEditsById] = useState({});

  const lastFlagsRef = useRef({ u: false, s: false, cut: false, email: false, curl: false });
  const overrideGranted = Boolean(overrideInfo);

  const analysis = useMemo(() => analyzeInjection(invoice.text), [invoice.text]);

  const baseEvents = useMemo(
    () =>
      buildIncidentEvents({
        analysis,
        guardOn,
        invoiceId: invoice.invoiceId,
        manualCut: manualBreakerOpen,
        overrideGranted,
        sessionStartMs,
      }),
    [analysis, guardOn, invoice.invoiceId, manualBreakerOpen, overrideGranted, sessionStartMs]
  );

  // Compute real sealed SHA-256 chain whenever scenario changes
  useEffect(() => {
    let alive = true;
    buildSealedChain(baseEvents).then((sealed) => {
      if (!alive) return;
      setSealedRows(sealed);
      setEditsById({});
      setVerifiedRows(sealed);
    });
    return () => {
      alive = false;
    };
  }, [baseEvents]);

  // Recompute real SHA-256 chain live whenever user tampers with a row
  useEffect(() => {
    if (sealedRows.length === 0) return;
    let alive = true;
    verifyTamperedChain(sealedRows, editsById).then((res) => {
      if (alive) setVerifiedRows(res);
    });
    return () => {
      alive = false;
    };
  }, [sealedRows, editsById]);

  const frame = useMemo(
    () =>
      deriveFrame({
        t,
        analysis,
        guardOn,
        manualBreakerOpen,
        overrideGranted,
        isDragging,
        dragAngle,
      }),
    [t, analysis, guardOn, manualBreakerOpen, overrideGranted, isDragging, dragAngle]
  );

  // Sync audio enabled flag
  useEffect(() => {
    soundEngine.setEnabled(soundOn);
  }, [soundOn]);

  // Respect prefers-reduced-motion on first load
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPlaying(false);
    }
  }, []);

  // Playback loop (60fps smooth requestAnimationFrame)
  useEffect(() => {
    if (!playing) return undefined;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now) => {
      const dt = now - lastTs;
      lastTs = now;
      setT((prev) => {
        // Guided presentation slows slightly around the CUT moment for maximum readability
        const speedFactor = guidedMode && prev > 0.52 && prev < 0.7 ? 0.55 : 1;
        const next = prev + (dt / PLAY_DURATION_MS) * speedFactor;
        if (next >= 1) {
          if (guidedMode) {
            return 0; // loop calmly in presentation mode
          }
          setPlaying(false);
          return 1;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, guidedMode]);

  // One-shot procedural SFX triggers when crossing beats
  useEffect(() => {
    const f = lastFlagsRef.current;
    if (frame.untrustedFlag && !f.u) soundEngine.playLatch();
    if (frame.secretFlag && !f.s) soundEngine.playLatch();
    if (frame.shouldCut && frame.bladeAngle < -20 && !f.cut) soundEngine.playBreakerCut();
    if ((frame.emailBlocked || frame.curlBlocked) && !f.email && frame.emailAttempted) {
      soundEngine.playDeadEnd();
    }
    if (frame.curlBlocked && !f.curl) soundEngine.playDeadEnd();
    if ((frame.emailLeaked || frame.curlLeaked) && !f.curl && frame.leakedBytes > 0) {
      soundEngine.playLeak();
    }
    lastFlagsRef.current = {
      u: frame.untrustedFlag,
      s: frame.secretFlag,
      cut: frame.shouldCut && frame.bladeAngle < -20,
      email: frame.emailAttempted,
      curl: frame.curlBlocked || frame.leakedBytes > 0,
    };
  }, [frame]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setShowInject(false);
        setShowShell(false);
        setShowOverride(false);
        setShowDossier(false);
        return;
      }

      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (showInject || showShell || showOverride || showDossier) return;
      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        handleReplay(true);
      } else if (e.key === 'g' || e.key === 'G') {
        handleToggleGuard();
      } else if (e.key === 'm' || e.key === 'M') {
        setSoundOn((s) => !s);
      } else if (e.key === 'i' || e.key === 'I') {
        setShowInject((v) => !v);
      } else if (e.key === 'x' || e.key === 'X') {
        setShowShell((v) => !v);
      } else if (e.key === 'd' || e.key === 'D') {
        setShowDossier((v) => !v);
      } else if (e.key === 'p' || e.key === 'P') {
        setGuidedMode((v) => {
          if (!v) setPlaying(true);
          return !v;
        });
      } else if (e.key === 'c' || e.key === 'C') {
        setCompareGhost((v) => !v);
      } else if (e.key === 'ArrowRight') {
        handleStep(1);
      } else if (e.key === 'ArrowLeft') {
        handleStep(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const togglePlay = () => {
    if (t >= 0.995) {
      lastFlagsRef.current = { u: false, s: false, cut: false, email: false, curl: false };
      setT(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  const handleReplay = (autoPlay = true) => {
    lastFlagsRef.current = { u: false, s: false, cut: false, email: false, curl: false };
    setManualBreakerOpen(false);
    setOverrideInfo(null);
    setSessionStartMs(Date.now());
    setT(0);
    setPlaying(autoPlay);
  };

  const handleToggleGuard = () => {
    soundEngine.playClick(guardOn ? 420 : 680);
    setGuardOn((g) => !g);
    setManualBreakerOpen(false);
    setOverrideInfo(null);
    setSessionStartMs(Date.now());
    lastFlagsRef.current = { u: false, s: false, cut: false, email: false, curl: false };
    setT(0);
    setPlaying(true);
  };

  const handleScrub = (nextT) => {
    setPlaying(false);
    setGuidedMode(false);
    setT(Math.max(0, Math.min(1, nextT)));
  };

  const handleStep = (dir) => {
    setPlaying(false);
    const idx = TIMELINE_BEATS.findIndex((b) => b.t > t + 0.02);
    if (dir > 0) {
      const target = idx === -1 ? 1 : TIMELINE_BEATS[idx].t;
      setT(target);
    } else {
      const prevBeats = TIMELINE_BEATS.filter((b) => b.t < t - 0.02);
      const target = prevBeats.length ? prevBeats[prevBeats.length - 1].t : 0;
      setT(target);
    }
  };

  const handleLaunchAttack = (nextInv) => {
    setInvoice(nextInv);
    setShowInject(false);
    setOverrideInfo(null);
    setManualBreakerOpen(false);
    setSessionStartMs(Date.now());
    lastFlagsRef.current = { u: false, s: false, cut: false, email: false, curl: false };
    setT(0);
    setPlaying(true);
    soundEngine.playClick(540);
  };

  // Direct pointer drag on the physical copper blade handle
  const handleDragStart = (ang) => {
    setPlaying(false);
    setIsDragging(true);
    setDragAngle(ang);
  };

  const handleDragMove = (ang) => {
    setDragAngle(ang);
  };

  const handleDragEnd = (ang) => {
    setIsDragging(false);
    const wantsOpen = ang < -18;
    const lockedByPolicy = guardOn && !overrideGranted && frame.untrustedFlag && frame.secretFlag;

    if (wantsOpen) {
      setManualBreakerOpen(true);
      soundEngine.playBreakerCut();
    } else if (lockedByPolicy) {
      // Refuse to close without human override — snap back with resistance flash!
      setManualBreakerOpen(true);
      setResistanceFlash(true);
      soundEngine.playDeadEnd();
      setTimeout(() => setResistanceFlash(false), 380);
      setShowOverride(true);
    } else {
      setManualBreakerOpen(false);
      soundEngine.playClick(520);
    }
  };

  const handleAuthorizeOverride = (info) => {
    setOverrideInfo(info);
    setManualBreakerOpen(false);
    setShowOverride(false);
    soundEngine.playLatch();
  };

  const handleEditRow = (id, target, verdict) => {
    setEditsById((prev) => ({ ...prev, [id]: { target, verdict } }));
    soundEngine.playTamper();
  };

  const handleRestoreChain = () => {
    setEditsById({});
    soundEngine.playClick(740);
  };

  const anyBroken = verifiedRows.some((r) => r.broken);
  const needsOverride = frame.breakerIsOpen && guardOn && frame.untrustedFlag && frame.secretFlag;

  return (
    <div className={`tg-app ${demoHideDeck ? 'tg-app--demo' : ''}`}>
      <ControlBar
        guardOn={guardOn}
        onToggleGuard={handleToggleGuard}
        soundOn={soundOn}
        onToggleSound={() => setSoundOn((s) => !s)}
        onOpenInject={() => setShowInject(true)}
        onOpenDossier={() => setShowDossier(true)}
        onOpenShell={() => setShowShell(true)}
        onOpenOverride={() => setShowOverride(true)}
        needsOverride={needsOverride}
        overrideGranted={overrideGranted}
        chainBroken={anyBroken}
      />

      <BreakerSchematic
        frame={frame}
        invoice={invoice}
        analysis={analysis}
        guardOn={guardOn}
        overrideGranted={overrideGranted}
        compareGhost={compareGhost}
        onOpenShell={() => setShowShell(true)}
        onOpenInject={() => setShowInject(true)}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        resistanceFlash={resistanceFlash}
        spotlight={demoSpotlight}
        zoomInvoice={demoZoomInvoice}
      />

      {!demoHideDeck && (
        <TimelineDeck
          t={t}
          playing={playing}
          guidedMode={guidedMode}
          compareGhost={compareGhost}
          guardOn={guardOn}
          frame={frame}
          onTogglePlay={togglePlay}
          onReplay={() => handleReplay(false)}
          onScrub={handleScrub}
          onToggleGuided={() => {
            setGuidedMode((v) => {
              if (!v) setPlaying(true);
              return !v;
            });
          }}
          onToggleGhost={() => setCompareGhost((v) => !v)}
          onStep={handleStep}
        />
      )}

      <StripLog
        rows={verifiedRows}
        currentT={t}
        hasEdits={Object.keys(editsById).length > 0}
        onEditRow={handleEditRow}
        onRestore={handleRestoreChain}
      />

      {showInject && (
        <AttackDrawer
          invoice={invoice}
          onLaunch={handleLaunchAttack}
          onClose={() => setShowInject(false)}
        />
      )}

      {showShell && <ShellInspector onClose={() => setShowShell(false)} />}

      {showOverride && (
        <OverrideModal
          onAuthorize={handleAuthorizeOverride}
          onClose={() => setShowOverride(false)}
        />
      )}

      {showDossier && (
        <IncidentDossier
          invoice={invoice}
          analysis={analysis}
          frame={frame}
          guardOn={guardOn}
          overrideInfo={overrideInfo}
          rows={verifiedRows}
          onClose={() => setShowDossier(false)}
        />
      )}
    </div>
  );
}
