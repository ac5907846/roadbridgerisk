// Pointer and keyboard behavior of the dots: tooltip on hover or focus, selection on click or Enter.

import { mean } from './format.js';

export function wire(root, study, view, tip, readout, select) {
  const frame = tip.parentElement;
  const records = () => view().kind === 'records';
  const share = f => (100 * f.records.share).toFixed(0) + '%';
  const describe = f => records()
    ? f.short + ' (' + f.id + '): documented in ' + f.records.n + ' of ' + study.records.projects + ' completed projects (' + share(f) +
      '), rank ' + f.records.rank + ' in the records; mean rating ' + mean(f.mean) + ', rank ' + f.rank + ' of ' + study.n_factors
    : f.short + ' (' + f.id + '): ' + mean(f.means[view().x]) + ' (' + view().x.toLowerCase() + '), ' +
      mean(f.means[view().y]) + ' (' + view().y.toLowerCase() + '); overall ' + mean(f.mean) + ', rank ' + f.rank + ' of ' + study.n_factors;
  const show = (g, withTip) => {
    const f = study.factor[g.getAttribute('data-id')];
    readout.textContent = describe(f);
    if (!withTip) return;
    tip.replaceChildren();
    const b = document.createElement('b');
    b.textContent = f.short + ' (' + f.id + ')';
    tip.append(b, document.createElement('br'), records()
      ? f.records.n + ' of ' + study.records.projects + ' projects (' + share(f) + '), mean rating ' + mean(f.mean)
      : view().x + ' ' + mean(f.means[view().x]) + ', ' + view().y.toLowerCase() + ' ' + mean(f.means[view().y]));
    tip.hidden = false;
    const a = g.getBoundingClientRect(), b0 = frame.getBoundingClientRect();
    const x = Math.min(Math.max(a.left - b0.left + 14, 4), b0.width - tip.offsetWidth - 4);
    const y = a.top - b0.top - tip.offsetHeight - 8;
    tip.style.left = x + 'px';
    tip.style.top = (y < 0 ? a.bottom - b0.top + 8 : y) + 'px';
  };
  const hide = () => { tip.hidden = true; };
  root.addEventListener('pointerover', e => { const g = e.target.closest('.dot'); if (g) show(g, frame.contains(g)); });
  root.addEventListener('pointerout', e => { if (e.target.closest('.dot')) hide(); });
  root.addEventListener('focusin', e => { const g = e.target.closest('.dot'); if (g) show(g, frame.contains(g)); });
  root.addEventListener('focusout', hide);
  root.addEventListener('click', e => { const g = e.target.closest('.dot'); if (g) select(g.getAttribute('data-id')); });
  root.addEventListener('keydown', e => {
    const g = e.target.closest('.dot');
    if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(g.getAttribute('data-id')); }
  });
}
