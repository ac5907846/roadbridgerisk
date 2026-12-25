// Loads the one data file of the app and indexes it.

export async function load() {
  const res = await fetch('data/study.json');
  if (!res.ok) throw new Error('The data file could not be loaded (' + res.status + ').');
  const study = await res.json();
  study.factor = Object.fromEntries(study.factors.map(f => [f.id, f]));
  study.component = Object.fromEntries(study.components.map(c => [c.id, c]));
  return study;
}
