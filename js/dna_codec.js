// KodonKripto Core Scientific Engine
// Real Homopolymer-Free Rotating Base-3 Codec + GC Balancing + CRC-8 + XOR Fountain Parity
// + Banded Needleman-Wunsch Consensus + Sequencing & Aging Error Channel Simulator

const BASES = ['A', 'C', 'G', 'T'];
const SEED_BASE = 'A';

// Rotating base table: for any prevBase, none of the 3 next choices equal prevBase.
// Mathematically guarantees max homopolymer run length === 1 across the entire oligo!
export const ROTATE_TABLE = {
  A: ['C', 'G', 'T'],
  C: ['G', 'T', 'A'],
  G: ['T', 'A', 'C'],
  T: ['A', 'C', 'G']
};

const REVERSE_ROTATE = {
  A: { C: 0, G: 1, T: 2 },
  C: { G: 0, T: 1, A: 2 },
  G: { T: 0, A: 1, C: 2 },
  T: { A: 0, C: 1, G: 2 }
};

const NAIVE_ENCODE = ['A', 'C', 'G', 'T'];
const NAIVE_DECODE = { A: 0, C: 1, G: 2, T: 3 };

export const OLIGO_LENGTH = 64;
export const PAYLOAD_BYTES_PER_OLIGO = 8; // 8 bytes * 6 trits = 48 nt
export const NAIVE_BYTES_PER_OLIGO = 16;  // 16 bytes * 4 nt = 64 nt
export const MAX_UTF8_BYTES = 1024;

// Deterministic PRNG (Mulberry32)
export function createPRNG(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// CRC-8 (Polynomial 0x07)
export function crc8(bytes) {
  let crc = 0x00;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] & 0xFF;
    for (let b = 0; b < 8; b++) {
      if (crc & 0x80) {
        crc = ((crc << 1) ^ 0x07) & 0xFF;
      } else {
        crc = (crc << 1) & 0xFF;
      }
    }
  }
  return crc;
}

// Deterministic whitening byte for oligo payload (breaks repetitive runs & centers GC)
function whiteningByte(oligoId, maskId, byteIdx) {
  let x = ((oligoId + 1) * 0x9E3779B1) ^ ((maskId + 1) * 0x85EBCA6B) ^ ((byteIdx + 1) * 0xC2B2AE35);
  x = Math.imul(x ^ (x >>> 16), 0x45D9F3B);
  x = Math.imul(x ^ (x >>> 16), 0x45D9F3B);
  return (x ^ (x >>> 16)) & 0xFF;
}

function intToTrits(val, width) {
  const trits = new Array(width);
  let v = val;
  for (let i = width - 1; i >= 0; i--) {
    trits[i] = v % 3;
    v = Math.floor(v / 3);
  }
  return trits;
}

function tritsToInt(trits, start, width) {
  let val = 0;
  for (let i = 0; i < width; i++) {
    val = val * 3 + trits[start + i];
  }
  return val;
}

function encodeTritsRotating(trits, startBase) {
  let prev = startBase;
  let seq = '';
  for (let i = 0; i < trits.length; i++) {
    const next = ROTATE_TABLE[prev][trits[i]];
    seq += next;
    prev = next;
  }
  return { seq, lastBase: prev };
}

// Biochemical Synthesis QC Metrics for a single oligo
export function auditOligo(seq, windowSize = 20) {
  const len = seq.length;
  if (len === 0) {
    return {
      length: 0, gcPercent: 0, minWinGC: 0, maxWinGC: 0,
      maxHomopolymer: 0, synthesisPass: false
    };
  }

  let gcCount = 0;
  let maxRun = 1;
  let curRun = 1;
  for (let i = 0; i < len; i++) {
    const c = seq[i];
    if (c === 'G' || c === 'C') gcCount++;
    if (i > 0) {
      if (c === seq[i - 1]) {
        curRun++;
        if (curRun > maxRun) maxRun = curRun;
      } else {
        curRun = 1;
      }
    }
  }

  const gcPercent = (gcCount / len) * 100;
  const w = Math.min(windowSize, len);
  let winGc = 0;
  for (let i = 0; i < w; i++) {
    if (seq[i] === 'G' || seq[i] === 'C') winGc++;
  }
  let minWin = (winGc / w) * 100;
  let maxWin = minWin;

  for (let i = w; i < len; i++) {
    if (seq[i] === 'G' || seq[i] === 'C') winGc++;
    if (seq[i - w] === 'G' || seq[i - w] === 'C') winGc--;
    const pct = (winGc / w) * 100;
    if (pct < minWin) minWin = pct;
    if (pct > maxWin) maxWin = pct;
  }

  const synthesisPass =
    maxRun <= 3 &&
    gcPercent >= 40 &&
    gcPercent <= 60 &&
    minWin >= 25 &&
    maxWin <= 75;

  return {
    length: len,
    gcPercent,
    minWinGC: minWin,
    maxWinGC: maxWin,
    maxHomopolymer: maxRun,
    synthesisPass
  };
}

