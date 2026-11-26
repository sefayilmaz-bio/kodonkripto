// KodonKripto 60 FPS Sequencing Flow-Cell & Oligo Pool Canvas Monitor
// Dark Obsidian Instrument Stage (#0A101D) with HiDPI scaling, laser scan sweep,
// base-by-base fluorescence, crimson error ticks, teal parity checkmarks,
// interactive hover telemetry, and click-to-toggle manual strand dropout.

import { t } from './i18n.js';

const BASE_COLORS = {
  A: '#10B981', // Emerald
  C: '#3B82F6', // Cobalt
  G: '#F59E0B', // Amber
  T: '#F43F5E'  // Rose
};

export class FlowCellCanvas {
  constructor(canvas, tooltipEl, onToggleDropout) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;
    this.onToggleDropout = onToggleDropout;

    this.pool = null;
    this.sim = null;
    this.lanes = [];
    this.hoveredIdx = -1;

    this.isRunning = true;
    this.scanPhase = 0; // 0..1 across oligo bases
    this.pulseTime = 0;
    this.flashStrength = 0;
    this.lastTs = 0;
    this.rafId = null;

    this.width = 900;
    this.height = 380;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this._bindEvents();
    this._startLoop();
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => this._handleMouseMove(e));
    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredIdx = -1;
      this.canvas.style.cursor = 'default';
      this._hideTooltip();
    });
    this.canvas.addEventListener('click', (e) => this._handleClick(e));

    if (typeof ResizeObserver !== 'undefined') {
      this._resizeScheduled = false;
      this.ro = new ResizeObserver(() => {
        if (this._resizeScheduled) return;
        this._resizeScheduled = true;
        requestAnimationFrame(() => {
          this._resizeScheduled = false;
          this._resize();
        });
      });
      this.ro.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', () => this._resize());
    }
  }

  setData(pool, sim, triggerSweepFlash = false) {
    this.pool = pool;
    this.sim = sim;
    if (triggerSweepFlash) {
      this.scanPhase = 0;
      this.flashStrength = 1.0;
    }
    this._resize();
  }

  setRunning(running) {
    this.isRunning = running;
  }

  toggleRunning() {
    this.isRunning = !this.isRunning;
    return this.isRunning;
  }

  _resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width));
    const count = this.pool ? this.pool.totalOligos : 16;

    // Choose column layout responsively so every oligo stays crisp & clickable
    let cols = 1;
    if (cssW >= 920 && count > 24) cols = 2;
    if (cssW >= 1180 && count > 72) cols = 3;

    const rows = Math.ceil(count / cols);
    const laneH = rows <= 16 ? 20 : rows <= 32 ? 15 : 12;
    const laneGap = rows <= 16 ? 5 : 4;
    const topPad = 34;
    const bottomPad = 18;
    const cssH = Math.max(250, Math.min(620, topPad + rows * (laneH + laneGap) + bottomPad));

    this.width = cssW;
    this.height = cssH;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);

    this._computeLayout(cols, rows, laneH, laneGap, topPad);
  }

  _computeLayout(cols, rows, laneH, laneGap, topPad) {
    this.lanes = [];
    if (!this.pool) return;

    const padX = 16;
    const colGap = 20;
    const colW = (this.width - padX * 2 - colGap * (cols - 1)) / cols;
    const labelW = cols === 1 ? 74 : 62;
    const statusW = cols === 1 ? 94 : 42;

    for (let i = 0; i < this.pool.totalOligos; i++) {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const x = padX + col * (colW + colGap);
      const y = topPad + row * (laneH + laneGap);
      const seqX = x + labelW;
      const seqW = Math.max(80, colW - labelW - statusW);

      this.lanes.push({
        index: i,
        col,
        row,
        x,
        y,
        w: colW,
        h: laneH,
        seqX,
        seqW,
        statusX: seqX + seqW + 6,
        statusW
      });
    }
    this.cols = cols;
    this.colW = colW;
    this.colGap = colGap;
    this.padX = padX;
    this.labelW = labelW;
    this.statusW = statusW;
  }

  _hitTest(mx, my) {
    for (let i = 0; i < this.lanes.length; i++) {
      const l = this.lanes[i];
      if (mx >= l.x && mx <= l.x + l.w && my >= l.y - 1 && my <= l.y + l.h + 1) {
        return i;
      }
    }
    return -1;
  }

  _handleMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = this._hitTest(mx, my);
    this.hoveredIdx = hit;

    if (hit !== -1 && this.pool && this.sim) {
      this.canvas.style.cursor = 'pointer';
      this._showTooltip(hit, mx, my);
    } else {
      this.canvas.style.cursor = 'default';
      this._hideTooltip();
    }
  }

  _handleClick(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = this._hitTest(mx, my);
    if (hit !== -1 && this.onToggleDropout) {
      this.onToggleDropout(hit);
    }
  }

  _showTooltip(idx, mx, my) {
    if (!this.tooltipEl || !this.pool || !this.sim) return;
    const oligo = this.pool.oligos[idx];
    const res = this.sim.oligoResults[idx];
    if (!oligo || !res) return;

    const roleText = oligo.type === 'parity'
      ? t('roleParity')
      : oligo.type === 'naive'
        ? t('roleNaive')
        : t('roleData');

    const statusMap = {
      intact: { label: t('statusIntact'), color: '#34D399' },
      consensus: { label: t('statusConsensus'), color: '#38BDF8' },
      parity_recovered: { label: t('statusParityRecovered'), color: '#2DD4BF' },
      corrupted: { label: t('statusCorrupted'), color: '#F87171' },
      lost: { label: t('statusLost'), color: '#FB7185' },
      manual_lost: { label: t('statusManualLost'), color: '#FBBF24' }
    };
    const st = statusMap[res.status] || statusMap.corrupted;
    const totalErrs = res.totalSubHits + res.totalIndelHits;

    let parityLine = '';
    if (oligo.type === 'parity' && oligo.paritySources) {
      const covered = oligo.paritySources.map(s => `#${s + 1}`).join(', ');
      parityLine = `<div class="tt-row"><span>${t('ttParityCovers')}</span><strong>${covered}</strong></div>`;
    }

    this.tooltipEl.innerHTML = `
      <div class="tt-header">
        <span class="tt-id">${oligo.label}</span>
        <span class="tt-badge" style="color:${st.color}; border-color:${st.color}44; background:${st.color}18">${st.label}</span>
      </div>
      <div class="tt-row"><span>${t('ttRole')}</span><strong>${roleText}</strong></div>
      <div class="tt-row"><span>${t('ttGc')}</span><strong>${oligo.qc.gcPercent.toFixed(1)}%</strong></div>
      <div class="tt-row"><span>${t('ttWinGc')}</span><strong>${oligo.qc.minWinGC.toFixed(0)}%–${oligo.qc.maxWinGC.toFixed(0)}%</strong></div>
      <div class="tt-row"><span>${t('ttMaxRun')}</span><strong style="color:${oligo.qc.maxHomopolymer <= 1 ? '#34D399' : oligo.qc.maxHomopolymer <= 3 ? '#FBBF24' : '#F87171'}">${oligo.qc.maxHomopolymer} nt</strong></div>
      <div class="tt-row"><span>${t('ttReads')}</span><strong>${res.readCount}×</strong></div>
      <div class="tt-row"><span>${t('ttErrors')}</span><strong>${totalErrs} (Sub ${res.totalSubHits} / Indel ${res.totalIndelHits})</strong></div>
      ${parityLine}
      <div class="tt-hint">${t('ttClickHint')}</div>
    `;

    this.tooltipEl.classList.add('visible');

    const tipW = this.tooltipEl.offsetWidth || 240;
    const tipH = this.tooltipEl.offsetHeight || 190;
    let left = mx + 16;
    let top = my - 12;

    if (left + tipW > this.width - 10) left = Math.max(10, mx - tipW - 16);
    if (top + tipH > this.height - 10) top = Math.max(10, this.height - tipH - 10);
    if (top < 10) top = 10;

    this.tooltipEl.style.left = `${left}px`;
    this.tooltipEl.style.top = `${top}px`;
  }

  _hideTooltip() {
    if (this.tooltipEl) this.tooltipEl.classList.remove('visible');
  }

  _startLoop() {
    const tick = (ts) => {
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;

      this.pulseTime += dt;
      if (this.isRunning) {
        this.scanPhase = (this.scanPhase + dt * 0.24) % 1;
      }
      if (this.flashStrength > 0) {
        this.flashStrength = Math.max(0, this.flashStrength - dt * 1.6);
      }

      this._draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Dark obsidian flow-cell substrate
    ctx.fillStyle = '#0A101D';
    ctx.fillRect(0, 0, w, h);

    // Subtle flow-cell micro-channel grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    const gridStep = 28;
    ctx.beginPath();
    for (let x = 0; x < w; x += gridStep) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y < h; y += gridStep) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    if (!this.pool || !this.sim || this.lanes.length === 0) {
      ctx.restore();
      return;
    }

    // Column packet headers (show packet structure ticks in KodonKripto mode)
    const isKodon = this.pool.mode === 'kodonkripto';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';

    for (let c = 0; c < (this.cols || 1); c++) {
      const colX = this.padX + c * (this.colW + this.colGap);
      const seqX = colX + this.labelW;
      const seqW = Math.max(80, this.colW - this.labelW - this.statusW);

      ctx.fillStyle = '#64748B';
      ctx.fillText('LANE', colX + 2, 16);

      if (isKodon) {
        const segs = [
          { label: 'IDX 6', start: 0, len: 6, color: '#60A5FA' },
          { label: 'PAYLOAD 48nt', start: 6, len: 48, color: '#94A3B8' },
          { label: 'GC', start: 54, len: 4, color: '#2DD4BF' },
          { label: 'CRC', start: 58, len: 6, color: '#C084FC' }
        ];
        for (const sg of segs) {
          const sx = seqX + (sg.start / 64) * seqW;
          const sw = (sg.len / 64) * seqW;
          ctx.fillStyle = sg.color;
          ctx.fillText(sg.label, sx + 2, 16);

          // Vertical faint guide line at segment boundaries
          if (sg.start > 0) {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
            ctx.setLineDash([2, 3]);
            ctx.beginPath();
            ctx.moveTo(sx, 24);
            ctx.lineTo(sx, h - 10);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      } else {
        ctx.fillStyle = '#F59E0B';
        ctx.fillText('NAIVE 2-BIT PAYLOAD (64nt — UNCONSTRAINED)', seqX + 2, 16);
      }

      ctx.fillStyle = '#64748B';
      ctx.fillText('QC/REC', seqX + seqW + 6, 16);
    }

    // Check if hovering a parity oligo so we can softly highlight its covered data oligos
    const highlightedDataIds = new Set();
    if (this.hoveredIdx >= 0 && this.pool.oligos[this.hoveredIdx]?.paritySources) {
      for (const sid of this.pool.oligos[this.hoveredIdx].paritySources) {
        highlightedDataIds.add(sid);
      }
    }

    const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime * 5.2);

    // Draw each synthesized oligo lane
    for (let i = 0; i < this.lanes.length; i++) {
      const lane = this.lanes[i];
      const oligo = this.pool.oligos[i];
      const res = this.sim.oligoResults[i];
      const isHovered = i === this.hoveredIdx;
      const isParityLink = oligo.type === 'data' && highlightedDataIds.has(oligo.oligoId);
      const isDropped = res.dropped && res.status !== 'parity_recovered';
      const isParityRescued = res.status === 'parity_recovered';
      const isCorrupted = res.status === 'corrupted';

      // Lane backing strip
      ctx.fillStyle = isHovered
        ? 'rgba(59, 130, 246, 0.16)'
        : isParityLink
          ? 'rgba(45, 212, 191, 0.14)'
          : oligo.type === 'parity'
            ? 'rgba(30, 41, 59, 0.55)'
            : 'rgba(15, 23, 42, 0.72)';
      this._roundRect(ctx, lane.x, lane.y, lane.w, lane.h, 4);
      ctx.fill();

      // Highlight border for hover / parity / dropout
      if (isHovered || isParityLink || isParityRescued || isDropped || oligo.type === 'parity') {
        ctx.lineWidth = isHovered ? 1.5 : 1;
        if (isHovered) ctx.strokeStyle = '#60A5FA';
        else if (isParityLink) ctx.strokeStyle = '#2DD4BF';
        else if (isParityRescued) ctx.strokeStyle = 'rgba(20, 184, 166, 0.65)';
        else if (res.manualDrop) ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        else if (isDropped) ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
        else ctx.strokeStyle = 'rgba(139, 92, 246, 0.35)';

        if (oligo.type === 'parity' && !isHovered) ctx.setLineDash([3, 2]);
        this._roundRect(ctx, lane.x + 0.5, lane.y + 0.5, lane.w - 1, lane.h - 1, 4);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Lane ID label
      ctx.font = `${lane.h >= 16 ? '600 10px' : '600 9px'} "JetBrains Mono", monospace`;
      ctx.fillStyle = oligo.type === 'parity'
        ? '#C4B5FD'
        : isDropped
          ? '#FDA4AF'
          : isParityRescued
            ? '#5EEAD4'
            : '#CBD5E1';
      ctx.fillText(oligo.label, lane.x + 5, lane.y + lane.h / 2 + 0.5);

      // Draw 64 nucleotide fluorescence blocks
      const seq = oligo.sequence;
      const baseW = lane.seqW / seq.length;
      const gap = baseW > 4.5 ? 0.9 : 0.35;
      const cellY = lane.y + 2.5;
      const cellH = Math.max(4, lane.h - 5);
      const scanX = lane.seqX + this.scanPhase * lane.seqW;

      const errSet = new Set(res.errorPositions);

      for (let b = 0; b < seq.length; b++) {
        const bx = lane.seqX + b * baseW;
        const bw = Math.max(1.2, baseW - gap);
        const ch = seq[b];
        const distToLaser = Math.abs((bx + bw * 0.5) - scanX);
        const laserBoost = Math.max(0, 1 - distToLaser / 28);

        if (isDropped) {
          ctx.globalAlpha = 0.22;
        } else if (isParityRescued) {
          ctx.globalAlpha = 0.76 + laserBoost * 0.24;
        } else {
          ctx.globalAlpha = 0.72 + laserBoost * 0.28;
        }

        ctx.fillStyle = BASE_COLORS[ch] || '#94A3B8';
        ctx.fillRect(bx, cellY, bw, cellH);

        // Subtle laser fluorescence peak highlight
        if (laserBoost > 0.35 && !isDropped) {
          ctx.globalAlpha = laserBoost * 0.42;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(bx, cellY, bw, cellH);
        }

        // Crimson error tick at exact mutated nucleotide positions
        if (errSet.has(b)) {
          ctx.globalAlpha = 0.65 + pulse * 0.35;
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(bx - 0.3, lane.y + 1, Math.max(2, bw + 0.6), 2.8);
          ctx.fillRect(bx - 0.3, lane.y + lane.h - 3.8, Math.max(2, bw + 0.6), 2.8);
        }
      }
      ctx.globalAlpha = 1.0;

      // Diagonal hatch overlay for completely dropped strands (unrecovered)
      if (isDropped) {
        ctx.strokeStyle = res.manualDrop ? 'rgba(251, 191, 36, 0.55)' : 'rgba(244, 63, 94, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lane.seqX, lane.y + lane.h / 2);
        ctx.lineTo(lane.seqX + lane.seqW, lane.y + lane.h / 2);
        ctx.stroke();
      }

      // Status indicator on right edge of lane
      const sx = lane.statusX;
      const cy = lane.y + lane.h / 2;

      if (isParityRescued) {
        // Glowing teal checkmark badge for XOR parity recovery!
        ctx.save();
        ctx.shadowColor = '#14B8A6';
        ctx.shadowBlur = 7 + pulse * 4;
        ctx.fillStyle = '#0F766E';
        ctx.beginPath();
        ctx.arc(sx + 7, cy, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#99F6E4';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(sx + 4.3, cy);
        ctx.lineTo(sx + 6.4, cy + 2.3);
        ctx.lineTo(sx + 10.2, cy - 2.4);
        ctx.stroke();

        if (this.cols === 1) {
          ctx.fillStyle = '#2DD4BF';
          ctx.font = '600 9.5px "JetBrains Mono", monospace';
          ctx.fillText('XOR OK', sx + 17, cy + 0.5);
        }
      } else if (isDropped || isCorrupted) {
        ctx.save();
        ctx.shadowColor = res.manualDrop ? '#F59E0B' : '#EF4444';
        ctx.shadowBlur = 5 + pulse * 3;
        ctx.fillStyle = res.manualDrop ? '#D97706' : '#DC2626';
        ctx.beginPath();
        ctx.arc(sx + 7, cy, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Crisp X mark
        ctx.strokeStyle = '#FFF1F2';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx + 4.8, cy - 2.2);
        ctx.lineTo(sx + 9.2, cy + 2.2);
        ctx.moveTo(sx + 9.2, cy - 2.2);
        ctx.lineTo(sx + 4.8, cy + 2.2);
        ctx.stroke();

        if (this.cols === 1) {
          ctx.fillStyle = res.manualDrop ? '#FBBF24' : '#FDA4AF';
          ctx.font = '600 9.5px "JetBrains Mono", monospace';
          ctx.fillText(res.manualDrop ? 'KNOCKOUT' : isCorrupted ? 'ERR' : 'DROP', sx + 17, cy + 0.5);
        }
      } else {
        // Healthy / consensus-recovered oligo
        const color = res.status === 'consensus' ? '#38BDF8' : '#10B981';
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(sx + 7, cy, 3.8, 0, Math.PI * 2);
        ctx.fill();

        if (this.cols === 1) {
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 9.5px "JetBrains Mono", monospace';
          ctx.fillText(`${oligo.qc.gcPercent.toFixed(0)}% GC`, sx + 17, cy + 0.5);
        }
      }
    }

    // Animated sequencing laser sweep bar over each column
    for (let c = 0; c < (this.cols || 1); c++) {
      const colX = this.padX + c * (this.colW + this.colGap);
      const seqX = colX + this.labelW;
      const seqW = Math.max(80, this.colW - this.labelW - this.statusW);
      const lx = seqX + this.scanPhase * seqW;

      const grad = ctx.createLinearGradient(lx - 26, 0, lx + 8, 0);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.75, `rgba(56, 189, 248, ${0.14 + this.flashStrength * 0.16})`);
      grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(lx - 26, 26, 34, h - 36);

      ctx.strokeStyle = `rgba(125, 211, 252, ${0.62 + this.flashStrength * 0.35})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(lx, 26);
      ctx.lineTo(lx, h - 10);
      ctx.stroke();
    }

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
