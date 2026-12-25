// Rating tool: the visitor rates the retained factors for a project and sees four component scores
// beside the means of the survey. Nothing is stored or sent.

import { h, mean } from './format.js';

export function renderRating(pane, study) {
  const mine = {};
  const result = h('div', { class: 'result' });
  const update = () => {
    result.replaceChildren(h('h3', { text: 'Your project beside the survey', style: 'margin-top:0' }));
    const scored = [];
    for (const c of study.components) {
      const vals = c.factors.map(id => mine[id]).filter(v => v != null);
      if (vals.length < c.factors.length) continue;
      const you = vals.reduce((a, b) => a + b, 0) / vals.length;
      scored.push([c, you]);
      const bar = (name, v, cls) => h('div', { class: 'bar' }, h('span', { text: name }),
        h('span', { class: 'track' }, h('span', { class: 'fill' + cls, style: 'width:' + ((v - 1) / 4 * 100).toFixed(1) + '%' })), h('span', { class: 'val', text: mean(v) }));
      result.append(h('div', { class: 'pair' }, h('b', {}, h('span', { class: 'swatch ' + c.id }), c.name), bar('Your project', you, ' you'), bar('Survey mean', c.mean, '')));
    }
    if (!scored.length) { result.append(h('p', { class: 'lede', text: 'Rate every factor of a component to see its score.' })); return; }
    const top = scored.slice().sort((a, b) => (b[1] - b[0].mean) - (a[1] - a[0].mean))[0];
    result.append(h('p', { text: top[1] > top[0].mean
      ? 'Furthest above the survey: ' + top[0].name + ' (' + mean(top[1]) + ' against ' + mean(top[0].mean) + ').'
      : 'No component is rated above the survey mean.' }));
  };
  const groups = study.components.map(c => {
    const box = h('div', { class: 'rate-group ' + c.id }, h('h4', { text: c.name }));
    for (const id of c.factors) {
      const f = study.factor[id];
      const out = h('output', { text: '' });
      const input = h('input', { type: 'range', min: 1, max: 5, step: 1, value: 3, 'aria-label': f.short + ', 1 to 5',
        on: { input: e => { mine[id] = Number(e.target.value); out.textContent = e.target.value; update(); } } });
      box.append(h('label', { class: 'rate-row' }, h('span', { text: f.short }), input, out));
    }
    return box;
  });
  const reset = h('button', { type: 'button', class: 'button small', text: 'Clear the ratings', on: { click: () => renderRating(pane, study) } });
  pane.replaceChildren(
    h('h2', { text: 'Rate your own project' }),
    h('p', { class: 'lede', text: 'Move each slider to the importance of the risk in your project, from 1 (very low) to 5 (very high). A score appears once every factor of a component is rated, beside the mean of the ' + study.n + ' respondents. Nothing leaves this page.' }),
    ...groups, result, h('div', { class: 'actions' }, reset));
  update();
}
