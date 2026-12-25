// The Details pane: the study at a glance, one component, or one risk factor.

import { h, nz, mean, pv } from './format.js';

const GROUPS = [['Contractor', 'Owner', 'Consultant'], ['Public', 'Private'], ['State budget', 'Other sources']];
const TESTS = [['role', 'Project role (three groups)'], ['sector', 'Public and private sector'], ['capital', 'State budget and other capital']];

function bars(means, overall) {
  const row = (name, v) => h('div', { class: 'bar' }, h('span', { text: name }),
    h('span', { class: 'track' }, h('span', { class: 'fill', style: 'width:' + ((v - 1) / 4 * 100).toFixed(1) + '%' })),
    h('span', { class: 'val', text: mean(v) }));
  const out = h('div', { class: 'bars' }, row('All respondents', overall));
  for (const set of GROUPS) for (const g of set) out.append(row(g, means[g]));
  out.append(h('p', { class: 'scale-note', text: 'Bars run from 1 to 5 on the rating scale.' }));
  return out;
}

function tests(p, adjusted) {
  const body = h('tbody', {});
  for (const [k, name] of TESTS) body.append(h('tr', {}, h('td', { text: name }), h('td', { text: pv(p[k]) }), adjusted ? h('td', { text: pv(adjusted[k]) }) : null));
  return h('table', { class: 'tests' }, h('thead', {}, h('tr', {}, h('th', { text: 'Comparison' }), h('th', { text: 'p' }),
    adjusted ? h('th', { text: 'p, adjusted' }) : null)), body);
}

function overview(study, act) {
  const a = study.agreement, st = study.structure;
  const cards = h('div', { class: 'cards' });
  for (const c of study.components) {
    cards.append(h('button', { type: 'button', class: 'card ' + c.id, on: { click: () => act.component(c.id) } },
      h('b', { text: c.name + ' (' + c.id + ')' }),
      h('span', { text: c.factors.length + ' factors, mean rating ' + mean(c.mean) + ', ' + c.variance_percent.toFixed(1) + '% of variance' })));
  }
  return [
    h('h2', { text: 'What the survey shows' }),
    h('p', { class: 'lede', text: study.n + ' practitioners rated ' + study.n_factors + ' risk factors of road and bridge projects in Vietnam (' + study.survey_period + '). Select a dot or a component.' }),
    h('div', { class: 'facts' },
      h('div', {}, h('b', { text: nz(a.kendall_w_roles, 3) }), h('span', { text: 'Kendall’s W: agreement of contractors, owners and consultants on the ranking' })),
      h('div', {}, h('b', { text: nz(a.rho.sector, 2) }), h('span', { text: 'Rank correlation of the public and private sectors' })),
      h('div', {}, h('b', { text: String(a.adjusted_below_05.role.length + a.adjusted_below_05.sector.length + a.adjusted_below_05.capital.length) }),
        h('span', { text: 'Factors that differ between groups after adjustment for multiple tests' }))),
    h('h3', { text: 'Four components along the life cycle' }), cards,
    h('p', { class: 'scale-note', text: study.n_retained + ' of the ' + study.n_factors + ' factors form the components (' + st.variance_percent.toFixed(1) +
      '% of their variance). The first unrotated component alone carries ' + st.first_component_percent.toFixed(1) + '%, and parallel analysis supports ' +
      st.parallel_analysis_components + ' components, so the four are facets of a shared perception of risk.' }),
  ];
}

function componentView(study, c, act) {
  const list = h('ul', { class: 'flist' });
  for (const id of c.factors) {
    const f = study.factor[id];
    list.append(h('li', {}, h('button', { type: 'button', class: 'linkish', text: f.label + ' (' + f.id + ')', on: { click: () => act.factor(f.id) } }),
      h('span', { class: 'n', text: 'loading ' + nz(f.loading, 2) })));
  }
  return [
    h('p', { class: 'kicker', text: 'Component' }),
    h('h2', {}, h('span', { class: 'swatch ' + c.id }), c.name + ' (' + c.id + ')'),
    h('div', { class: 'facts' },
      h('div', {}, h('b', { text: mean(c.mean) }), h('span', { text: 'Mean rating of its factors' })),
      h('div', {}, h('b', { text: nz(c.alpha, 2) }), h('span', { text: 'Cronbach’s α' })),
      h('div', {}, h('b', { text: c.variance_percent.toFixed(1) + '%' }), h('span', { text: 'Share of variance' }))),
    h('h3', { text: 'Factors' }), list,
    h('h3', { text: 'Score by group' }), bars(c.means, c.mean),
    h('h3', { text: 'Differences between groups' }), tests(c.p),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button small', text: 'Back to the overview', on: { click: () => act.clear() } })),
  ];
}

function factorView(study, f, act) {
  const c = f.component ? study.component[f.component] : null;
  return [
    h('p', { class: 'kicker', text: f.phase + (f.category === f.phase ? '' : ', ' + f.category.toLowerCase()) }),
    h('h2', { text: f.label + ' (' + f.id + ')' }),
    h('div', { class: 'facts' },
      h('div', {}, h('b', { text: mean(f.mean) }), h('span', { text: 'Mean rating, all respondents' })),
      h('div', {}, h('b', { text: f.rank + ' of ' + study.n_factors }), h('span', { text: 'Rank by mean rating' })),
      h('div', {}, h('b', { text: nz(f.sd, 2) }), h('span', { text: 'Standard deviation' }))),
    c ? h('p', {}, h('span', { class: 'swatch ' + c.id }), 'Part of ', h('button', { type: 'button', class: 'linkish', text: c.name + ' (' + c.id + ')', on: { click: () => act.component(c.id) } }),
      ' (loading ' + nz(f.loading, 2) + ').')
      : h('p', { class: 'lede', text: 'Not part of a component: the removal rule of the factor analysis took it out, so it stands as a single issue.' }),
    h('h3', { text: 'Rating by group' }), bars(f.means, f.mean),
    h('h3', { text: 'Differences between groups' }), tests(f.p, f.p_adjusted),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button small', text: 'Back to the overview', on: { click: () => act.clear() } })),
  ];
}

export function renderDetail(pane, study, state, act) {
  const kids = state.factor ? factorView(study, study.factor[state.factor], act)
    : state.component ? componentView(study, study.component[state.component], act) : overview(study, act);
  pane.replaceChildren(...kids);
}