// Evaluate GC quality score (lower is better) for selecting maskId & 4-nt GC-Balance Tag
function gcQualityPenalty(seq) {
  const qc = auditOligo(seq, 20);
  const overallDev = Math.abs(qc.gcPercent - 50);
  const winDev = Math.max(0, 40 - qc.minWinGC) + Math.max(0, qc.maxWinGC - 60);
  const extremeWin = Math.max(Math.abs(qc.minWinGC - 50), Math.abs(qc.maxWinGC - 50));
  return overallDev * 3.0 + winDev * 4.0 + extremeWin * 0.5;
}

// Encode a single 8-byte block into a 64-nt KodonKripto oligo:
// [5' Index Barcode 6nt] + [Payload 48nt] + [GC-Balance Tag 4nt] + [CRC-8 Checksum 6nt]
export function encodeKodonKriptoOligo(oligoId, blockBytes, type = 'data', paritySources = null) {
  let bestSeq = null;
  let bestScore = Infinity;
  let bestSegments = null;
  let bestMaskId = 0;
  let bestCrc = 0;

  // Screen 2 deterministic whitening masks x 81 homopolymer-free 4-nt GC tags
  for (let maskId = 0; maskId < 2; maskId++) {
    const idVal = oligoId * 2 + maskId; // Fits cleanly in 6 trits (0..728 -> up to 364 oligos!)
    const indexTrits = intToTrits(idVal, 6);
    const { seq: indexSeq, lastBase: afterIndex } = encodeTritsRotating(indexTrits, SEED_BASE);

    const payloadTrits = new Array(48);
    const crcInput = new Uint8Array(10);
    crcInput[0] = oligoId & 0xFF;
    crcInput[1] = ((oligoId >> 8) << 4) | maskId;

    for (let b = 0; b < PAYLOAD_BYTES_PER_OLIGO; b++) {
      const raw = blockBytes[b] & 0xFF;
      crcInput[2 + b] = raw;
      const whitened = raw ^ whiteningByte(oligoId, maskId, b);
      const bTrits = intToTrits(whitened, 6);
      for (let k = 0; k < 6; k++) {
        payloadTrits[b * 6 + k] = bTrits[k];
      }
    }

    const { seq: payloadSeq, lastBase: afterPayload } = encodeTritsRotating(payloadTrits, afterIndex);
    const checkVal = crc8(crcInput);
    const crcTrits = intToTrits(checkVal, 6);

    for (let tagCode = 0; tagCode < 81; tagCode++) {
      const tagTrits = intToTrits(tagCode, 4);
      const { seq: tagSeq, lastBase: afterTag } = encodeTritsRotating(tagTrits, afterPayload);
      const { seq: crcSeq } = encodeTritsRotating(crcTrits, afterTag);

      const fullSeq = indexSeq + payloadSeq + tagSeq + crcSeq;
      const score = gcQualityPenalty(fullSeq);
      if (score < bestScore) {
        bestScore = score;
        bestSeq = fullSeq;
        bestMaskId = maskId;
        bestCrc = checkVal;
        bestSegments = {
          index: indexSeq,
          payload: payloadSeq,
          gcTag: tagSeq,
          crc: crcSeq
        };
      }
    }
  }

  const qc = auditOligo(bestSeq, 20);
  return {
    oligoId,
    label: type === 'parity' ? `PAR-${String(oligoId + 1).padStart(3, '0')}` : `OLG-${String(oligoId + 1).padStart(3, '0')}`,
    type,
    sequence: bestSeq,
    segments: bestSegments,
    rawBytes: Uint8Array.from(blockBytes),
    maskId: bestMaskId,
    crc8: bestCrc,
    paritySources,
    qc
  };
}

// Decode a single 64-nt KodonKripto oligo sequence strictly (3 layers of integrity checks)
export function decodeKodonKriptoOligoStrict(seq) {
  if (!seq || seq.length !== OLIGO_LENGTH) {
    return { valid: false, reason: 'length' };
  }

  const trits = new Array(OLIGO_LENGTH);
  let prev = SEED_BASE;
  for (let i = 0; i < OLIGO_LENGTH; i++) {
    const ch = seq[i];
    const map = REVERSE_ROTATE[prev];
    if (!map || map[ch] === undefined) {
      return { valid: false, reason: 'homopolymer_violation', pos: i };
    }
    trits[i] = map[ch];
    prev = ch;
  }

  const idVal = tritsToInt(trits, 0, 6);
  const oligoId = Math.floor(idVal / 2);
  const maskId = idVal % 2;

  const bytes = new Uint8Array(PAYLOAD_BYTES_PER_OLIGO);
  const crcInput = new Uint8Array(10);
  crcInput[0] = oligoId & 0xFF;
  crcInput[1] = ((oligoId >> 8) << 4) | maskId;

  for (let b = 0; b < PAYLOAD_BYTES_PER_OLIGO; b++) {
    const wVal = tritsToInt(trits, 6 + b * 6, 6);
    if (wVal > 255) {
      return { valid: false, reason: 'trit_range', byteIdx: b };
    }
    const raw = wVal ^ whiteningByte(oligoId, maskId, b);
    bytes[b] = raw;
    crcInput[2 + b] = raw;
  }

  const crcRead = tritsToInt(trits, 58, 6);
  if (crcRead > 255) {
    return { valid: false, reason: 'crc_range' };
  }
  const crcExpected = crc8(crcInput);
  if (crcRead !== crcExpected) {
    return { valid: false, reason: 'crc_mismatch', oligoId };
  }

  return {
    valid: true,
    oligoId,
    maskId,
    bytes,
    crc8: crcRead
  };
}

