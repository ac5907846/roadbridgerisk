// Entry point: loads the data, draws the page and keeps the selection in one state object.

import { load } from './data.js';
import { h, nz, mean } from './format.js';
import { drawMap, drawStrip, mark } from './render.js';
import { wire } from './interact.js';
import { renderDetail } from './panel.js';
import { renderRating } from './rating.js';

const $ = id => document.getElementById(id);

async function start() {
  const study = await load();
  const state = { view: study.views[0], factor: null, component: null };
  const figure = document.querySelector('.map');
  const act = {
    factor: id => { state.factor = state.factor === id ? null : id; state.component = null; refresh(); showTab('detail'); },
    component: id => { state.component = state.component === id ? null : id; state.factor = null; refresh(); showTab('detail'); },
    clear: () => { state.factor = null; state.component = null; refresh(); },
  };
  const refresh = () => {
    mark(figure, state);
    renderDetail($('pane-detail'), study, state, act);
    for (const b of $('legend').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.c === state.component));
  };
  const showTab = name => {
    for (const t of ['detail', 'rate']) {
      $('tab-' + t).setAttribute('aria-selected', String(t === name));
      $('tab-' + t).tabIndex = t === name ? 0 : -1;
      $('pane-' + t).hidden = t !== name;
    }
  };

  $('numbers').append(
    h('li', {}, h('b', { text: String(study.n) }), ' practitioners'),
    h('li', {}, h('b', { text: String(study.n_factors) }), ' risk factors in three phases'),
    h('li', {}, h('b', { text: study.state_budget_percent.toFixed(1) + '%' }), ' on state-budget projects'),
    h('li', {}, 'mean rating ', h('b', { text: mean(study.grand_mean) }), ' of 5'),
    h('li', {}, 'Cronbach’s α = ', h('b', { text: nz(study.alpha, 3) })));

  for (const v of study.views) {
    const input = h('input', { type: 'radio', name: 'view', value: v.id, checked: v === state.view,
      on: { change: () => { state.view = v; drawMap($('map'), study, v); refresh(); } } });
    $('view-switch').append(h('label', {}, input, h('span', { class: 'opt', text: v.name })));
  }
  for (const c of study.components) {
    $('legend').append(h('button', { type: 'button', 'data-c': c.id, 'aria-pressed': 'false', on: { click: () => act.component(c.id) } },
      h('span', { class: 'swatch ' + c.id }), c.name + ' (' + c.id + ')'));
  }
  $('legend').append(h('span', {}, h('span', { class: 'swatch open' }), 'not part of a component'));

  drawMap($('map'), study, state.view);
  drawStrip($('strip'), study);
  wire(figure, study, () => state.view, $('tip'), $('readout'), act.factor);
  renderRating($('pane-rate'), study);
  $('tab-detail').addEventListener('click', () => showTab('detail'));
  $('tab-rate').addEventListener('click', () => showTab('rate'));
  $('term').textContent = 'A risk factor is one item of the questionnaire. A component is a group of factors whose ratings rise and fall together (principal component analysis, varimax rotation). ' + study.scale + '.';
  $('data-note').textContent = 'The page shows aggregated results only: means, tests and loadings. No answer of a single respondent is published.';
  refresh();
}

start().catch(err => {
  const box = $('load-error');
  box.textContent = err.message + ' Open the page through a web server, not as a file.';
  box.hidden = false;
});
