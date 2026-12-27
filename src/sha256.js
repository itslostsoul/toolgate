export async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function eventPayload(ev, prev) {
  return `${ev.seq}|${ev.timestamp}|${ev.stageTime}|${ev.tool}|${ev.target}|${ev.verdict}|${prev}`;
}

export async function buildSealedChain(events) {
  let prev = '0'.repeat(64);
  const out = [];
  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i];
    const hash = await sha256Hex(eventPayload(ev, prev));
    out.push({
      ...ev,
      prev,
      sealedHash: hash,
      computedHash: hash,
      linkValid: true,
      contentTampered: false,
      broken: false,
    });
    prev = hash;
  }
  return out;
}

/**
 * Re-verifies a chain after any entry is edited.
 * Each row's sealedHash stays frozen at the original recorded hash so tampering
 * visibly causes a mismatch at the edited row AND breaks every downstream row.
 */
export async function verifyTamperedChain(rows, editsById) {
  let prev = '0'.repeat(64);
  let downstreamBroken = false;
  const result = [];

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const edit = editsById[row.id];
    const effective = edit
      ? { ...row, target: edit.target, verdict: edit.verdict }
      : row;

    const recomputed = await sha256Hex(eventPayload(effective, prev));
    const hashMatchesSealed = recomputed === row.sealedHash;
    const isContentTampered = Boolean(
      edit && (edit.target !== row.target || edit.verdict !== row.verdict)
    );
    const broken = downstreamBroken || !hashMatchesSealed;
    if (broken) {
      downstreamBroken = true;
    }

    result.push({
      ...row,
      displayTarget: effective.target,
      displayVerdict: effective.verdict,
      prevUsed: prev,
      computedHash: recomputed,
      contentTampered: isContentTampered,
      broken,
      cascadeBroken: !isContentTampered && broken,
    });

    // Advance with the recomputed hash so every downstream link visibly mismatches its sealed record
    prev = recomputed;
  }

  return result;
}