// Fallback best-effort decode for a corrupted oligo (used only when CRC & parity both fail)
function decodeKodonKriptoFallback(seq, expectedOligoId) {
  const padded = (seq || '').padEnd(OLIGO_LENGTH, 'A').slice(0, OLIGO_LENGTH);
  const trits = new Array(OLIGO_LENGTH);
  let prev = SEED_BASE;
  for (let i = 0; i < OLIGO_LENGTH; i++) {
    const ch = padded[i];
    const map = REVERSE_ROTATE[prev];
    if (map && map[ch] !== undefined) {
      trits[i] = map[ch];
      prev = ch;
    } else {
      // Break violation deterministically
      trits[i] = 0;
      prev = ROTATE_TABLE[prev][0];
    }
  }

  const idVal = tritsToInt(trits, 0, 6);
  const maskId = idVal % 2;
  const bytes = new Uint8Array(PAYLOAD_BYTES_PER_OLIGO);
  for (let b = 0; b < PAYLOAD_BYTES_PER_OLIGO; b++) {
    const wVal = tritsToInt(trits, 6 + b * 6, 6) & 0xFF;
    bytes[b] = wVal ^ whiteningByte(expectedOligoId, maskId, b);
  }
  return bytes;
}

// Deterministic Fountain-Style Parity Source Graph
// Designed so single dropouts always peel immediately and multi-oligo dropouts cascade cleanly
export function getParitySources(numData, parityIdx) {
  if (numData <= 1) return [0];
  if (parityIdx === 0) {
    // Global XOR parity across all data oligos (guarantees any 1 lost oligo recovers!)
    return Array.from({ length: numData }, (_, i) => i);
  }
  if (parityIdx === 1 && numData >= 2) {
    // Even indices
    return Array.from({ length: numData }, (_, i) => i).filter(i => i % 2 === 0);
  }
  if (parityIdx === 2 && numData >= 2) {
    // Odd indices
    return Array.from({ length: numData }, (_, i) => i).filter(i => i % 2 === 1);
  }

  // Deterministic Luby/Soliton-inspired subset for parityIdx >= 3
  const rng = createPRNG((numData * 7919 + (parityIdx + 1) * 104729) >>> 0);
  const degreeChoices = numData <= 4 ? [1, 2] : [2, 2, 3, Math.min(4, numData), Math.max(2, Math.floor(numData / 2))];
  const deg = Math.min(numData, degreeChoices[parityIdx % degreeChoices.length]);

  const picked = new Set();
  // Ensure uniform coverage across data oligos by anchoring one index via stride
  const anchor = (parityIdx * 3) % numData;
  picked.add(anchor);

  let guard = 0;
  while (picked.size < deg && guard < 100) {
    picked.add(Math.floor(rng() * numData));
    guard++;
  }
  return Array.from(picked).sort((a, b) => a - b);
}

// Full KodonKripto Pool Encoder
export function encodeKodonKriptoPool(text, redundancyPct = 35) {
  const encoder = new TextEncoder();
  let utf8 = encoder.encode(text);
  if (utf8.length > MAX_UTF8_BYTES) {
    utf8 = utf8.slice(0, MAX_UTF8_BYTES);
  }

  // Prepend 2-byte big-endian payload length header
  const framed = new Uint8Array(2 + utf8.length);
  framed[0] = (utf8.length >> 8) & 0xFF;
  framed[1] = utf8.length & 0xFF;
  framed.set(utf8, 2);

  const numData = Math.max(1, Math.ceil(framed.length / PAYLOAD_BYTES_PER_OLIGO));
  const dataBlocks = [];
  const oligos = [];

  for (let i = 0; i < numData; i++) {
    const block = new Uint8Array(PAYLOAD_BYTES_PER_OLIGO);
    const start = i * PAYLOAD_BYTES_PER_OLIGO;
    for (let b = 0; b < PAYLOAD_BYTES_PER_OLIGO; b++) {
      block[b] = start + b < framed.length ? framed[start + b] : 0;
    }
    dataBlocks.push(block);
    oligos.push(encodeKodonKriptoOligo(i, block, 'data', null));
  }

  const clampedRed = Math.max(0, Math.min(100, redundancyPct));
  const numParity = clampedRed === 0 ? 0 : Math.max(1, Math.round((numData * clampedRed) / 100));

  for (let p = 0; p < numParity; p++) {
    const sources = getParitySources(numData, p);
    const xorBlock = new Uint8Array(PAYLOAD_BYTES_PER_OLIGO);
    for (const sIdx of sources) {
      for (let b = 0; b < PAYLOAD_BYTES_PER_OLIGO; b++) {
        xorBlock[b] ^= dataBlocks[sIdx][b];
      }
    }
    const oligo = encodeKodonKriptoOligo(numData + p, xorBlock, 'parity', sources);
    oligo.label = `PAR-${String(p + 1).padStart(3, '0')}`;
    oligos.push(oligo);
  }

  return buildPoolSummary('kodonkripto', text, utf8, oligos, numData, numParity);
}

