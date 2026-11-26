// KodonKripto Main Application Controller

import { DICTIONARY, currentLang, setLang, t } from './i18n.js';
import { ARCHIVAL_PRESETS, CHANNEL_PRESETS } from './presets.js';
import {
  MAX_UTF8_BYTES,
  encodeKodonKriptoPool,
  encodeNaive2BitPool,
  simulateChannel,
  computeRecoveryCurve
} from './dna_codec.js';
import { FlowCellCanvas } from './canvas_flowcell.js';
import { QCAnalyticsCanvas } from './canvas_qc.js';

const state = {
  presetId: ARCHIVAL_PRESETS[0].id,
  inputText: ARCHIVAL_PRESETS[0].text,
  mode: 'kodonkripto', // 'kodonkripto' | 'naive2bit'
  redundancyPct: 35,
  channelPreset: 'illumina',
  channel: {
    subRate: CHANNEL_PRESETS.illumina.subRate,
    indelRate: CHANNEL_PRESETS.illumina.indelRate,
    dropoutRate: CHANNEL_PRESETS.illumina.dropoutRate,
    coverage: CHANNEL_PRESETS.illumina.coverage,
    seed: 42
  },
  manualDropouts: new Set(),

  kodonPool: null,
  naivePool: null,
  activePool: null,
  simResult: null,
  curveData: null
};

// DOM References
const dom = {};
let flowcellView = null;
let qcView = null;
let toastTimer = null;
let liveInputTimer = null;
let curveTimer = null;

function cacheDom() {
  const ids = [
    'presetSelect', 'presetDescription', 'btnCustomInput', 'btnExportMenu',
    'exportDropdown', 'btnExportFasta', 'btnExportCsv', 'btnExportJson',
    'btnLangToggle', 'btnModeKodon', 'btnModeNaive', 'redundancyWrap',
    'sliderRedundancy', 'valRedundancy', 'redundancyHint',
    'pillOligos', 'pillBases', 'pillParity', 'pillCost',
    'kpiHomopolymerVal', 'badgeHomopolymer',
    'kpiGcVal', 'badgeGc',
    'kpiDensityVal', 'badgeDensity', 'densityBarFill',
    'kpiRecoveryVal', 'badgeRecovery', 'kpiRecoverySub',
    'flowcellCanvas', 'flowcellTooltip', 'btnToggleLaser', 'btnClearManual',
    'sliderSub', 'valSub', 'sliderIndel', 'valIndel',
    'sliderDropout', 'valDropout', 'sliderCoverage', 'valCoverage',
    'btnRunSim', 'valSeed',
    'liveInputText', 'byteCounter', 'decodedDiffOutput',
    'recMatchedBytes', 'recBitErrors', 'recParityRescued', 'recLostOligos',
    'qcCanvas', 'qcTooltip',
    'oligoTableBody', 'methodGrid',
    'customModal', 'btnModalClose', 'btnModalCancel', 'btnModalApply',
    'modalTextarea', 'modalFileInput', 'modalByteCount', 'modalError',
    'toast'
  ];
  for (const id of ids) {
    dom[id] = document.getElementById(id);
  }
}

function populatePresets() {
  const prev = state.presetId;
  dom.presetSelect.innerHTML = '';
  for (const p of ARCHIVAL_PRESETS) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.title[currentLang];
    dom.presetSelect.appendChild(opt);
  }
  if (ARCHIVAL_PRESETS.some(p => p.id === prev)) {
    dom.presetSelect.value = prev;
  }
  updatePresetDescription();
}

function updatePresetDescription() {
  const preset = ARCHIVAL_PRESETS.find(p => p.id === state.presetId);
  if (preset && state.inputText === preset.text) {
    dom.presetDescription.textContent = preset.description[currentLang];
    dom.presetDescription.classList.remove('hidden');
  } else {
    dom.presetDescription.classList.add('hidden');
  }
}

