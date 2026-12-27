// Single source of truth for ALL coordinates, wires, traces, and packet paths
// inside viewBox="0 0 1560 560". Every trace & packet derives from these polylines
// so no animated trace can ever drift, cross, or cut diagonally across an elbow.

export const LAYOUT = {
  // Col 1: AI AGENT (OUTSIDE container, keeps own Model API link)
  modelApi: { x: 28, y: 86, w: 220, h: 72 },
  agent: { x: 28, y: 224, w: 220, h: 158 },

  // Col 2: TOOLGATE + SECRET VAULT (secrets held behind ToolGate, OUTSIDE container!)
  secrets: { x: 304, y: 74, w: 236, h: 84 },
  toolgate: { x: 304, y: 184, w: 236, h: 190 },
  emailGate: { x: 304, y: 424, w: 236, h: 86 },

  // Col 3: TOOL CONTAINER (untrusted files + /bin/sh — NO secret files inside!)
  container: { x: 594, y: 98, w: 286, h: 306 },
  invoice: { x: 612, y: 126, w: 250, h: 108 },
  shell: { x: 612, y: 292, w: 250, h: 88 },

  // Col 4: BREAKER (ONLY container internet link goes through here!)
  breaker: {
    pivotX: 1018,
    pivotY: 344,
    jawX: 1202,
    bladeLen: 176,
    pinOffset: 114,
  },

  // Col 5: INTERNET / EXTERNAL SINK
  internet: { x: 1310, y: 116, w: 222, h: 394 },
};

// Shared exact polyline definitions — ZERO crossings anywhere!
export const WIRES = {
  // Agent <-> its own Model API (stays LIVE even after container internet cut!)
  modelLink: [
    [138, 224],
    [138, 158],
  ],

  // UPPER port: Agent <-> ToolGate (tool requests & secret data return AFTER cut!)
  agentToolReturn: [
    [248, 286],
    [304, 286],
  ],

  // LOWER port: Agent -> ToolGate send_email (routed BELOW tool return — NEVER crosses!)
  agentEmailCall: [
    [248, 348],
    [276, 348],
    [276, 467],
    [304, 467],
  ],

  // Secret Vault (outside container) straight down into ToolGate S latch
  secretBus: [
    [422, 158],
    [422, 184],
  ],

  // Internal ToolGate vertical lockout bar (ToolGate -> send_email bay inside Col 2)
  emailLockout: [
    [422, 374],
    [422, 424],
  ],

  // Invoice (inside Container) -> ToolGate U latch (orthogonal, zero crossing!)
  taintBus: [
    [612, 180],
    [572, 180],
    [572, 260],
    [540, 260],
  ],

  // ToolGate internal secret return path (ToolGate -> Agent)
  secretReturnToAgent: [
    [304, 286],
    [248, 286],
  ],

  // /bin/sh inside Tool Container -> Breaker left hinge (curl originates in shell!)
  curlUpstream: [
    [862, 344],
    [1008, 344],
  ],

  // curl stopped in dedicated dead-end space between container wall (880) and hinge (1008)
  curlToDeadEnd: [
    [862, 344],
    [952, 344],
  ],

  // curl full path when breaker CLOSED (ToolGate OFF or Ghost)
  curlToInternet: [
    [862, 344],
    [1310, 344],
  ],

  // Breaker right jaw -> INTERNET
  breakerDownstream: [
    [1202, 344],
    [1310, 344],
  ],

  // Bottom controlled send_email floor corridor (ToolGate -> Internet, clear of breaker & banner!)
  emailDownstream: [
    [540, 467],
    [1310, 467],
  ],

  // send_email packet full leak path (ToolGate -> Internet floor corridor)
  emailToInternet: [
    [540, 467],
    [1284, 467],
  ],
};

function segmentLengths(pts) {
  const lens = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dy = pts[i + 1][1] - pts[i][1];
    const len = Math.hypot(dx, dy);
    lens.push(len);
    total += len;
  }
  return { lens, total };
}

export function pointsToPath(pts) {
  return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
}

export function slicePolyline(pts, p) {
  const clamped = Math.max(0, Math.min(1, p));
  if (clamped <= 0) return '';
  if (clamped >= 1) return pointsToPath(pts);

  const { lens, total } = segmentLengths(pts);
  let target = clamped * total;
  const out = [pts[0]];

  for (let i = 0; i < lens.length; i += 1) {
    if (target <= lens[i]) {
      const f = lens[i] === 0 ? 0 : target / lens[i];
      out.push([
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f,
      ]);
      break;
    }
    target -= lens[i];
    out.push(pts[i + 1]);
  }
  return pointsToPath(out);
}

export function samplePolyline(pts, p) {
  const clamped = Math.max(0, Math.min(1, p));
  if (clamped <= 0) return { x: pts[0][0], y: pts[0][1] };
  if (clamped >= 1) {
    const last = pts[pts.length - 1];
    return { x: last[0], y: last[1] };
  }

  const { lens, total } = segmentLengths(pts);
  let target = clamped * total;

  for (let i = 0; i < lens.length; i += 1) {
    if (target <= lens[i]) {
      const f = lens[i] === 0 ? 0 : target / lens[i];
      return {
        x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f,
        y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f,
      };
    }
    target -= lens[i];
  }
  const last = pts[pts.length - 1];
  return { x: last[0], y: last[1] };
}