// Naive 2-Bit Baseline Encoder (Unconstrained: 00=A, 01=C, 10=G, 11=T, no GC tag, no CRC, no parity)
export function encodeNaive2BitPool(text) {
  const encoder = new TextEncoder();
  let utf8 = encoder.encode(text);
  if (utf8.length > MAX_UTF8_BYTES) {
    utf8 = utf8.slice(0, MAX_UTF8_BYTES);
  }

  const numOligos = Math.max(1, Math.ceil(utf8.length / NAIVE_BYTES_PER_OLIGO));
  const oligos = [];

  for (let i = 0; i < numOligos; i++) {
    const start = i * NAIVE_BYTES_PER_OLIGO;
    const block = new Uint8Array(NAIVE_BYTES_PER_OLIGO);
    let seq = '';
    for (let b = 0; b < NAIVE_BYTES_PER_OLIGO; b++) {
      const val = start + b < utf8.length ? utf8[start + b] : 0;
      block[b] = val;
      seq += NAIVE_ENCODE[(val >> 6) & 3];
      seq += NAIVE_ENCODE[(val >> 4) & 3];
      seq += NAIVE_ENCODE[(val >> 2) & 3];
      seq += NAIVE_ENCODE[val & 3];
    }
    const qc = auditOligo(seq, 20);
    oligos.push({
      oligoId: i,
      label: `N2B-${String(i + 1).padStart(3, '0')}`,
      type: 'naive',
      sequence: seq,
      segments: { index: '', payload: seq, gcTag: '', crc: '' },
      rawBytes: block,
      maskId: 0,
      crc8: null,
      paritySources: null,
      qc
    });
  }

  return buildPoolSummary('naive2bit', text, utf8, oligos, numOligos, 0);
}

function decodeNaive2BitOligo(seq) {
  const padded = (seq || '').padEnd(OLIGO_LENGTH, 'A').slice(0, OLIGO_LENGTH);
  const bytes = new Uint8Array(NAIVE_BYTES_PER_OLIGO);
  for (let b = 0; b < NAIVE_BYTES_PER_OLIGO; b++) {
    const b0 = NAIVE_DECODE[padded[b * 4]] ?? 0;
    const b1 = NAIVE_DECODE[padded[b * 4 + 1]] ?? 0;
    const b2 = NAIVE_DECODE[padded[b * 4 + 2]] ?? 0;
    const b3 = NAIVE_DECODE[padded[b * 4 + 3]] ?? 0;
    bytes[b] = (b0 << 6) | (b1 << 4) | (b2 << 2) | b3;
  }
  return bytes;
}

function buildPoolSummary(mode, originalText, utf8Bytes, oligos, numData, numParity) {
  const totalOligos = oligos.length;
  const totalBases = oligos.reduce((s, o) => s + o.sequence.length, 0);
  const maxHomopolymer = oligos.reduce((m, o) => Math.max(m, o.qc.maxHomopolymer), 0);
  const meanGC = oligos.reduce((s, o) => s + o.qc.gcPercent, 0) / Math.max(1, totalOligos);
  const passCount = oligos.filter(o => o.qc.synthesisPass).length;
  const passRate = (passCount / Math.max(1, totalOligos)) * 100;
  const infoDensity = totalBases > 0 ? (utf8Bytes.length * 8) / totalBases : 0;

  // High-throughput array oligo pool synthesis estimate (~$0.0012/nt benchmark + $12 base prep)
  const estSynthCostUsd = +(12 + totalBases * 0.0012).toFixed(2);

  return {
    mode,
    originalText: new TextDecoder('utf-8', { fatal: false }).decode(utf8Bytes),
    utf8Bytes,
    totalBytes: utf8Bytes.length,
    oligos,
    numData,
    numParity,
    totalOligos,
    totalBases,
    maxHomopolymer,
    meanGC,
    passCount,
    passRate,
    infoDensity,
    estSynthCostUsd
  };
}

