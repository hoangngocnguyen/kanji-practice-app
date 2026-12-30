/**
 * Luyện Kanji Extension v4.0 - Stroke Order Animator & Scored Handwriting Canvas
 * Pure DOM/SVG/Canvas engine (zero inline HTML injection, full Retina DPR & Pointer Events).
 */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VIEWBOX_SIZE = 109;

  // Harmonious accessible palette that reads cleanly in both Light & Dark modes
  const STROKE_PALETTE = [
    '#0d9488', '#2563eb', '#d97706', '#e11d48', '#7c3aed',
    '#0284c7', '#16a34a', '#c2410c', '#db2777', '#4f46e5',
  ];

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => el.setAttribute(k, String(attrs[k])));
    }
    return el;
  }

  function getStrokeColor(index, multicolor, isDark) {
    if (!multicolor) return isDark ? '#2dd4bf' : '#0f766e';
    return STROKE_PALETTE[index % STROKE_PALETTE.length];
  }

  /**
   * Parse KanjiVG raw SVG text into ordered path strings + sampled polylines + start coordinates.
   */
  function parseKanjiSvg(rawSvg) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return null;

    const strokePathsGroup = doc.querySelector('g[id*="StrokePaths"]') || doc.querySelector('svg');
    if (!strokePathsGroup) return null;

    const rawPaths = Array.from(strokePathsGroup.querySelectorAll('path[d]'));
    if (rawPaths.length === 0) return null;

    // Temporary offscreen SVG attached briefly for accurate getTotalLength / getPointAtLength
    const measureSvg = createSvgEl('svg', {
      viewBox: `0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`,
      width: VIEWBOX_SIZE,
      height: VIEWBOX_SIZE,
    });
    measureSvg.style.position = 'fixed';
    measureSvg.style.left = '-9999px';
    measureSvg.style.top = '-9999px';
    measureSvg.style.visibility = 'hidden';
    measureSvg.style.pointerEvents = 'none';
    document.documentElement.appendChild(measureSvg);

    const strokes = [];
    try {
      rawPaths.forEach((p, idx) => {
        const d = p.getAttribute('d');
        if (!d) return;
        const meas = createSvgEl('path', { d });
        measureSvg.appendChild(meas);
        let totalLen = 0;
        try {
          totalLen = meas.getTotalLength();
        } catch (_) {
          totalLen = 0;
        }
        const sampleCount = 24;
        const points = [];
        if (totalLen > 0) {
          for (let i = 0; i <= sampleCount; i++) {
            const pt = meas.getPointAtLength((i / sampleCount) * totalLen);
            points.push({ x: pt.x, y: pt.y });
          }
        }
        const start = points[0] || { x: 54.5, y: 54.5 };
        const end = points[points.length - 1] || start;
        strokes.push({
          index: idx,
          d,
          length: totalLen || 1,
          points,
          start,
          end,
        });
      });
    } finally {
      measureSvg.remove();
    }

    return strokes.length > 0 ? { strokes, viewBox: VIEWBOX_SIZE } : null;
  }

  /**
   * Append refined Tianzige (米) dashed guide grid to an SVG root.
   */
  function appendTianzigeGrid(svg, isDark) {
    const lineColor = isDark ? '#2f3e56' : '#cbd5e1';
    const diagColor = isDark ? '#243044' : '#e2e8f0';
    const g = createSvgEl('g', { 'pointer-events': 'none' });
    g.appendChild(createSvgEl('line', {
      x1: 0, y1: 0, x2: VIEWBOX_SIZE, y2: VIEWBOX_SIZE,
      stroke: diagColor, 'stroke-width': 0.55, 'stroke-dasharray': '2.5,2.5',
    }));
    g.appendChild(createSvgEl('line', {
      x1: VIEWBOX_SIZE, y1: 0, x2: 0, y2: VIEWBOX_SIZE,
      stroke: diagColor, 'stroke-width': 0.55, 'stroke-dasharray': '2.5,2.5',
    }));
    g.appendChild(createSvgEl('line', {
      x1: VIEWBOX_SIZE / 2, y1: 0, x2: VIEWBOX_SIZE / 2, y2: VIEWBOX_SIZE,
      stroke: lineColor, 'stroke-width': 0.7, 'stroke-dasharray': '2.5,2.5',
    }));
    g.appendChild(createSvgEl('line', {
      x1: 0, y1: VIEWBOX_SIZE / 2, x2: VIEWBOX_SIZE, y2: VIEWBOX_SIZE / 2,
      stroke: lineColor, 'stroke-width': 0.7, 'stroke-dasharray': '2.5,2.5',
    }));
    svg.appendChild(g);
  }

  /**
   * Render a crisp static SVG preview thumbnail for Kanji cards or Stroke Gallery cells.
   */
  function createStaticPreviewSvg(parsed, opts) {
    const o = Object.assign({
      showGrid: false,
      isDark: false,
      multicolor: false,
      activeUpTo: -1, // -1 means all strokes
      highlightIndex: -1,
    }, opts);

    const svg = createSvgEl('svg', {
      viewBox: `0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`,
      width: '100%',
      height: '100%',
    });
    if (o.showGrid) appendTianzigeGrid(svg, o.isDark);

    const ghostColor = o.isDark ? '#2e3c53' : '#e2e8f0';
    const doneColor = o.isDark ? '#94a3b8' : '#334155';
    const activeColor = o.isDark ? '#2dd4bf' : '#0d9488';

    // Faint ghost layer when stepping through partial strokes
    if (o.activeUpTo >= 0) {
      parsed.strokes.forEach((s) => {
        svg.appendChild(createSvgEl('path', {
          d: s.d,
          fill: 'none',
          stroke: ghostColor,
          'stroke-width': 3.2,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }));
      });
    }

    parsed.strokes.forEach((s, idx) => {
      if (o.activeUpTo >= 0 && idx > o.activeUpTo) return;
      let color = getStrokeColor(idx, o.multicolor, o.isDark);
      let sw = 3.8;
      if (o.highlightIndex >= 0) {
        if (idx === o.highlightIndex) {
          color = activeColor;
          sw = 4.6;
        } else {
          color = doneColor;
          sw = 3.4;
        }
      }
      svg.appendChild(createSvgEl('path', {
        d: s.d,
        fill: 'none',
        stroke: color,
        'stroke-width': sw,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }));
    });

    return svg;
  }

  /**
   * Build interactive Stroke-Order Animator with exact Pause/Resume, Prev/Next step, Jump, Ghost & Number Badges.
   */
  function createStrokeAnimator(containerEl, parsed, initialOpts, callbacks) {
    const state = Object.assign({
      playing: true,
      speed: 1.0,
      loop: false,
      multicolor: true,
      showNumbers: true,
      showGhost: true,
      isDark: false,
    }, initialOpts);

    const cb = callbacks || {};
    const total = parsed.strokes.length;

    let currentIdx = 0; // active stroke index (0..total)
    let strokeProgress = 0; // 0..1 within currentIdx
    let rafId = null;
    let loopTimer = null;
    let lastTs = 0;
    let destroyed = false;

    const svg = createSvgEl('svg', {
      viewBox: `0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`,
      width: '100%',
      height: '100%',
    });
    const gridLayer = createSvgEl('g', {});
    const ghostLayer = createSvgEl('g', {});
    const strokeLayer = createSvgEl('g', {});
    const badgeLayer = createSvgEl('g', { 'pointer-events': 'none' });

    svg.appendChild(gridLayer);
    svg.appendChild(ghostLayer);
    svg.appendChild(strokeLayer);
    svg.appendChild(badgeLayer);

    containerEl.replaceChildren(svg);

    const pathEls = [];
    const badgeEls = [];

    function rebuildLayers() {
      gridLayer.replaceChildren();
      ghostLayer.replaceChildren();
      strokeLayer.replaceChildren();
      badgeLayer.replaceChildren();
      pathEls.length = 0;
      badgeEls.length = 0;

      appendTianzigeGrid(gridLayer, state.isDark);

      const ghostStroke = state.isDark ? '#334155' : '#e2e8f0';
      parsed.strokes.forEach((s) => {
        ghostLayer.appendChild(createSvgEl('path', {
          d: s.d,
          fill: 'none',
          stroke: ghostStroke,
          'stroke-width': 4.4,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }));
      });
      ghostLayer.style.display = state.showGhost ? 'block' : 'none';

      parsed.strokes.forEach((s, idx) => {
        const color = getStrokeColor(idx, state.multicolor, state.isDark);
        const p = createSvgEl('path', {
          d: s.d,
          fill: 'none',
          stroke: color,
          'stroke-width': 4.4,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        });
        p.style.strokeDasharray = `${s.length} ${s.length}`;
        p.style.strokeDashoffset = `${s.length}`;
        strokeLayer.appendChild(p);
        pathEls.push(p);

        // Crisp circular number badge positioned cleanly at stroke start
        const bgColor = state.isDark ? '#0f172a' : '#ffffff';
        const g = createSvgEl('g', {
          transform: `translate(${s.start.x.toFixed(1)}, ${s.start.y.toFixed(1)})`,
        });
        g.appendChild(createSvgEl('circle', {
          cx: 0, cy: 0, r: 4.1,
          fill: bgColor,
          stroke: color,
          'stroke-width': 0.9,
        }));
        const label = createSvgEl('text', {
          x: 0, y: 0.35,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: color,
          'font-size': 4.8,
          'font-weight': 700,
        });
        label.textContent = String(idx + 1);
        g.appendChild(label);
        badgeLayer.appendChild(g);
        badgeEls.push(g);
      });

      badgeLayer.style.display = state.showNumbers ? 'block' : 'none';
      applyFrame();
    }

    function applyFrame() {
      pathEls.forEach((p, idx) => {
        const len = parsed.strokes[idx].length;
        if (idx < currentIdx) {
          p.style.strokeDashoffset = '0';
          p.style.opacity = '1';
        } else if (idx === currentIdx && currentIdx < total) {
          p.style.strokeDashoffset = String(len * (1 - strokeProgress));
          p.style.opacity = '1';
        } else {
          p.style.strokeDashoffset = String(len);
          p.style.opacity = '0';
        }
      });

      badgeEls.forEach((b, idx) => {
        if (!state.showNumbers) return;
        const isCurrent = idx === currentIdx && currentIdx < total;
        const isDone = idx < currentIdx || currentIdx >= total;
        b.style.opacity = isCurrent ? '1' : isDone ? '0.68' : '0.32';
      });

      if (cb.onProgress) {
        cb.onProgress({
          strokeIndex: Math.min(currentIdx, total),
          total,
          completed: currentIdx >= total,
          playing: state.playing,
        });
      }
    }

    function stopTimers() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (loopTimer !== null) {
        clearTimeout(loopTimer);
        loopTimer = null;
      }
    }

    function tick(ts) {
      if (destroyed || !state.playing) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(ts - lastTs, 64);
      lastTs = ts;

      if (currentIdx >= total) {
        applyFrame();
        if (state.loop) {
          loopTimer = setTimeout(() => {
            if (destroyed || !state.playing) return;
            currentIdx = 0;
            strokeProgress = 0;
            lastTs = 0;
            rafId = requestAnimationFrame(tick);
          }, 950);
        } else {
          state.playing = false;
          if (cb.onProgress) {
            cb.onProgress({ strokeIndex: total, total, completed: true, playing: false });
          }
        }
        return;
      }

      // Scale duration naturally with stroke length for balanced calligraphy pacing
      const len = parsed.strokes[currentIdx].length;
      const baseMs = Math.max(300, Math.min(820, len * 10 + 180));
      const durationMs = baseMs / Math.max(0.4, state.speed);

      strokeProgress += dt / durationMs;
      if (strokeProgress >= 1) {
        strokeProgress = 0;
        currentIdx += 1;
        applyFrame();
        // Tiny pause between strokes improves visual clarity
        loopTimer = setTimeout(() => {
          if (destroyed || !state.playing) return;
          lastTs = 0;
          rafId = requestAnimationFrame(tick);
        }, 70 / Math.max(0.5, state.speed));
        return;
      }

      applyFrame();
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      stopTimers();
      if (destroyed) return;
      state.playing = true;
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }

    rebuildLayers();
    if (state.playing) startLoop();

    return {
      play() {
        if (currentIdx >= total) {
          currentIdx = 0;
          strokeProgress = 0;
        }
        startLoop();
      },
      pause() {
        state.playing = false;
        stopTimers();
        applyFrame();
      },
      togglePlay() {
        if (state.playing) this.pause();
        else this.play();
        return state.playing;
      },
      replay() {
        currentIdx = 0;
        strokeProgress = 0;
        startLoop();
      },
      stepPrev() {
        state.playing = false;
        stopTimers();
        if (currentIdx > 0) {
          currentIdx -= 1;
        }
        strokeProgress = currentIdx >= 0 ? 1 : 0;
        if (currentIdx === 0 && total > 0 && strokeProgress === 1) {
          currentIdx = 1;
          strokeProgress = 0;
        }
        applyFrame();
      },
      stepTo(strokeNumZeroBased) {
        state.playing = false;
        stopTimers();
        const clamped = Math.max(0, Math.min(total - 1, strokeNumZeroBased));
        currentIdx = clamped + 1;
        strokeProgress = 0;
        applyFrame();
      },
      stepBackOne() {
        state.playing = false;
        stopTimers();
        currentIdx = Math.max(0, currentIdx - 1);
        strokeProgress = 0;
        applyFrame();
      },
      stepForwardOne() {
        state.playing = false;
        stopTimers();
        currentIdx = Math.min(total, currentIdx + 1);
        strokeProgress = 0;
        applyFrame();
      },
      updateOptions(next) {
        const needsRebuild =
          ('multicolor' in next && next.multicolor !== state.multicolor) ||
          ('isDark' in next && next.isDark !== state.isDark);
        Object.assign(state, next);
        ghostLayer.style.display = state.showGhost ? 'block' : 'none';
        badgeLayer.style.display = state.showNumbers ? 'block' : 'none';
        if (needsRebuild) rebuildLayers();
        else applyFrame();
      },
      getState() {
        return Object.assign({}, state, { currentIdx, total });
      },
      destroy() {
        destroyed = true;
        stopTimers();
      },
    };
  }

  // ---------- Geometry Scoring Helpers for Interactive Handwriting ----------
  function dist(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function polylineLength(pts) {
    let sum = 0;
    for (let i = 1; i < pts.length; i++) sum += dist(pts[i - 1], pts[i]);
    return sum;
  }

  function resamplePolyline(pts, count) {
    if (!pts || pts.length === 0) return [];
    if (pts.length === 1) return Array.from({ length: count }, () => ({ x: pts[0].x, y: pts[0].y }));
    const total = polylineLength(pts);
    if (total < 1e-4) return Array.from({ length: count }, () => ({ x: pts[0].x, y: pts[0].y }));

    const out = [{ x: pts[0].x, y: pts[0].y }];
    const step = total / (count - 1);
    let dAccum = 0;
    let i = 1;
    let prev = pts[0];

    while (out.length < count - 1 && i < pts.length) {
      const curr = pts[i];
      const seg = dist(prev, curr);
      if (dAccum + seg >= step) {
        const t = seg > 0 ? (step - dAccum) / seg : 0;
        const nx = prev.x + (curr.x - prev.x) * t;
        const ny = prev.y + (curr.y - prev.y) * t;
        const np = { x: nx, y: ny };
        out.push(np);
        prev = np;
        dAccum = 0;
      } else {
        dAccum += seg;
        prev = curr;
        i += 1;
      }
    }
    out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
    return out;
  }

  function evaluateUserStroke(rawUserPts, targetStroke) {
    const userLen = polylineLength(rawUserPts);
    const targetLen = targetStroke.length || polylineLength(targetStroke.points);

    if (userLen < Math.max(5.5, targetLen * 0.25)) {
      return { ok: false, reason: 'errTooShort', score: 0 };
    }

    const user = resamplePolyline(rawUserPts, 24);
    const target = targetStroke.points.length === 25
      ? resamplePolyline(targetStroke.points, 24)
      : resamplePolyline(targetStroke.points, 24);

    const startDist = dist(user[0], target[0]);
    const endDist = dist(user[user.length - 1], target[target.length - 1]);

    // Check reversed direction
    const startToTargetEnd = dist(user[0], target[target.length - 1]);
    const endToTargetStart = dist(user[user.length - 1], target[0]);
    const reversedDist = startToTargetEnd + endToTargetStart;
    const forwardDist = startDist + endDist;

    if (targetLen > 12 && reversedDist + 10 < forwardDist) {
      return { ok: false, reason: 'errDirection', score: 0 };
    }

    // Direction cosine check
    const udx = user[user.length - 1].x - user[0].x;
    const udy = user[user.length - 1].y - user[0].y;
    const tdx = target[target.length - 1].x - target[0].x;
    const tdy = target[target.length - 1].y - target[0].y;
    const uMag = Math.hypot(udx, udy);
    const tMag = Math.hypot(tdx, tdy);
    if (uMag > 8 && tMag > 8) {
      const cos = (udx * tdx + udy * tdy) / (uMag * tMag);
      if (cos < -0.25) {
        return { ok: false, reason: 'errDirection', score: 0 };
      }
    }

    const startLimit = targetLen < 16 ? 26 : 24;
    if (startDist > startLimit) {
      return { ok: false, reason: 'errStartFar', score: 0 };
    }

    // Mean path distance across resampled points
    let sumDist = 0;
    for (let i = 0; i < user.length; i++) {
      sumDist += dist(user[i], target[i]);
    }
    const meanDist = sumDist / user.length;

    const endLimit = targetLen < 16 ? 28 : 26;
    const meanLimit = targetLen < 16 ? 22 : 18.5;

    if (meanDist > meanLimit || endDist > endLimit) {
      return { ok: false, reason: 'errOffPath', score: 0 };
    }

    // Fair 70–100 accuracy score based on proximity & endpoint precision
    const normalizedErr = (meanDist * 0.6 + startDist * 0.2 + endDist * 0.2) / 24;
    const score = Math.round(Math.max(70, Math.min(100, 100 - normalizedErr * 32)));
    return { ok: true, reason: '', score };
  }

  /**
   * Mount Interactive Retina Canvas Practice Pad with Tianzige grid, KanjiVG ghost & stroke scoring.
   */
  function createPracticePad(canvasEl, parsed, initialOpts, callbacks) {
    const state = Object.assign({
      showGhost: true,
      isDark: false,
    }, initialOpts);

    const cb = callbacks || {};
    const ctx = canvasEl.getContext('2d');
    const total = parsed.strokes.length;

    let currentIdx = 0;
    let completedStrokes = []; // array of { idx, score }
    let attempts = 0;
    let missesOnCurrent = 0;
    let showHintArrow = false;
    let isDrawing = false;
    let activePts = []; // normalized in 0..109
    let cssSize = 276;
    let dpr = Math.max(1, window.devicePixelRatio || 1);
    let hintRaf = null;
    let hintStartTs = 0;
    let destroyed = false;

    const path2dCache = parsed.strokes.map((s) => {
      try {
        return new Path2D(s.d);
      } catch (_) {
        return null;
      }
    });

    function syncSize() {
      const rect = canvasEl.parentElement
        ? canvasEl.parentElement.getBoundingClientRect()
        : canvasEl.getBoundingClientRect();
      cssSize = Math.max(200, Math.round(rect.width || 276));
      dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
      canvasEl.width = Math.round(cssSize * dpr);
      canvasEl.height = Math.round(cssSize * dpr);
    }

    function clientToNorm(clientX, clientY) {
      const rect = canvasEl.getBoundingClientRect();
      const x = ((clientX - rect.left) / Math.max(1, rect.width)) * VIEWBOX_SIZE;
      const y = ((clientY - rect.top) / Math.max(1, rect.height)) * VIEWBOX_SIZE;
      return { x, y };
    }

    function render(nowTs) {
      if (destroyed || !ctx) return;
      const scale = (cssSize * dpr) / VIEWBOX_SIZE;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
      ctx.scale(scale, scale);

      // 1. Background Tianzige (米) Grid
      const gridMain = state.isDark ? '#2f3e56' : '#cbd5e1';
      const gridDiag = state.isDark ? '#233044' : '#e2e8f0';

      ctx.lineWidth = 0.55;
      ctx.setLineDash([2.5, 2.5]);
      ctx.strokeStyle = gridDiag;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(VIEWBOX_SIZE, VIEWBOX_SIZE);
      ctx.moveTo(VIEWBOX_SIZE, 0); ctx.lineTo(0, VIEWBOX_SIZE);
      ctx.stroke();

      ctx.lineWidth = 0.7;
      ctx.strokeStyle = gridMain;
      ctx.beginPath();
      ctx.moveTo(VIEWBOX_SIZE / 2, 0); ctx.lineTo(VIEWBOX_SIZE / 2, VIEWBOX_SIZE);
      ctx.moveTo(0, VIEWBOX_SIZE / 2); ctx.lineTo(VIEWBOX_SIZE, VIEWBOX_SIZE / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Authentic KanjiVG Ghost Template (toggleable for blind recall)
      if (state.showGhost) {
        ctx.strokeStyle = state.isDark ? '#334155' : '#e2e8f0';
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        parsed.strokes.forEach((s, i) => {
          if (i < currentIdx) return;
          const p2d = path2dCache[i];
          if (p2d) ctx.stroke(p2d);
        });
      }

      // 3. Hint highlight & pulsing start indicator for current stroke
      if (showHintArrow && currentIdx < total) {
        const target = parsed.strokes[currentIdx];
        const p2d = path2dCache[currentIdx];
        if (p2d) {
          ctx.save();
          ctx.strokeStyle = state.isDark ? 'rgba(45, 212, 191, 0.7)' : 'rgba(13, 148, 136, 0.65)';
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.setLineDash([4, 3.5]);
          const phase = ((nowTs || 0) - hintStartTs) * 0.018;
          ctx.lineDashOffset = -phase;
          ctx.stroke(p2d);
          ctx.restore();
        }
        const pulse = 3.2 + Math.sin(((nowTs || 0) - hintStartTs) * 0.008) * 1.1;
        ctx.fillStyle = state.isDark ? '#2dd4bf' : '#0d9488';
        ctx.beginPath();
        ctx.arc(target.start.x, target.start.y, pulse, 0, Math.PI * 2);
        ctx.fill();
      } else if (state.showGhost && currentIdx < total) {
        // Subtle tiny start dot to gently cue where the next stroke begins
        const target = parsed.strokes[currentIdx];
        ctx.fillStyle = state.isDark ? 'rgba(45, 212, 191, 0.55)' : 'rgba(13, 148, 136, 0.5)';
        ctx.beginPath();
        ctx.arc(target.start.x, target.start.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Snapped Completed Strokes
      ctx.strokeStyle = state.isDark ? '#2dd4bf' : '#0f766e';
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      completedStrokes.forEach((rec) => {
        const p2d = path2dCache[rec.idx];
        if (p2d) ctx.stroke(p2d);
      });

      // 5. Active Smooth Quadratic Bézier User Ink
      if (activePts.length >= 2) {
        ctx.strokeStyle = state.isDark ? '#f8fafc' : '#0f172a';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(activePts[0].x, activePts[0].y);
        for (let i = 1; i < activePts.length - 1; i++) {
          const midX = (activePts[i].x + activePts[i + 1].x) / 2;
          const midY = (activePts[i].y + activePts[i + 1].y) / 2;
          ctx.quadraticCurveTo(activePts[i].x, activePts[i].y, midX, midY);
        }
        const last = activePts[activePts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }

      ctx.restore();
    }

    function stopHintLoop() {
      if (hintRaf !== null) {
        cancelAnimationFrame(hintRaf);
        hintRaf = null;
      }
    }

    function triggerHint() {
      if (currentIdx >= total) return;
      showHintArrow = true;
      hintStartTs = performance.now();
      stopHintLoop();
      const loop = (ts) => {
        if (destroyed || !showHintArrow) return;
        render(ts);
        hintRaf = requestAnimationFrame(loop);
      };
      hintRaf = requestAnimationFrame(loop);
    }

    function emitState(feedback) {
      const done = currentIdx >= total;
      const avgScore = completedStrokes.length > 0
        ? Math.round(completedStrokes.reduce((s, x) => s + x.score, 0) / completedStrokes.length)
        : 0;
      if (cb.onUpdate) {
        cb.onUpdate({
          currentIdx: Math.min(currentIdx, total),
          total,
          completed: done,
          avgScore,
          attempts,
          canUndo: completedStrokes.length > 0,
          feedback: feedback || null,
        });
      }
    }

    function onPointerDown(e) {
      if (currentIdx >= total) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      try { canvasEl.setPointerCapture(e.pointerId); } catch (_) {}
      isDrawing = true;
      activePts = [clientToNorm(e.clientX, e.clientY)];
      render();
    }

    function onPointerMove(e) {
      if (!isDrawing) return;
      e.preventDefault();
      const pt = clientToNorm(e.clientX, e.clientY);
      const prev = activePts[activePts.length - 1];
      if (!prev || dist(prev, pt) >= 0.8) {
        activePts.push(pt);
        render();
      }
    }

    function finishStroke(e) {
      if (!isDrawing) return;
      isDrawing = false;
      try {
        if (e && e.pointerId !== undefined) canvasEl.releasePointerCapture(e.pointerId);
      } catch (_) {}

      const drawn = activePts.slice();
      activePts = [];

      if (drawn.length < 2 || currentIdx >= total) {
        render();
        return;
      }

      attempts += 1;
      const res = evaluateUserStroke(drawn, parsed.strokes[currentIdx]);
      if (res.ok) {
        stopHintLoop();
        showHintArrow = false;
        missesOnCurrent = 0;
        completedStrokes.push({ idx: currentIdx, score: res.score });
        currentIdx += 1;
        render();
        emitState({ ok: true, score: res.score });
      } else {
        missesOnCurrent += 1;
        render();
        if (missesOnCurrent >= 2) {
          triggerHint();
        }
        emitState({ ok: false, reason: res.reason });
      }
    }

    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove);
    canvasEl.addEventListener('pointerup', finishStroke);
    canvasEl.addEventListener('pointercancel', finishStroke);

    syncSize();
    render();
    emitState(null);

    return {
      undo() {
        if (completedStrokes.length === 0) return;
        stopHintLoop();
        showHintArrow = false;
        missesOnCurrent = 0;
        completedStrokes.pop();
        currentIdx = Math.max(0, currentIdx - 1);
        render();
        emitState(null);
      },
      clear() {
        stopHintLoop();
        showHintArrow = false;
        missesOnCurrent = 0;
        completedStrokes = [];
        currentIdx = 0;
        attempts = 0;
        activePts = [];
        render();
        emitState(null);
      },
      hint() {
        triggerHint();
      },
      updateOptions(next) {
        Object.assign(state, next);
        render();
      },
      resize() {
        syncSize();
        render();
      },
      destroy() {
        destroyed = true;
        stopHintLoop();
        canvasEl.removeEventListener('pointerdown', onPointerDown);
        canvasEl.removeEventListener('pointermove', onPointerMove);
        canvasEl.removeEventListener('pointerup', finishStroke);
        canvasEl.removeEventListener('pointercancel', finishStroke);
      },
    };
  }

  window.__LK_STROKE_ENGINE__ = {
    parseKanjiSvg,
    createStaticPreviewSvg,
    createStrokeAnimator,
    createPracticePad,
  };
})();
