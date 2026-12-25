// Draws the risk map (one dot per risk factor: mean rating by two groups, or mean rating against the share of the
// completed projects in which the factor is documented) and the life-cycle strip.

import { s, mean, nz } from './format.js';

const W = 760, H = 520, M = { l: 62, r: 18, t: 18, b: 52 };

function dot(f, x, y, r) {
  const g = s('g', { class: 'dot ' + (f.component || 'C0') + (f.component ? '' : ' open'), 'data-id': f.id, tabindex: 0,
    role: 'button', 'aria-label': f.short + ' (' + f.id + ')', transform: 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')' });
  g.append(s('circle', { class: 'halo', r: r + 4.5 }), s('circle', { r }));
  return g;
}

function drawRecords(svg, study) {
  const R = study.records, F = study.factors;
  svg.replaceChildren();
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  const ys = F.map(f => f.mean), xs = F.map(f => f.records.share);
  const lo = Math.floor(Math.min(...ys) * 10) / 10 - 0.05, hi = Math.ceil(Math.max(...ys) * 10) / 10 + 0.05;
  const xlo = -0.04, xhi = Math.ceil(Math.max(...xs) * 10) / 10 + 0.02;
  const X = v => M.l + (v - xlo) / (xhi - xlo) * (W - M.l - M.r);
  const Y = v => H - M.b - (v - lo) / (hi - lo) * (H - M.t - M.b);
  const grid = s('g', { class: 'grid' }), ticks = s('g', { class: 'tick' });
  for (let k = 0; k / 5 < xhi; k++) {
    grid.append(s('line', { x1: X(k / 5), x2: X(k / 5), y1: Y(lo), y2: Y(hi) }));
    ticks.append(s('text', { x: X(k / 5), y: H - M.b + 18, 'text-anchor': 'middle', text: k * 20 + '%' }));
  }
  for (let k = Math.ceil(lo * 5); k / 5 < hi; k++) {
    grid.append(s('line', { x1: X(xlo), x2: X(xhi), y1: Y(k / 5), y2: Y(k / 5) }));
    ticks.append(s('text', { x: M.l - 8, y: Y(k / 5) + 4, 'text-anchor': 'end', text: (k / 5).toFixed(1) }));
  }
  const high = F.filter(f => f.mean > R.median_rating && f.records.share < R.median_share).length;
  const often = F.filter(f => f.mean < R.median_rating && f.records.share > R.median_share).length;
  const medians = s('g', {},
    s('line', { class: 'equal', x1: X(R.median_share), x2: X(R.median_share), y1: Y(lo), y2: Y(hi) }),
    s('line', { class: 'equal', x1: X(xlo), x2: X(xhi), y1: Y(R.median_rating), y2: Y(R.median_rating) }),
    s('text', { class: 'side-note', x: X(R.median_share) + 6, y: H - M.b - 8, text: 'Median' }),
    s('text', { class: 'side-note', x: W - M.r - 8, y: Y(R.median_rating) - 6, 'text-anchor': 'end', text: 'Median' }));
  const axis = s('g', { class: 'axis' },
    s('text', { class: 'name', x: (M.l + W - M.r) / 2, y: H - 10, 'text-anchor': 'middle',
      text: 'Share of the ' + R.projects + ' completed projects in which the factor is documented' }),
    s('text', { class: 'name', transform: 'translate(16,' + (M.t + H - M.b) / 2 + ') rotate(-90)', 'text-anchor': 'middle',
      text: 'Mean rating in the survey (n = ' + study.n + ')' }),
    s('text', { class: 'side-note', x: W - M.r - 10, y: M.t + 16, 'text-anchor': 'end',
      text: 'Rank correlation of the two axes: ρ = ' + nz(R.rho, 2) }),
    s('text', { class: 'side-note', x: M.l + 10, y: M.t + 16,
      text: high + ' factors rated above the median, documented below it' }),
    s('text', { class: 'side-note', x: W - M.r - 10, y: H - M.b - 8, 'text-anchor': 'end',
      text: often + ' factors documented above the median, rated below it' }));
  const dots = s('g', { class: 'dots' });
  for (const f of [...F].sort((a, b) => (a.component ? 1 : 0) - (b.component ? 1 : 0))) {
    dots.append(dot(f, X(f.records.share), Y(f.mean), 7));
  }
  svg.append(grid, medians, ticks, axis, dots);
}