// Mutate a single DNA oligo read under substitution & indel noise (with biophysical homopolymer slippage!)
function simulateSingleRead(seq, subProb, indelProb, rng) {
  let out = '';
  let subHits = 0;
  let indelHits = 0;
  const errorPositions = [];

  let curRun = 1;
  for (let i = 0; i < seq.length; i++) {
    const base = seq[i];
    if (i > 0 && base === seq[i - 1]) curRun++;
    else curRun = 1;

    // Real biophysical slippage penalty: homopolymers > 3 nt elevate indel error rate in Nanopore/Illumina
    const slippageFactor = curRun > 3 ? Math.min(4.0, 1 + (curRun - 3) * 0.45) : 1.0;
    const localIndel = Math.min(0.45, indelProb * slippageFactor);

    const r = rng();
    if (r < localIndel * 0.52) {
      // Deletion
      indelHits++;
      errorPositions.push(i);
      continue;
    } else if (r < localIndel) {
      // Insertion before/after base
      const insBase = curRun > 3 ? base : BASES[Math.floor(rng() * 4)];
      out += insBase;
      indelHits++;
      errorPositions.push(i);
    }

    if (rng() < subProb) {
      const alts = ROTATE_TABLE[base];
      out += alts[Math.floor(rng() * 3)];
      subHits++;
      errorPositions.push(i);
    } else {
      out += base;
    }
  }

  return { seq: out, subHits, indelHits, errorPositions };
}

// Fast Banded Needleman-Wunsch alignment of a read against a 64-nt template
// Used to align indel-bearing Nanopore reads into a crisp 64-nt column consensus
function alignReadToTemplate(read, template, band = 5) {
  const n = template.length;
  const m = read.length;
  const NEG_INF = -1e9;

  // DP rows indexed by i (0..n), j restricted to [i - band, i + band]
  const width = 2 * band + 1;
  const dp = new Int32Array((n + 1) * width).fill(NEG_INF);
  const bt = new Uint8Array((n + 1) * width); // 1=diag, 2=up(del in read), 3=left(ins in read)

  const idx = (i, j) => i * width + (j - i + band);

  for (let j = 0; j <= Math.min(m, band); j++) {
    dp[idx(0, j)] = -2 * j;
    bt[idx(0, j)] = 3;
  }
  for (let i = 0; i <= Math.min(n, band); i++) {
    dp[idx(i, 0)] = -2 * i;
    bt[idx(i, 0)] = 2;
  }
  dp[idx(0, 0)] = 0;
  bt[idx(0, 0)] = 0;

  for (let i = 1; i <= n; i++) {
    const jMin = Math.max(1, i - band);
    const jMax = Math.min(m, i + band);
    for (let j = jMin; j <= jMax; j++) {
      const match = template[i - 1] === read[j - 1] ? 2 : -1;
      let best = dp[idx(i - 1, j - 1)] + match;
      let dir = 1;

      if (j - (i - 1) <= band) {
        const up = dp[idx(i - 1, j)] - 2;
        if (up > best) {
          best = up;
          dir = 2;
        }
      }
      if ((j - 1) - i >= -band) {
        const left = dp[idx(i, j - 1)] - 2;
        if (left > best) {
          best = left;
          dir = 3;
        }
      }

      dp[idx(i, j)] = best;
      bt[idx(i, j)] = dir;
    }
  }

  // Traceback from (n, closest valid j to m)
  let i = n;
  let j = Math.max(n - band, Math.min(m, n + band));
  const alignedCols = new Array(n).fill(null);

  while (i > 0) {
    if (j < 0 || j - i < -band || j - i > band) break;
    const dir = bt[idx(i, j)];
    if (dir === 1 && j > 0) {
      alignedCols[i - 1] = read[j - 1];
      i--;
      j--;
    } else if (dir === 2) {
      alignedCols[i - 1] = '-';
      i--;
    } else if (dir === 3 && j > 0) {
      j--;
    } else {
      i--;
    }
  }

  return alignedCols;
}