function applyI18n() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });

  dom.btnLangToggle.textContent = t('langToggle');
  dom.btnLangToggle.title = t('langToggleTitle');
  dom.liveInputText.placeholder = t('editorPlaceholder');

  if (flowcellView) {
    dom.btnToggleLaser.textContent = flowcellView.isRunning ? t('btnPauseScan') : t('btnResumeScan');
  }

  // Render methodology cards
  const cards = DICTIONARY[currentLang].methodCards;
  dom.methodGrid.innerHTML = cards.map(c => `
    <div class="method-item">
      <h3>${escapeHtml(c.title)}</h3>
      <p>${escapeHtml(c.body)}</p>
    </div>
  `).join('');

  populatePresets();
  updateRedundancyUi();
  if (state.activePool && state.simResult) {
    renderMetricsAndOutput();
    renderOligoTable();
    if (qcView) qcView.draw();
  }
}

function updateRedundancyUi() {
  const isNaive = state.mode === 'naive2bit';
  dom.sliderRedundancy.disabled = isNaive;
  dom.redundancyWrap.classList.toggle('disabled', isNaive);
  dom.valRedundancy.textContent = `${state.redundancyPct}%`;
  dom.redundancyHint.textContent = isNaive ? t('redundancyDisabledHint') : '';
}

function syncChannelInputs() {
  dom.sliderSub.value = state.channel.subRate;
  dom.valSub.textContent = `${state.channel.subRate.toFixed(2)}%`;

  dom.sliderIndel.value = state.channel.indelRate;
  dom.valIndel.textContent = `${state.channel.indelRate.toFixed(2)}%`;

  dom.sliderDropout.value = state.channel.dropoutRate;
  dom.valDropout.textContent = `${state.channel.dropoutRate.toFixed(1)}%`;

  dom.sliderCoverage.value = state.channel.coverage;
  dom.valCoverage.textContent = `${state.channel.coverage}×`;

  dom.valSeed.textContent = `#${String(state.channel.seed).padStart(4, '0')}`;

  document.querySelectorAll('.chip-btn[data-channel]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.channel === state.channelPreset);
  });
}

function recomputePoolsAndSimulate({ recomputeCurve = true, flashLaser = false } = {}) {
  const text = state.inputText.length > 0 ? state.inputText : ' ';

  // Encode both architectures so QC comparison chart stays 100% live and authentic
  state.kodonPool = encodeKodonKriptoPool(text, state.redundancyPct);
  state.naivePool = encodeNaive2BitPool(text);
  state.activePool = state.mode === 'kodonkripto' ? state.kodonPool : state.naivePool;

  // Prune any out-of-range manual dropouts if pool shrank
  for (const idx of Array.from(state.manualDropouts)) {
    if (idx >= state.activePool.totalOligos) {
      state.manualDropouts.delete(idx);
    }
  }

  runChannelSimulation({ recomputeCurve, flashLaser });
}

function runChannelSimulation({ recomputeCurve = false, flashLaser = false } = {}) {
  state.simResult = simulateChannel(state.activePool, state.channel, state.manualDropouts);

  renderMetricsAndOutput();
  renderOligoTable();
  if (flowcellView) {
    flowcellView.setData(state.activePool, state.simResult, flashLaser);
  }

  dom.btnClearManual.classList.toggle('hidden', state.manualDropouts.size === 0);

  if (recomputeCurve || !state.curveData) {
    clearTimeout(curveTimer);
    curveTimer = setTimeout(() => {
      state.curveData = computeRecoveryCurve(state.kodonPool, state.naivePool, state.channel);
      if (qcView) {
        qcView.setData(state.kodonPool, state.naivePool, state.curveData, state.channel.coverage, state.mode);
      }
    }, 10);
  } else if (qcView) {
    qcView.setData(state.kodonPool, state.naivePool, state.curveData, state.channel.coverage, state.mode);
  }
}