export function drawMap(svg, study, view) {
  if (view.kind === 'records') { drawRecords(svg, study); return; }
  svg.replaceChildren();
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  const xs = study.factors.map(f => f.means[view.x]), ys = study.factors.map(f => f.means[view.y]);
  const lo = Math.floor(Math.min(...xs, ...ys) * 10) / 10 - 0.05, hi = Math.ceil(Math.max(...xs, ...ys) * 10) / 10 + 0.05;
  const X = v => M.l + (v - lo) / (hi - lo) * (W - M.l - M.r);
  const Y = v => H - M.b - (v - lo) / (hi - lo) * (H - M.t - M.b);
  const grid = s('g', { class: 'grid' }), ticks = s('g', { class: 'tick' });
  for (let k = Math.ceil(lo * 5); k / 5 < hi; k++) {
    const v = k / 5;
    grid.append(s('line', { x1: X(v), x2: X(v), y1: Y(lo), y2: Y(hi) }), s('line', { x1: X(lo), x2: X(hi), y1: Y(v), y2: Y(v) }));
    ticks.append(s('text', { x: X(v), y: H - M.b + 18, 'text-anchor': 'middle', text: v.toFixed(1) }),
      s('text', { x: M.l - 8, y: Y(v) + 4, 'text-anchor': 'end', text: v.toFixed(1) }));
  }
  const above = study.factors.filter(f => f.means[view.y] > f.means[view.x]).length;
  const below = study.factors.filter(f => f.means[view.y] < f.means[view.x]).length;
  const axis = s('g', { class: 'axis' },
    s('text', { class: 'name', x: (M.l + W - M.r) / 2, y: H - 10, 'text-anchor': 'middle',
      text: 'Mean rating: ' + view.x.toLowerCase() + ' (n = ' + study.sizes[view.x] + ')' }),
    s('text', { class: 'name', transform: 'translate(16,' + (M.t + H - M.b) / 2 + ') rotate(-90)', 'text-anchor': 'middle',
      text: 'Mean rating: ' + view.y.toLowerCase() + ' (n = ' + study.sizes[view.y] + ')' }),
    s('text', { class: 'side-note', x: M.l + 10, y: M.t + 16, text: 'Above the line: rated higher by ' + view.y.toLowerCase() + ' (' + above + ' factors)' }),
    s('text', { class: 'side-note', x: W - M.r - 10, y: H - M.b - 10, 'text-anchor': 'end', text: 'Below the line: rated higher by ' + view.x.toLowerCase() + ' (' + below + ' factors)' }));
  const dots = s('g', { class: 'dots' });
  for (const f of [...study.factors].sort((a, b) => (a.component ? 1 : 0) - (b.component ? 1 : 0))) {
    dots.append(dot(f, X(f.means[view.x]), Y(f.means[view.y]), 7));
  }
  svg.append(grid, s('line', { class: 'equal', x1: X(lo), y1: Y(lo), x2: X(hi), y2: Y(hi) }), ticks, axis, dots);
}

export function drawStrip(svg, study) {
  const SW = 760, SH = 118, left = 14, right = 14, base = 74;
  svg.replaceChildren();
  svg.setAttribute('viewBox', '0 0 ' + SW + ' ' + SH);
  let u = 0, last = null;
  const pos = {};
  for (const f of study.factors) {
    if (last && f.phase !== last.phase) u += 1.2; else if (last && f.category !== last.category) u += 0.5;
    pos[f.id] = u; u += 1; last = f;
  }
  const X = v => left + (v + 0.5) / u * (SW - left - right);
  const lo = Math.min(...study.factors.map(f => f.mean)), hi = Math.max(...study.factors.map(f => f.mean));
  const arcs = s('g', {});
  for (const c of study.components) {
    const xs = c.factors.map(id => X(pos[id])).sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i++) {
      const r = (xs[i + 1] - xs[i]) / 2;
      arcs.append(s('path', { class: 'arc ' + c.id, 'data-c': c.id, d: 'M' + xs[i] + ' ' + (base - 8) + ' A' + r + ' ' + Math.min(r, 22) + ' 0 0 1 ' + xs[i + 1] + ' ' + (base - 8) }));
    }
  }
  const bands = s('g', { class: 'phase-band' });
  for (const phase of [...new Set(study.factors.map(f => f.phase))]) {
    const ids = study.factors.filter(f => f.phase === phase).map(f => f.id);
    const x0 = X(pos[ids[0]]) - 6, x1 = X(pos[ids[ids.length - 1]]) + 6;
    bands.append(s('line', { x1: x0, x2: x1, y1: base + 16, y2: base + 16 }),
      s('text', { x: (x0 + x1) / 2, y: base + 33, 'text-anchor': 'middle', text: phase }));
  }
  const dots = s('g', { class: 'dots' });
  for (const f of study.factors) dots.append(dot(f, X(pos[f.id]), base, 3 + 3.2 * (f.mean - lo) / (hi - lo)));
  svg.append(s('text', { class: 'side-note', x: left, y: 16, text: 'The ' + study.n_factors + ' risk factors in questionnaire order. Dot size: mean rating (' + mean(lo) + ' to ' + mean(hi) + ').' }), arcs, bands, dots);
}

export function mark(root, state) {
  for (const g of root.querySelectorAll('.dot')) {
    const id = g.getAttribute('data-id');
    g.classList.toggle('sel', state.factor === id);
    g.classList.toggle('dim', !!state.component && !g.classList.contains(state.component));
  }
  for (const a of root.querySelectorAll('.arc')) a.classList.toggle('dim', !!state.component && a.getAttribute('data-c') !== state.component);
}