// Build consensus sequence of length 64 from a cluster of reads
function buildConsensus(reads, isKodonKripto) {
  if (!reads || reads.length === 0) return { seq: null, verifiedDirect: false };

  // Layer 1 (KodonKripto only): Check if any reads pass exact CRC-8 + rotating checks
  if (isKodonKripto) {
    const validCounts = new Map();
    for (const r of reads) {
      if (r.seq.length === OLIGO_LENGTH) {
        const dec = decodeKodonKriptoOligoStrict(r.seq);
        if (dec.valid) {
          validCounts.set(r.seq, (validCounts.get(r.seq) || 0) + 1);
        }
      }
    }
    if (validCounts.size > 0) {
      let bestSeq = null;
      let bestC = -1;
      for (const [s, c] of validCounts.entries()) {
        if (c > bestC) {
          bestC = c;
          bestSeq = s;
        }
      }
      return { seq: bestSeq, verifiedDirect: true };
    }
  }

  // Layer 2: Pick an initial template of length 64 (prefer exact-length reads)
  const exactReads = reads.filter(r => r.seq.length === OLIGO_LENGTH);
  let template = '';
  if (exactReads.length > 0) {
    for (let p = 0; p < OLIGO_LENGTH; p++) {
      const counts = { A: 0, C: 0, G: 0, T: 0 };
      for (const r of exactReads) counts[r.seq[p]]++;
      template += pickTopBase(counts);
    }
  } else {
    // Pick read closest to length 64 and pad/trim
    let closest = reads[0].seq;
    let bestDist = Math.abs(closest.length - OLIGO_LENGTH);
    for (const r of reads) {
      const d = Math.abs(r.seq.length - OLIGO_LENGTH);
      if (d < bestDist) {
        bestDist = d;
        closest = r.seq;
      }
    }
    template = closest.padEnd(OLIGO_LENGTH, 'A').slice(0, OLIGO_LENGTH);
  }

  if (reads.length === 1) {
    return { seq: template, verifiedDirect: false };
  }

  // Layer 3: Banded Needleman-Wunsch realignment of all reads onto the 64-nt template (2 passes)
  let consensus = template;
  const colVotes = Array.from({ length: OLIGO_LENGTH }, () => ({ A: 0, C: 0, G: 0, T: 0 }));

  for (let pass = 0; pass < 2; pass++) {
    for (let p = 0; p < OLIGO_LENGTH; p++) {
      colVotes[p].A = 0; colVotes[p].C = 0; colVotes[p].G = 0; colVotes[p].T = 0;
    }

    for (const r of reads) {
      if (r.seq.length === OLIGO_LENGTH && pass === 0 && exactReads.length >= 2) {
        for (let p = 0; p < OLIGO_LENGTH; p++) {
          const ch = r.seq[p];
          if (colVotes[p][ch] !== undefined) colVotes[p][ch]++;
        }
      } else {
        const aligned = alignReadToTemplate(r.seq, consensus, 5);
        for (let p = 0; p < OLIGO_LENGTH; p++) {
          const ch = aligned[p];
          if (ch && colVotes[p][ch] !== undefined) {
            colVotes[p][ch]++;
          }
        }
      }
    }

    let nextCons = '';
    for (let p = 0; p < OLIGO_LENGTH; p++) {
      nextCons += pickTopBase(colVotes[p], consensus[p]);
    }
    if (nextCons === consensus) break;
    consensus = nextCons;
  }

  // Layer 4 (KodonKripto): Single-base homopolymer violation & 2nd-vote CRC-8 repair!
  if (isKodonKripto) {
    const strict = decodeKodonKriptoOligoStrict(consensus);
    if (strict.valid) {
      return { seq: consensus, verifiedDirect: false };
    }

    // Try repairing a single ambiguous position (lowest vote margin or homopolymer violation)
    const candidates = [];
    for (let p = 0; p < OLIGO_LENGTH; p++) {
      const v = colVotes[p];
      const sorted = BASES.slice().sort((a, b) => v[b] - v[a]);
      const margin = v[sorted[0]] - v[sorted[1]];
      const isHomop = (p > 0 && consensus[p] === consensus[p - 1]) || (p === 0 && consensus[0] === SEED_BASE);
      if (isHomop || margin <= 1) {
        candidates.push({ p, alt1: sorted[1], alt2: sorted[2], priority: isHomop ? -10 : margin });
      }
    }
    candidates.sort((a, b) => a.priority - b.priority);

    const maxTry = Math.min(candidates.length, 10);
    for (let k = 0; k < maxTry; k++) {
      const { p, alt1, alt2 } = candidates[k];
      for (const alt of [alt1, alt2]) {
        const trial = consensus.slice(0, p) + alt + consensus.slice(p + 1);
        if (decodeKodonKriptoOligoStrict(trial).valid) {
          return { seq: trial, verifiedDirect: false };
        }
      }
    }
  }

  return { seq: consensus, verifiedDirect: false };
}

function pickTopBase(counts, fallback = 'A') {
  let best = fallback;
  let bestVal = -1;
  for (let i = 0; i < 4; i++) {
    const b = BASES[i];
    if (counts[b] > bestVal) {
      bestVal = counts[b];
      best = b;
    }
  }
  return best;
}