function renderMetricsAndOutput() {
  const pool = state.activePool;
  const sim = state.simResult;

  // Byte counter
  const rawBytes = new TextEncoder().encode(state.inputText).length;
  dom.byteCounter.textContent = `${rawBytes} / ${MAX_UTF8_BYTES} ${t('editorByteCounter')}`;
  dom.byteCounter.style.color = rawBytes > MAX_UTF8_BYTES ? 'var(--crimson)' : '';

  // Pool Pills
  dom.pillOligos.textContent = `${pool.totalOligos}`;
  dom.pillBases.textContent = `${pool.totalBases.toLocaleString()} nt`;
  dom.pillParity.textContent = `${pool.numParity}`;
  dom.pillCost.textContent = `$${pool.estSynthCostUsd.toFixed(2)}`;

  // KPI 1: Max Homopolymer Run
  dom.kpiHomopolymerVal.textContent = `${pool.maxHomopolymer} nt`;
  if (pool.maxHomopolymer <= 1) {
    setBadge(dom.badgeHomopolymer, t('badgeIdeal'), 'badge-teal');
  } else if (pool.maxHomopolymer <= 3) {
    setBadge(dom.badgeHomopolymer, t('badgeAcceptable'), 'badge-amber');
  } else {
    setBadge(dom.badgeHomopolymer, t('badgeDanger'), 'badge-crimson');
  }

  // KPI 2: Pool Mean GC% & Synthesis QC Pass Rate
  dom.kpiGcVal.textContent = `${pool.meanGC.toFixed(1)}% · ${pool.passRate.toFixed(0)}%`;
  if (pool.passRate === 100) {
    setBadge(dom.badgeGc, t('badgePassAll'), 'badge-teal');
  } else if (pool.passRate >= 70) {
    setBadge(dom.badgeGc, t('badgePartialQc'), 'badge-amber');
  } else {
    setBadge(dom.badgeGc, t('badgeFailQc'), 'badge-crimson');
  }

  // KPI 3: Information Density (bits/nt)
  dom.kpiDensityVal.textContent = `${pool.infoDensity.toFixed(2)} bit/nt`;
  const densityPct = Math.min(100, (pool.infoDensity / 2.0) * 100);
  dom.densityBarFill.style.width = `${densityPct.toFixed(1)}%`;
  if (pool.infoDensity >= 1.5) {
    setBadge(dom.badgeDensity, t('badgeDensityHigh'), 'badge-cobalt');
  } else if (pool.infoDensity >= 0.75) {
    setBadge(dom.badgeDensity, t('badgeDensityBalanced'), 'badge-teal');
  } else {
    setBadge(dom.badgeDensity, t('badgeDensityOverhead'), 'badge-amber');
  }

  // KPI 4: Channel Data Recovery
  dom.kpiRecoveryVal.textContent = `${sim.byteRecoveryPct.toFixed(1)}%`;
  const berText = sim.ber === 0 ? '0.00e+0' : sim.ber.toExponential(2);
  dom.kpiRecoverySub.textContent = `${t('kpiRecoverySubPrefix')}: ${berText} · ${t('statParityRescued')}: ${sim.parityRecoveredCount}`;
  if (sim.byteRecoveryPct === 100 && sim.parityRecoveredCount > 0) {
    setBadge(dom.badgeRecovery, t('badgeParitySaved'), 'badge-teal');
  } else if (sim.byteRecoveryPct === 100) {
    setBadge(dom.badgeRecovery, t('badgePerfect'), 'badge-teal');
  } else {
    setBadge(dom.badgeRecovery, t('badgeDegraded'), 'badge-crimson');
  }

  // Character-level Diff Output
  const frag = document.createDocumentFragment();
  for (const tok of sim.charDiff) {
    const span = document.createElement('span');
    span.textContent = tok.char;
    if (tok.state === 'match') {
      span.className = 'ch-match';
    } else if (tok.state === 'lost') {
      span.className = 'ch-lost';
      span.title = `Lost: "${tok.expected}"`;
    } else {
      span.className = 'ch-err';
      span.title = `Expected: "${tok.expected}"`;
    }
    frag.appendChild(span);
  }
  dom.decodedDiffOutput.innerHTML = '';
  dom.decodedDiffOutput.appendChild(frag);

  // Recovery summary strip
  dom.recMatchedBytes.textContent = `${sim.matchedBytes} / ${sim.totalBytes}`;
  dom.recBitErrors.textContent = `${sim.bitErrors}`;
  dom.recParityRescued.textContent = `${sim.parityRecoveredCount}`;
  dom.recLostOligos.textContent = `${sim.lostDataOligos}`;
}

