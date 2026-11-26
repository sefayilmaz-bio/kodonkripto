// KodonKripto Synchronized 2-Panel Analytical QC Canvas
// Left Panel: Per-Oligo GC% Distribution & 40%-60% Safe Band (KodonKripto vs. Naive 2-Bit)
// Right Panel: Error Tolerance Recovery Curve (Byte Recovery % vs. Coverage Depth 1x..12x)

import { t } from './i18n.js';

export class QCAnalyticsCanvas {
  constructor(canvas, tooltipEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;

    this.kodonPool = null;
    this.naivePool = null;
    this.curveData = null;
    this.activeCoverage = 6;
    this.activeMode = 'kodonkripto';

    this.leftPoints = [];
    this.rightPoints = [];
    this.hoveredPoint = null;

    this.width = 960;
    this.height = 310;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this._bindEvents();
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => this._handleMouseMove(e));
    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredPoint = null;
      this._hideTooltip();
      this.draw();
    });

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

  setData(kodonPool, naivePool, curveData, activeCoverage, activeMode) {
    this.kodonPool = kodonPool;
    this.naivePool = naivePool;
    this.curveData = curveData;
    this.activeCoverage = activeCoverage;
    this.activeMode = activeMode;
    this._resize();
  }

  _resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width));
    const stacked = cssW < 760;
    const cssH = stacked ? 560 : 300;

    this.width = cssW;
    this.height = cssH;
    this.stacked = stacked;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);

    this.draw();
  }

  _handleMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let best = null;
    let bestDist = 18;

    for (const pt of this.leftPoints) {
      const d = Math.hypot(mx - pt.x, my - pt.y);
      if (d < bestDist) {
        bestDist = d;
        best = { panel: 'left', ...pt };
      }
    }
    for (const pt of this.rightPoints) {
      const d = Math.hypot(mx - pt.x, my - pt.y);
      if (d < bestDist) {
        bestDist = d;
        best = { panel: 'right', ...pt };
      }
    }

    this.hoveredPoint = best;
    this.draw();

    if (best) {
      this._showTooltip(best, mx, my);
    } else {
      this._hideTooltip();
    }
  }

  _showTooltip(pt, mx, my) {
    if (!this.tooltipEl) return;

    if (pt.panel === 'left') {
      const passBadge = pt.pass
        ? `<span class="tt-badge" style="color:#34D399;border-color:#34D39944;background:#34D39918">${t('qcPass')}</span>`
        : `<span class="tt-badge" style="color:#F87171;border-color:#F8717144;background:#F8717118">${t('qcFail')}</span>`;
      this.tooltipEl.innerHTML = `
        <div class="tt-header">
          <span class="tt-id">${pt.label}</span>
          ${passBadge}
        </div>
        <div class="tt-row"><span>${t('codecModeLabel')}</span><strong>${pt.series}</strong></div>
        <div class="tt-row"><span>${t('ttGc')}</span><strong>${pt.gc.toFixed(1)}%</strong></div>
        <div class="tt-row"><span>${t('ttMaxRun')}</span><strong>${pt.maxRun} nt</strong></div>
      `;
    } else {
      this.tooltipEl.innerHTML = `
        <div class="tt-header">
          <span class="tt-id">${t('ttCoverage')}: ${pt.coverage}×</span>
        </div>
        <div class="tt-row"><span style="color:#38BDF8">${t('ttKodonRec')}</span><strong>${pt.kodonRec.toFixed(1)}%</strong></div>
        <div class="tt-row"><span style="color:#FB7185">${t('ttNaiveRec')}</span><strong>${pt.naiveRec.toFixed(1)}%</strong></div>
      `;
    }

    this.tooltipEl.classList.add('visible');
    const tipW = this.tooltipEl.offsetWidth || 220;
    const tipH = this.tooltipEl.offsetHeight || 110;
    let left = mx + 14;
    let top = my - 12;
    if (left + tipW > this.width - 10) left = Math.max(10, mx - tipW - 14);
    if (top + tipH > this.height - 10) top = Math.max(10, this.height - tipH - 10);
    if (top < 10) top = 10;

    this.tooltipEl.style.left = `${left}px`;
    this.tooltipEl.style.top = `${top}px`;
  }

  _hideTooltip() {
    if (this.tooltipEl) this.tooltipEl.classList.remove('visible');
  }

  draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    this.leftPoints = [];
    this.rightPoints = [];

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Background
    ctx.fillStyle = '#0A101D';
    ctx.fillRect(0, 0, w, h);

    if (!this.kodonPool || !this.naivePool || !this.curveData) {
      ctx.restore();
      return;
    }

    const leftBox = this.stacked
      ? { x: 14, y: 12, w: w - 28, h: h / 2 - 20 }
      : { x: 14, y: 12, w: w / 2 - 22, h: h - 24 };

    const rightBox = this.stacked
      ? { x: 14, y: h / 2 + 8, w: w - 28, h: h / 2 - 20 }
      : { x: w / 2 + 8, y: 12, w: w / 2 - 22, h: h - 24 };

    // Divider line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (this.stacked) {
      ctx.moveTo(14, h / 2);
      ctx.lineTo(w - 14, h / 2);
    } else {
      ctx.moveTo(w / 2, 14);
      ctx.lineTo(w / 2, h - 14);
    }
    ctx.stroke();

    this._drawLeftPanel(ctx, leftBox);
    this._drawRightPanel(ctx, rightBox);

    ctx.restore();
  }

  _drawLeftPanel(ctx, box) {
    const pad = { top: 38, right: 16, bottom: 32, left: 42 };
    const px = box.x + pad.left;
    const py = box.y + pad.top;
    const pw = Math.max(80, box.w - pad.left - pad.right);
    const ph = Math.max(80, box.h - pad.top - pad.bottom);

    // Title
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 11.5px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t('qcLeftTitle'), box.x + 6, box.y + 14);

    // Inline legend
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#2DD4BF';
    ctx.fillRect(box.x + 6, box.y + 23, 8, 8);
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('KodonKripto', box.x + 18, box.y + 30);

    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(box.x + 102, box.y + 23, 8, 8);
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('Naive 2-Bit', box.x + 114, box.y + 30);

    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.fillRect(box.x + 196, box.y + 23, 12, 8);
    ctx.fillStyle = '#6EE7B7';
    ctx.fillText('40–60%', box.x + 212, box.y + 30);

    const yForGc = (gc) => py + ph - (Math.max(0, Math.min(100, gc)) / 100) * ph;

    // 40% - 60% Biochemical Safe Band
    const y60 = yForGc(60);
    const y40 = yForGc(40);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.fillRect(px, y60, pw, y40 - y60);

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.42)';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, y60);
    ctx.lineTo(px + pw, y60);
    ctx.moveTo(px, y40);
    ctx.lineTo(px + pw, y40);
    ctx.stroke();

    // 50% Ideal center line
    const y50 = yForGc(50);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(px, y50);
    ctx.lineTo(px + pw, y50);
    ctx.stroke();
    ctx.setLineDash([]);

    // Horizontal Y grid ticks (0, 20, 40, 60, 80, 100)
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    for (const tick of [0, 20, 40, 60, 80, 100]) {
      const ty = yForGc(tick);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.beginPath();
      ctx.moveTo(px, ty);
      ctx.lineTo(px + pw, ty);
      ctx.stroke();

      ctx.fillStyle = tick === 40 || tick === 60 ? '#6EE7B7' : '#64748B';
      ctx.fillText(`${tick}%`, px - 6, ty + 3);
    }

    // Plot Naive 2-Bit series first (behind)
    const drawSeries = (oligos, color, seriesName, radius, isNaive) => {
      const n = oligos.length;
      if (n === 0) return;

      ctx.beginPath();
      const coords = [];
      for (let i = 0; i < n; i++) {
        const x = n === 1 ? px + pw / 2 : px + (i / (n - 1)) * pw;
        const y = yForGc(oligos[i].qc.gcPercent);
        coords.push({ x, y, oligo: oligos[i] });
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.strokeStyle = isNaive ? 'rgba(245, 158, 11, 0.55)' : 'rgba(45, 212, 191, 0.85)';
      ctx.lineWidth = isNaive ? 1.5 : 2;
      ctx.stroke();

      for (const c of coords) {
        const fail = !c.oligo.qc.synthesisPass;
        ctx.fillStyle = isNaive ? (fail ? '#F43F5E' : '#F59E0B') : color;
        ctx.beginPath();
        ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
        ctx.fill();

        if (this.hoveredPoint?.panel === 'left' && this.hoveredPoint.label === c.oligo.label) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(c.x, c.y, radius + 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        this.leftPoints.push({
          x: c.x,
          y: c.y,
          label: c.oligo.label,
          series: seriesName,
          gc: c.oligo.qc.gcPercent,
          maxRun: c.oligo.qc.maxHomopolymer,
          pass: c.oligo.qc.synthesisPass
        });
      }
    };

    drawSeries(this.naivePool.oligos, '#F59E0B', 'Naive 2-Bit', 3.4, true);
    drawSeries(this.kodonPool.oligos, '#2DD4BF', 'KodonKripto', 3.4, false);

    // X-axis label
    ctx.fillStyle = '#64748B';
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${t('qcLeftAxis')} (KodonKripto: ${this.kodonPool.totalOligos} · ${t('qcNaiveLegend')}: ${this.naivePool.totalOligos})`, px + pw / 2, py + ph + 20);
  }

  _drawRightPanel(ctx, box) {
    const pad = { top: 38, right: 18, bottom: 32, left: 42 };
    const px = box.x + pad.left;
    const py = box.y + pad.top;
    const pw = Math.max(80, box.w - pad.left - pad.right);
    const ph = Math.max(80, box.h - pad.top - pad.bottom);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 11.5px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t('qcRightTitle'), box.x + 6, box.y + 14);

    // Legend
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(box.x + 6, box.y + 23, 10, 3);
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('KodonKripto + XOR', box.x + 20, box.y + 30);

    ctx.fillStyle = '#FB7185';
    ctx.fillRect(box.x + 136, box.y + 23, 10, 3);
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('Naive 2-Bit', box.x + 150, box.y + 30);

    const xForCov = (cov) => px + ((cov - 1) / 11) * pw;
    const yForRec = (rec) => py + ph - (Math.max(0, Math.min(100, rec)) / 100) * ph;

    // Horizontal grid
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    for (const tick of [0, 25, 50, 75, 100]) {
      const ty = yForRec(tick);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.beginPath();
      ctx.moveTo(px, ty);
      ctx.lineTo(px + pw, ty);
      ctx.stroke();

      ctx.fillStyle = tick === 100 ? '#7DD3FC' : '#64748B';
      ctx.fillText(`${tick}%`, px - 6, ty + 3);
    }

    // X ticks
    ctx.textAlign = 'center';
    for (const cov of [1, 2, 4, 6, 8, 10, 12]) {
      const tx = xForCov(cov);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.beginPath();
      ctx.moveTo(tx, py);
      ctx.lineTo(tx, py + ph);
      ctx.stroke();

      ctx.fillStyle = cov === this.activeCoverage ? '#38BDF8' : '#64748B';
      ctx.fillText(`${cov}×`, tx, py + ph + 14);
    }

    // Active coverage vertical indicator line
    const activeX = xForCov(this.activeCoverage);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(activeX, py);
    ctx.lineTo(activeX, py + ph);
    ctx.stroke();
    ctx.setLineDash([]);

    const { kodonPoints, naivePoints } = this.curveData;

    const drawCurve = (pts, strokeColor, fillTop) => {
      if (!pts || pts.length === 0) return;

      // Area fill
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const x = xForCov(p.coverage);
        const y = yForRec(p.recovery);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(xForCov(pts[pts.length - 1].coverage), py + ph);
      ctx.lineTo(xForCov(pts[0].coverage), py + ph);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, py, 0, py + ph);
      grad.addColorStop(0, fillTop);
      grad.addColorStop(1, 'rgba(10, 16, 29, 0)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Curve line
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const x = xForCov(p.coverage);
        const y = yForRec(p.recovery);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // Nodes
      pts.forEach((p) => {
        const x = xForCov(p.coverage);
        const y = yForRec(p.recovery);
        const isActive = p.coverage === this.activeCoverage;
        ctx.fillStyle = strokeColor;
        ctx.beginPath();
        ctx.arc(x, y, isActive ? 4.8 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        if (isActive) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      });
    };

    drawCurve(naivePoints, '#FB7185', 'rgba(251, 113, 133, 0.16)');
    drawCurve(kodonPoints, '#38BDF8', 'rgba(56, 189, 248, 0.22)');

    // Collect interactive hover targets for right panel
    for (let i = 0; i < kodonPoints.length; i++) {
      const kp = kodonPoints[i];
      const np = naivePoints[i];
      const x = xForCov(kp.coverage);
      const y = yForRec(kp.recovery);
      this.rightPoints.push({
        x,
        y,
        coverage: kp.coverage,
        kodonRec: kp.recovery,
        naiveRec: np.recovery
      });

      if (this.hoveredPoint?.panel === 'right' && this.hoveredPoint.coverage === kp.coverage) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#64748B';
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(t('qcRightAxis'), px + pw / 2, py + ph + 26);
  }
}