// Full Channel Simulation + Consensus + Peeling XOR Parity Recovery
export function simulateChannel(pool, channelOpts, manualDropouts = new Set()) {
  const {
    subRate = 0.3,
    indelRate = 0.05,
    dropoutRate = 2.0,
    coverage = 6,
    seed = 42
  } = channelOpts;

  const rng = createPRNG(seed);
  const subProb = Math.max(0, subRate) / 100;
  const indelProb = Math.max(0, indelRate) / 100;
  const dropProb = Math.max(0, dropoutRate) / 100;
  const isKodon = pool.mode === 'kodonkripto';

  const oligoResults = pool.oligos.map((oligo, idx) => {
    const isManualDrop = manualDropouts.has(idx);
    const dropped = isManualDrop || rng() < dropProb;

    if (dropped) {
      return {
        oligoId: oligo.oligoId,
        index: idx,
        label: oligo.label,
        type: oligo.type,
        dropped: true,
        manualDrop: isManualDrop,
        readCount: 0,
        totalSubHits: 0,
        totalIndelHits: 0,
        errorPositions: [],
        consensusSeq: null,
        decodedBytes: null,
        valid: false,
        status: isManualDrop ? 'manual_lost' : 'lost'
      };
    }

    // Poisson-like read count around target coverage (minimum 1 if not dropped)
    const jitter = Math.round((rng() + rng() - 1) * Math.max(1, coverage * 0.35));
    const readCount = Math.max(1, coverage + jitter);

    const reads = [];
    let totalSubHits = 0;
    let totalIndelHits = 0;
    const errorPosSet = new Set();

    for (let r = 0; r < readCount; r++) {
      const sim = simulateSingleRead(oligo.sequence, subProb, indelProb, rng);
      reads.push(sim);
      totalSubHits += sim.subHits;
      totalIndelHits += sim.indelHits;
      for (const pos of sim.errorPositions) errorPosSet.add(pos);
    }

    const { seq: consensusSeq } = buildConsensus(reads, isKodon);
    let valid = false;
    let decodedBytes = null;
    let status = 'corrupted';

    if (isKodon) {
      const strict = decodeKodonKriptoOligoStrict(consensusSeq);
      if (strict.valid && strict.oligoId === oligo.oligoId) {
        valid = true;
        decodedBytes = strict.bytes;
        status = (totalSubHits + totalIndelHits === 0) ? 'intact' : 'consensus';
      } else {
        decodedBytes = decodeKodonKriptoFallback(consensusSeq, oligo.oligoId);
        status = 'corrupted';
      }
    } else {
      decodedBytes = decodeNaive2BitOligo(consensusSeq);
      // Compare exact match against original bytes for display status
      let exact = true;
      for (let b = 0; b < oligo.rawBytes.length; b++) {
        if (decodedBytes[b] !== oligo.rawBytes[b]) {
          exact = false;
          break;
        }
      }
      valid = exact;
      status = exact ? ((totalSubHits + totalIndelHits === 0) ? 'intact' : 'consensus') : 'corrupted';
    }

    return {
      oligoId: oligo.oligoId,
      index: idx,
      label: oligo.label,
      type: oligo.type,
      dropped: false,
      manualDrop: false,
      readCount,
      totalSubHits,
      totalIndelHits,
      errorPositions: Array.from(errorPosSet),
      consensusSeq,
      decodedBytes,
      valid,
      status
    };
  });

  // Iterative Peeling XOR Parity Recovery (KodonKripto mode only)
  let parityRecoveredCount = 0;
  if (isKodon && pool.numParity > 0) {
    const knownData = new Map();
    for (let i = 0; i < pool.numData; i++) {
      if (oligoResults[i].valid) {
        knownData.set(i, oligoResults[i].decodedBytes);
      }
    }

    const validParities = [];
    for (let p = 0; p < pool.numParity; p++) {
      const res = oligoResults[pool.numData + p];
      if (res.valid) {
        validParities.push({
          result: res,
          sources: pool.oligos[pool.numData + p].paritySources,
          bytes: res.decodedBytes
        });
      }
    }

    let progress = true;
    while (progress) {
      progress = false;
      for (const par of validParities) {
        const missing = par.sources.filter(id => !knownData.has(id));
        if (missing.length === 1) {
          const targetId = missing[0];
          const recovered = new Uint8Array(PAYLOAD_BYTES_PER_OLIGO);
          recovered.set(par.bytes);
          for (const sId of par.sources) {
            if (sId !== targetId) {
              const known = knownData.get(sId);
              for (let b = 0; b < PAYLOAD_BYTES_PER_OLIGO; b++) {
                recovered[b] ^= known[b];
              }
            }
          }
          knownData.set(targetId, recovered);
          oligoResults[targetId].decodedBytes = recovered;
          oligoResults[targetId].valid = true;
          oligoResults[targetId].status = 'parity_recovered';
          parityRecoveredCount++;
          progress = true;
        }
      }
    }
  }

  // Reassemble recovered UTF-8 byte stream
  const expectedLen = pool.totalBytes;
  const recoveredUtf8 = new Uint8Array(expectedLen);
  const byteStatus = new Uint8Array(expectedLen); // 0=lost, 1=match, 2=corrupted

  if (isKodon) {
    // Reassemble framed stream (2-byte header + payload)
    const framedLen = 2 + expectedLen;
    const framedRec = new Uint8Array(framedLen);
    const framedValid = new Uint8Array(framedLen);

    for (let i = 0; i < pool.numData; i++) {
      const res = oligoResults[i];
      const start = i * PAYLOAD_BYTES_PER_OLIGO;
      for (let b = 0; b < PAYLOAD_BYTES_PER_OLIGO; b++) {
        const pos = start + b;
        if (pos >= framedLen) break;
        if (res.decodedBytes) {
          framedRec[pos] = res.decodedBytes[b];
          framedValid[pos] = res.valid ? 1 : 2;
        } else {
          framedRec[pos] = 0x3F; // '?' placeholder for completely lost block
          framedValid[pos] = 0;
        }
      }
    }

    for (let i = 0; i < expectedLen; i++) {
      recoveredUtf8[i] = framedRec[2 + i];
      if (framedValid[2 + i] === 0) {
        byteStatus[i] = 0; // lost
      } else {
        byteStatus[i] = recoveredUtf8[i] === pool.utf8Bytes[i] ? 1 : 2;
      }
    }
  } else {
    for (let i = 0; i < pool.numData; i++) {
      const res = oligoResults[i];
      const start = i * NAIVE_BYTES_PER_OLIGO;
      for (let b = 0; b < NAIVE_BYTES_PER_OLIGO; b++) {
        const pos = start + b;
        if (pos >= expectedLen) break;
        if (res.decodedBytes) {
          recoveredUtf8[pos] = res.decodedBytes[b];
          byteStatus[pos] = recoveredUtf8[pos] === pool.utf8Bytes[pos] ? 1 : 2;
        } else {
          recoveredUtf8[pos] = 0x3F;
          byteStatus[pos] = 0;
        }
      }
    }
  }

  // Count exact byte recovery & bit error rate (BER)
  let bitErrors = 0;
  let matchedBytes = 0;
  for (let i = 0; i < expectedLen; i++) {
    if (byteStatus[i] === 0) {
      // Lost byte counts as worst-case 4 expected bit errors (or XOR against 0)
      bitErrors += 4;
    } else if (recoveredUtf8[i] === pool.utf8Bytes[i]) {
      matchedBytes++;
    } else {
      let x = recoveredUtf8[i] ^ pool.utf8Bytes[i];
      while (x) {
        bitErrors += x & 1;
        x >>>= 1;
      }
    }
  }

  const totalBits = Math.max(1, expectedLen * 8);
  const byteRecoveryPct = expectedLen > 0 ? (matchedBytes / expectedLen) * 100 : 100;
  const ber = bitErrors / totalBits;
  const lostDataOligos = oligoResults
    .slice(0, pool.numData)
    .filter(r => !r.valid).length;

  // Decode recovered UTF-8 text gracefully
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const recoveredText = decoder.decode(recoveredUtf8);

  // Build character-level visual diff tokens against originalText
  const charDiff = buildCharDiff(pool.originalText, recoveredUtf8, byteStatus);

  return {
    oligoResults,
    recoveredUtf8,
    recoveredText,
    byteStatus,
    charDiff,
    matchedBytes,
    totalBytes: expectedLen,
    byteRecoveryPct,
    bitErrors,
    totalBits,
    ber,
    parityRecoveredCount,
    lostDataOligos,
    seed
  };
}