function renderOligoTable() {
  const pool = state.activePool;
  const sim = state.simResult;
  const isKodon = pool.mode === 'kodonkripto';

  const statusLabels = {
    intact: { text: t('statusIntact'), cls: 'badge-teal' },
    consensus: { text: t('statusConsensus'), cls: 'badge-cobalt' },
    parity_recovered: { text: t('statusParityRecovered'), cls: 'badge-teal' },
    corrupted: { text: t('statusCorrupted'), cls: 'badge-crimson' },
    lost: { text: t('statusLost'), cls: 'badge-crimson' },
    manual_lost: { text: t('statusManualLost'), cls: 'badge-amber' }
  };

  const rowsHtml = pool.oligos.map((oligo, idx) => {
    const res = sim.oligoResults[idx];
    const roleLabel = oligo.type === 'parity'
      ? t('roleParity')
      : oligo.type === 'naive'
        ? t('roleNaive')
        : t('roleData');

    const seqHtml = isKodon
      ? `<span class="seg-idx">${oligo.segments.index}</span><span class="seg-pay">${oligo.segments.payload}</span><span class="seg-gc">${oligo.segments.gcTag}</span><span class="seg-crc">${oligo.segments.crc}</span>`
      : `<span class="seg-pay">${oligo.sequence}</span>`;

    const qcBadge = oligo.qc.synthesisPass
      ? `<span class="status-badge badge-teal">${t('qcPass')}</span>`
      : `<span class="status-badge badge-crimson">${t('qcFail')}</span>`;

    const st = statusLabels[res.status] || statusLabels.corrupted;
    const rowCls = res.status === 'parity_recovered'
      ? 'row-parity-rescued'
      : (res.status === 'lost' || res.status === 'manual_lost' || res.status === 'corrupted')
        ? 'row-dropped'
        : '';

    return `
      <tr data-oligo-idx="${idx}" class="${rowCls}" title="${escapeHtml(t('ttClickHint'))}">
        <td class="mono-num"><strong>${oligo.label}</strong></td>
        <td>${roleLabel}</td>
        <td class="seq-cell">${seqHtml}</td>
        <td class="num">${oligo.qc.gcPercent.toFixed(1)}%</td>
        <td class="num" style="color:${oligo.qc.maxHomopolymer <= 1 ? 'var(--teal)' : oligo.qc.maxHomopolymer <= 3 ? 'var(--amber)' : 'var(--crimson)'}; font-weight:700">${oligo.qc.maxHomopolymer} nt</td>
        <td>${qcBadge}</td>
        <td><span class="status-badge ${st.cls}">${st.text}</span></td>
      </tr>
    `;
  }).join('');

  dom.oligoTableBody.innerHTML = rowsHtml;
}

function toggleManualDropout(idx) {
  if (state.manualDropouts.has(idx)) {
    state.manualDropouts.delete(idx);
  } else {
    state.manualDropouts.add(idx);
  }
  runChannelSimulation({ recomputeCurve: false, flashLaser: false });
}

