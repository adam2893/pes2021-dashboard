// External reference catalogue: leads from public third-party repositories (renders text as text, never as HTML).
(async function () {
  const mount = document.getElementById('external');
  if (!mount) return;
  let d;
  try { const r = await fetch('external-reference.json', {cache: 'no-cache'}); if (!r.ok) return; d = await r.json(); } catch (e) { return; }
  if (!d || d.schema !== 1 || !Array.isArray(d.rows)) return;
  const add = (tag, text, css) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (css) e.style.cssText = css; mount.appendChild(e); return e; };
  add('h2', 'External references');
  add('p', d.note || '');
  const c = d.counts || {};
  add('p', (c.rows || d.rows.length) + ' catalogue rows from ' + (c.repositories || '?') + ' repositories (generated ' + (d.generated || '?') +
    '); ' + (c.addresses_named_by_project || 0) + ' external addresses coincide with functions this project has named from its own reading.');
  const rel = c.address_relations || {};
  if (Object.keys(rel).length) add('p', 'Addresses compared with the project: ' + Object.entries(rel).map(([k, v]) => v + ' ' + k).join(', ') +
    '. Corroborated by the project\'s own reading: ' + (c.corroborated_by_project_reading || 0) + '. Outstanding Master League leads: ' +
    (c.outstanding_s1b_leads || 0) + '.');
  if (Array.isArray(c.discrepancies) && c.discrepancies.length) add('p', 'Discrepancies with the project\'s earlier names: ' + c.discrepancies.join('; ') + '.');
  const input = add('input', null, 'width:100%;padding:.75rem;margin:1rem 0;border:1px solid #888;border-radius:6px;background:transparent;color:inherit');
  input.type = 'search'; input.placeholder = 'Search repositories, kinds, addresses, limits or milestones'; input.setAttribute('aria-label', 'Search external references');
  const shown = add('p'); const list = add('div');
  function render() {
    const q = input.value.toLowerCase();
    const hits = d.rows.filter(r => !q || Object.values(r).join(' ').toLowerCase().includes(q));
    shown.textContent = hits.length + ' of ' + d.rows.length + ' rows' + (hits.length > 100 ? ' (first 100 shown)' : '');
    list.replaceChildren();
    for (const r of hits.slice(0, 100)) {
      const box = document.createElement('article'); box.style.cssText = 'border-bottom:1px solid #9995;padding:.75rem 0;overflow-wrap:anywhere';
      const h = document.createElement('h3'); h.textContent = r.kind + ': ' + r.item; box.appendChild(h);
      for (const [k, v] of [['Value', r.value], ['Source', r.repo + ' @ ' + r.commit + ' · ' + r.file + ' · licence ' + r.licence + ' (' + r.reuse + ')'],
                            ['Executable', [r.exe, r.platform].filter(Boolean).join(' · ')], ['Project coverage', r.coverage],
                            ['Confidence', r.confidence + ' · ' + r.verification], ['Milestone', r.milestone], ['Follow-up', r.followup]]) {
        if (!v || v === ' · ') continue; const p = document.createElement('p'); const b = document.createElement('strong'); b.textContent = k + ': '; p.append(b, v); box.appendChild(p);
      }
      list.appendChild(box);
    }
  }
  input.addEventListener('input', render); render();
})();
