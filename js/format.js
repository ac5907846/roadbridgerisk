// Number formats of the paper (no leading zero before a decimal point) and small DOM helpers.

export const nz = (v, d = 2) => {
  const t = Number(v).toFixed(d);
  if (t.startsWith('0.')) return t.slice(1);
  if (t.startsWith('-0.')) return '-' + t.slice(2);
  return t;
};
export const mean = v => Number(v).toFixed(2);
export const pv = p => (p < 0.001 ? '< .001' : nz(p, 3));

const NS = 'http://www.w3.org/2000/svg';

function fillNode(node, attrs, kids) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'text') node.textContent = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) node.addEventListener(ev, fn);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null) node.append(kid);
  return node;
}
export const h = (tag, attrs, ...kids) => fillNode(document.createElement(tag), attrs, kids);
export const s = (tag, attrs, ...kids) => fillNode(document.createElementNS(NS, tag), attrs, kids);