function setBadge(el, text, cls) {
  el.textContent = text;
  el.className = `status-badge ${cls}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  dom.toast.textContent = msg;
  dom.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('visible'), 2600);
}

// File Downloads (.fasta, .csv, .json)
function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(`${t('toastCopied')} ${filename}`);
}

function exportFasta() {
  const pool = state.activePool;
  const lines = pool.oligos.map((o) => {
    const meta = `type=${o.type}|len=${o.sequence.length}|gc=${o.qc.gcPercent.toFixed(1)}%|max_homopolymer=${o.qc.maxHomopolymer}|qc=${o.qc.synthesisPass ? 'PASS' : 'FAIL'}`;
    return `>${o.label} ${meta}\n${o.sequence}`;
  });
  triggerDownload(`kodonkripto_${pool.mode}_oligos.fasta`, lines.join('\n') + '\n', 'text/plain;charset=utf-8');
}

function exportCsv() {
  const pool = state.activePool;
  const sim = state.simResult;
  const header = 'oligo_id,type,length_nt,gc_percent,min_20nt_gc,max_20nt_gc,max_homopolymer,qc_pass,reads,sub_hits,indel_hits,channel_status,sequence';
  const rows = pool.oligos.map((o, i) => {
    const r = sim.oligoResults[i];
    return [
      o.label,
      o.type,
      o.sequence.length,
      o.qc.gcPercent.toFixed(2),
      o.qc.minWinGC.toFixed(1),
      o.qc.maxWinGC.toFixed(1),
      o.qc.maxHomopolymer,
      o.qc.synthesisPass ? 'PASS' : 'FAIL',
      r.readCount,
      r.totalSubHits,
      r.totalIndelHits,
      r.status,
      o.sequence
    ].join(',');
  });
  triggerDownload(`kodonkripto_${pool.mode}_qc.csv`, [header, ...rows].join('\n') + '\n', 'text/csv;charset=utf-8');
}

function exportJson() {
  const pool = state.activePool;
  const sim = state.simResult;
  const report = {
    studio: 'KodonKripto',
    exportedAt: new Date().toISOString(),
    codecMode: pool.mode,
    redundancyPct: pool.mode === 'kodonkripto' ? state.redundancyPct : 0,
    payloadSummary: {
      utf8Bytes: pool.totalBytes,
      totalOligos: pool.totalOligos,
      dataOligos: pool.numData,
      parityOligos: pool.numParity,
      totalNucleotides: pool.totalBases,
      netInformationDensityBitsPerNt: Number(pool.infoDensity.toFixed(4)),
      maxHomopolymerRun: pool.maxHomopolymer,
      meanGcPercent: Number(pool.meanGC.toFixed(2)),
      synthesisQcPassRatePercent: Number(pool.passRate.toFixed(2)),
      estimatedArraySynthesisUsd: pool.estSynthCostUsd
    },
    channelSimulation: {
      preset: state.channelPreset,
      ...state.channel,
      byteRecoveryPercent: Number(sim.byteRecoveryPct.toFixed(2)),
      matchedBytes: sim.matchedBytes,
      bitErrors: sim.bitErrors,
      bitErrorRate: sim.ber,
      parityRecoveredOligos: sim.parityRecoveredCount,
      unrecoveredDataOligos: sim.lostDataOligos,
      originalText: pool.originalText,
      recoveredText: sim.recoveredText
    },
    oligos: pool.oligos.map((o, i) => ({
      label: o.label,
      type: o.type,
      sequence: o.sequence,
      gcPercent: Number(o.qc.gcPercent.toFixed(2)),
      maxHomopolymer: o.qc.maxHomopolymer,
      synthesisPass: o.qc.synthesisPass,
      paritySources: o.paritySources,
      channelStatus: sim.oligoResults[i].status,
      readCount: sim.oligoResults[i].readCount
    }))
  };
  triggerDownload(`kodonkripto_${pool.mode}_report.json`, JSON.stringify(report, null, 2), 'application/json;charset=utf-8');
}

// Modal helpers
function openCustomModal() {
  dom.modalTextarea.value = state.inputText;
  dom.modalError.textContent = '';
  updateModalByteCount();
  dom.customModal.classList.remove('hidden');
  dom.modalTextarea.focus();
}

function closeCustomModal() {
  dom.customModal.classList.add('hidden');
}

function updateModalByteCount() {
  const bytes = new TextEncoder().encode(dom.modalTextarea.value).length;
  dom.modalByteCount.textContent = `${bytes} / ${MAX_UTF8_BYTES} B`;
  dom.modalByteCount.style.color = bytes > MAX_UTF8_BYTES ? 'var(--crimson)' : '';
  return bytes;
}

function bindEvents() {
  // Preset selection
  dom.presetSelect.addEventListener('change', () => {
    const preset = ARCHIVAL_PRESETS.find(p => p.id === dom.presetSelect.value);
    if (!preset) return;
    state.presetId = preset.id;
    state.inputText = preset.text;
    state.manualDropouts.clear();
    dom.liveInputText.value = preset.text;
    updatePresetDescription();
    recomputePoolsAndSimulate({ recomputeCurve: true, flashLaser: true });
  });

  // Live text input editing
  dom.liveInputText.addEventListener('input', () => {
    state.inputText = dom.liveInputText.value;
    updatePresetDescription();
    clearTimeout(liveInputTimer);
    liveInputTimer = setTimeout(() => {
      recomputePoolsAndSimulate({ recomputeCurve: true, flashLaser: false });
    }, 120);
  });

  // Codec Mode Segmented Toggle
  dom.btnModeKodon.addEventListener('click', () => {
    if (state.mode === 'kodonkripto') return;
    state.mode = 'kodonkripto';
    state.manualDropouts.clear();
    dom.btnModeKodon.classList.add('active');
    dom.btnModeKodon.setAttribute('aria-selected', 'true');
    dom.btnModeNaive.classList.remove('active');
    dom.btnModeNaive.setAttribute('aria-selected', 'false');
    updateRedundancyUi();
    recomputePoolsAndSimulate({ recomputeCurve: false, flashLaser: true });
  });

  dom.btnModeNaive.addEventListener('click', () => {
    if (state.mode === 'naive2bit') return;
    state.mode = 'naive2bit';
    state.manualDropouts.clear();
    dom.btnModeNaive.classList.add('active');
    dom.btnModeNaive.setAttribute('aria-selected', 'true');
    dom.btnModeKodon.classList.remove('active');
    dom.btnModeKodon.setAttribute('aria-selected', 'false');
    updateRedundancyUi();
    recomputePoolsAndSimulate({ recomputeCurve: false, flashLaser: true });
  });

  // Redundancy slider
  dom.sliderRedundancy.addEventListener('input', () => {
    state.redundancyPct = Number(dom.sliderRedundancy.value);
    dom.valRedundancy.textContent = `${state.redundancyPct}%`;
    recomputePoolsAndSimulate({ recomputeCurve: true, flashLaser: false });
  });

  // Channel platform presets
  document.querySelectorAll('.chip-btn[data-channel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = CHANNEL_PRESETS[btn.dataset.channel];
      if (!preset) return;
      state.channelPreset = preset.id;
      state.channel.subRate = preset.subRate;
      state.channel.indelRate = preset.indelRate;
      state.channel.dropoutRate = preset.dropoutRate;
      state.channel.coverage = preset.coverage;
      syncChannelInputs();
      runChannelSimulation({ recomputeCurve: true, flashLaser: true });
    });
  });

  // Channel sliders
  const onChannelSliderChange = (recomputeCurve = true) => {
    state.channelPreset = 'custom';
    state.channel.subRate = Number(dom.sliderSub.value);
    state.channel.indelRate = Number(dom.sliderIndel.value);
    state.channel.dropoutRate = Number(dom.sliderDropout.value);
    state.channel.coverage = Number(dom.sliderCoverage.value);
    syncChannelInputs();
    runChannelSimulation({ recomputeCurve, flashLaser: false });
  };

  dom.sliderSub.addEventListener('input', () => onChannelSliderChange(true));
  dom.sliderIndel.addEventListener('input', () => onChannelSliderChange(true));
  dom.sliderDropout.addEventListener('input', () => onChannelSliderChange(true));
  dom.sliderCoverage.addEventListener('input', () => onChannelSliderChange(false));

  // Re-roll stochastic channel run
  dom.btnRunSim.addEventListener('click', () => {
    state.channel.seed = ((state.channel.seed * 1664525 + 1013904223) >>> 0) % 9999 + 1;
    syncChannelInputs();
    runChannelSimulation({ recomputeCurve: true, flashLaser: true });
  });

  // Flow-cell toolbar controls
  dom.btnToggleLaser.addEventListener('click', () => {
    if (!flowcellView) return;
    const running = flowcellView.toggleRunning();
    dom.btnToggleLaser.textContent = running ? t('btnPauseScan') : t('btnResumeScan');
  });

  dom.btnClearManual.addEventListener('click', () => {
    state.manualDropouts.clear();
    runChannelSimulation({ recomputeCurve: false, flashLaser: false });
    showToast(t('toastManualCleared'));
  });

  // Oligo table click -> toggle manual strand dropout
  dom.oligoTableBody.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-oligo-idx]');
    if (!tr) return;
    const idx = Number(tr.dataset.oligoIdx);
    if (!Number.isNaN(idx)) toggleManualDropout(idx);
  });

  // Export menu
  dom.btnExportMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = dom.exportDropdown.classList.toggle('open');
    dom.btnExportMenu.setAttribute('aria-expanded', String(isOpen));
  });

  document.addEventListener('click', () => {
    dom.exportDropdown.classList.remove('open');
    dom.btnExportMenu.setAttribute('aria-expanded', 'false');
  });

  dom.btnExportFasta.addEventListener('click', exportFasta);
  dom.btnExportCsv.addEventListener('click', exportCsv);
  dom.btnExportJson.addEventListener('click', exportJson);

  // Language toggle
  dom.btnLangToggle.addEventListener('click', () => {
    setLang(currentLang === 'tr' ? 'en' : 'tr');
    applyI18n();
  });

  // Custom Input Modal
  dom.btnCustomInput.addEventListener('click', openCustomModal);
  dom.btnModalClose.addEventListener('click', closeCustomModal);
  dom.btnModalCancel.addEventListener('click', closeCustomModal);
  dom.customModal.addEventListener('click', (e) => {
    if (e.target === dom.customModal) closeCustomModal();
  });

  dom.modalTextarea.addEventListener('input', () => {
    dom.modalError.textContent = '';
    updateModalByteCount();
  });

  dom.modalFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      dom.modalTextarea.value = String(reader.result || '');
      dom.modalError.textContent = '';
      updateModalByteCount();
    };
    reader.readAsText(file);
  });

  dom.btnModalApply.addEventListener('click', () => {
    const val = dom.modalTextarea.value;
    const bytes = updateModalByteCount();
    if (bytes === 0) {
      dom.modalError.textContent = t('modalErrEmpty');
      return;
    }
    if (bytes > MAX_UTF8_BYTES) {
      dom.modalError.textContent = t('modalErrTooLong');
      return;
    }
    state.inputText = val;
    state.manualDropouts.clear();
    dom.liveInputText.value = val;
    updatePresetDescription();
    closeCustomModal();
    recomputePoolsAndSimulate({ recomputeCurve: true, flashLaser: true });
  });
}

function init() {
  cacheDom();
  flowcellView = new FlowCellCanvas(dom.flowcellCanvas, dom.flowcellTooltip, toggleManualDropout);
  qcView = new QCAnalyticsCanvas(dom.qcCanvas, dom.qcTooltip);

  dom.liveInputText.value = state.inputText;
  syncChannelInputs();
  bindEvents();
  applyI18n();
  recomputePoolsAndSimulate({ recomputeCurve: true, flashLaser: true });
}

document.addEventListener('DOMContentLoaded', init);