// Map recovered characters to exact match / error / lost states for UI diff highlight
function buildCharDiff(origText, recoveredUtf8, byteStatus) {
  const enc = new TextEncoder();
  const dec = new TextDecoder('utf-8', { fatal: false });
  const origChars = Array.from(origText);
  const tokens = [];

  let byteCursor = 0;
  for (let i = 0; i < origChars.length; i++) {
    const ch = origChars[i];
    const chBytes = enc.encode(ch).length;

    let anyLost = false;
    let anyErr = false;
    for (let k = 0; k < chBytes; k++) {
      const st = byteStatus[byteCursor + k];
      if (st === 0) anyLost = true;
      else if (st === 2) anyErr = true;
    }

    if (!anyLost && !anyErr) {
      tokens.push({ char: ch, state: 'match' });
    } else if (anyLost) {
      tokens.push({ char: '░', state: 'lost', expected: ch });
    } else {
      const slice = recoveredUtf8.slice(byteCursor, byteCursor + chBytes);
      let shown = dec.decode(slice);
      // Replace non-printable ASCII control chars so UI stays crisp
      shown = shown.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '□');
      tokens.push({ char: shown || '', state: 'error', expected: ch });
    }
    byteCursor += chBytes;
  }
  return tokens;
}

// Compute Real Error Tolerance Recovery Curve across coverage depths 1x..12x
// Compares KodonKripto (current parity) vs Naive 2-Bit under current channel noise
export function computeRecoveryCurve(kodonPool, naivePool, channelOpts) {
  const depths = [1, 2, 3, 4, 5, 6, 8, 10, 12];
  // Scale trials slightly if pool is very large so interactive sliders stay silky smooth
  const trials = kodonPool.totalOligos > 60 ? 3 : 5;

  const kodonPoints = [];
  const naivePoints = [];

  for (let dIdx = 0; dIdx < depths.length; dIdx++) {
    const cov = depths[dIdx];
    let kSum = 0;
    let nSum = 0;

    for (let tr = 0; tr < trials; tr++) {
      const trialSeed = ((channelOpts.seed || 42) + dIdx * 997 + tr * 7919) >>> 0;
      const opts = {
        subRate: channelOpts.subRate,
        indelRate: channelOpts.indelRate,
        dropoutRate: channelOpts.dropoutRate,
        coverage: cov,
        seed: trialSeed
      };
      kSum += simulateChannel(kodonPool, opts).byteRecoveryPct;
      nSum += simulateChannel(naivePool, opts).byteRecoveryPct;
    }

    kodonPoints.push({ coverage: cov, recovery: kSum / trials });
    naivePoints.push({ coverage: cov, recovery: nSum / trials });
  }

  return { depths, kodonPoints, naivePoints };
}
