// PS4 Eboot Analysis: renders the generated ps4-eboot.json (reference-enrichment statistics only; separate from the
// reconstruction's implementation and fidelity figures). Text nodes only, no HTML interpolation.
(async () => {
"use strict";
const mount = document.getElementById("ps4-eboot");
if (!mount) return;
function el(tag, cls, text, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = String(text);
  e.append(...children.filter(c => c != null));
  return e;
}
const n = x => x == null ? "n/a" : Number(x).toLocaleString("en-US");
const pc = (a, b) => b ? (100 * a / b).toFixed(1) + " %" : "n/a";
const tile = (v, l, sub) => el("div", "tile", null, el("strong", null, v), el("small", null, l), sub ? el("small", "tile-sub", sub) : null);
const tag = (t, cls) => el("span", "tag " + (cls || String(t).replace(/[^a-z-]/gi, "")), t);
const ACCEPTED = ["project-pair", "reviewed-anchor", "string-anchor", "auto-strong", "vslot-strong"];
const STATUS_NOTE = {
  "project-pair": "reviewed identity from the primary project",
  "reviewed-anchor": "reviewed by blind comparison of both bodies",
  "string-anchor": "automatic: a string unique on both sides",
  "auto-strong": "automatic: two or more independent signal families agree",
  "vslot-strong": "automatic: same virtual slot of a strongly mapped class",
  "candidate": "candidate only, not an identity",
  "vslot-candidate": "candidate only, not an identity",
  "reviewed": "identity established by reading",
  "ambiguous": "evidence disagrees; both kept",
  "unresolved": "no evidence yet"
};

// Horizontal bar chart: rows [[label, value, note?]]; accessible as a list.
function bars(rows, opts = {}) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  const list = el("ul", "bars");
  list.setAttribute("aria-label", opts.label || "Bar chart");
  for (const [label, value, note] of rows) {
    const fill = el("span", "bar-fill");
    fill.style.width = (value / max * 100).toFixed(2) + "%";
    if (opts.muted && opts.muted(label)) fill.classList.add("muted-fill");
    list.append(el("li", null, null, el("span", "bar-label", label), el("span", "bar-track", null, fill),
      el("span", "bar-value", n(value) + (opts.total ? " · " + pc(value, opts.total) : "")),
      note ? el("span", "bar-note", note) : null));
  }
  return list;
}
function table(columns, data, opts = {}) {
  const wrap = el("div", "table-wrap");
  const t = el("table", "data");
  if (opts.caption) t.append(el("caption", null, opts.caption));
  const head = el("tr");
  columns.forEach(c => head.append(el("th", null, c)));
  t.append(el("thead", null, null, head));
  const body = el("tbody");
  for (const row of data) {
    const tr = el("tr");
    row.forEach(v => tr.append(v instanceof Node ? el("td", null, null, v) : el("td", null, v == null ? "" : v)));
    body.append(tr);
  }
  t.append(body);
  wrap.append(t);
  return wrap;
}
// Searchable, filterable, paged table.
function explorer(opts) {
  const root = el("div", "explorer");
  const controls = el("div", "explorer-controls");
  const search = el("input");
  search.type = "search";
  search.placeholder = opts.placeholder;
  search.setAttribute("aria-label", opts.placeholder);
  controls.append(search);
  const selects = (opts.filters || []).map(f => {
    const s = el("select");
    s.setAttribute("aria-label", f.label);
    f.options.forEach(([v, t]) => { const o = el("option", null, t); o.value = v; s.append(o); });
    controls.append(s);
    return [s, f.test];
  });
  const count = el("p", "muted");
  const body = el("div");
  const pager = el("div", "pager");
  const prev = el("button", null, "Previous"), next = el("button", null, "Next"), info = el("span", "muted");
  prev.type = next.type = "button";
  pager.append(prev, info, next);
  root.append(controls, count, body, pager);
  let page = 0;
  const size = opts.pageSize || 25;
  function render() {
    const q = search.value.trim().toLowerCase();
    const rows = opts.rows.filter(r => (!q || opts.text(r).toLowerCase().includes(q)) &&
      selects.every(([s, test]) => s.value === "all" || test(r, s.value)));
    const pages = Math.max(1, Math.ceil(rows.length / size));
    page = Math.min(page, pages - 1);
    count.textContent = n(rows.length) + " of " + n(opts.rows.length) + " " + opts.noun;
    body.replaceChildren(opts.view(rows.slice(page * size, (page + 1) * size)));
    info.textContent = "Page " + (page + 1) + " of " + pages;
    prev.disabled = page <= 0;
    next.disabled = page >= pages - 1;
  }
  search.addEventListener("input", () => { page = 0; render(); });
  selects.forEach(([s]) => s.addEventListener("change", () => { page = 0; render(); }));
  prev.addEventListener("click", () => { page--; render(); });
  next.addEventListener("click", () => { page++; render(); });
  render();
  return root;
}
const sub = (id, title, index, ...intro) => {
  const s = el("div", "ps4-sub");
  s.id = id;
  s.append(el("h3", "sub-title", title), ...intro.map(t => el("p", "muted", t)));
  return s;
};
const panel = (title, ...kids) => el("div", "panel", null, title ? el("h3", null, title) : null, ...kids);

let d;
try {
  const r = await fetch("ps4-eboot.json", {cache: "no-cache"});
  if (!r.ok) throw Error("HTTP " + r.status);
  d = await r.json();
} catch (e) {
  mount.append(el("h2", null, "PS4 Eboot Analysis"), el("p", "notice", "PS4 reference data unavailable: " + e.message));
  return;
}
const o = d.overview, m = d.matching, cl = d.classes, ar = d.architecture, be = d.benchmarks, h = d.history;
const ids = o.identities.sources;

// ---------- header ----------
mount.append(el("h2", null, "PS4 Eboot Analysis"));
const nav = el("nav", "subnav");
nav.setAttribute("aria-label", "PS4 Eboot Analysis subsections");
[["ps4-overview", "Overview"], ["ps4-matching", "Cross-platform matching"], ["ps4-classes", "Classes and structures"],
 ["ps4-architecture", "Architecture"], ["ps4-benchmarks", "Benchmarks"], ["ps4-practice", "In practice"], ["ps4-history", "History"]]
  .forEach(([id, t]) => { const a = el("a", null, t); a.href = "#" + id; nav.append(a); });
mount.append(el("div", "hero", null, el("div", "eyebrow", "Reference enrichment · " + (d.status.state === "complete" ? "complete, on-demand support" : d.status.state)),
  el("h3", null, "Static analysis of the decrypted PS4 executable as a second view of PES 2021's code"),
  el("p", "muted", d.status.text),
  el("p", "muted", "These figures describe how well the PS4 reference can locate and explain code. They are not reconstruction progress, implementation fidelity or behavioural verification, which are reported in the sections above.")), nav);

// ---------- overview ----------
const ov = sub("ps4-overview", "Overview", "", "Counts generated from the reference database at its last refresh (" + (d.reference_snapshot || "date unavailable") + ").");
const dec = o.decompile, cls = o.classes, lay = o.layout, ann = o.annotation || {};
const accepted = o.accepted_pairs, cand = (o.matches.candidate || 0) + (o.matches["vslot-candidate"] || 0);
ov.append(el("div", "grid", null,
  tile(n(o.functions), "Functions discovered", "PS4 executable, one export"),
  tile((100 * o.decompiled_text / o.functions).toFixed(2) + " %", "Decompilation coverage", n(o.decompiled_text) + " with pseudocode text"),
  tile(n(o.vtables), "Recovered vtables", "from ELF relocations"),
  tile(n(o.inheritance_candidates), "Inheritance candidates", "shared slots; not confirmed"),
  tile(n(o.rtti_mapped) + " / " + n(o.rtti_vtables), "Windows RTTI classes mapped", pc(o.rtti_mapped, o.rtti_vtables) + " of RTTI vtables"),
  tile(n(accepted), "Accepted Windows–PS4 pairs", n(cand) + " further candidates (not identities)"),
  tile(n(ids["any reviewed"]), "Reviewed function identities", "read or blind-reviewed"),
  tile(n(ids["class-role strong"] + ids["class-role candidate"]), "Automatic class roles", "functions owned by one mapped class"),
  tile(n(cls.with_ctor) + " / " + n(cls.with_dtor_pair), "Constructors / destructor pairs", "classes of " + n(cls.mapped) + " mapped"),
  tile(n(cls.with_size), "Object sizes", n(cls.with_one_size) + " with a single size"),
  tile(n(lay.fields), "Recovered fields", "in " + n(lay.classes_with_fields) + " classes"),
  tile(n(lay.embedded_members), "Embedded polymorphic objects", n(lay.embedded_members_named) + " with known class"),
  o.indirect ? tile(n(o.indirect.pointer_tables), "Pointer tables", n(o.indirect.indirect_strings) + " indirect string references") : null,
  tile(pc(ann.rewritten_expressions, ann.expressions), "Pseudocode annotation coverage", n(ann.functions) + " class functions in the query tool")));
ov.append(panel("Decompilation results", bars([["ok", dec.ok || 0], ["partial", dec.partial || 0], ["failed", dec.fail || 0], ["timed out", dec.timeout || 0]],
  {label: "Decompilation results", total: o.functions})),
  el("p", "muted", "Partial means pseudocode with decompiler warnings. Failed and timed-out functions are recorded with their error and can be read in a disassembler."));
mount.append(ov);

// ---------- matching ----------
const ma = sub("ps4-matching", "Cross-platform matching", "", "A pair links a Windows function to its PS4 counterpart. Only accepted classes count as pairs; candidates are listed separately and are never identities. Reviewed and automatic classes are kept apart.");
const st = m.status_counts;
const order = ["project-pair", "reviewed-anchor", "string-anchor", "auto-strong", "vslot-strong", "candidate", "vslot-candidate"];
ma.append(panel("Function matches by class", bars(order.filter(k => st[k] != null).map(k => [k, st[k], STATUS_NOTE[k]]),
  {label: "Matches by class", muted: k => !ACCEPTED.includes(k)})));
const ic = m.identity_categories;
if (ic) ma.append(panel("What a pair does and does not establish",
  el("p", "muted", "Separate categories, never added together. A pair locates the counterpart; it does not prove identical behaviour."),
  table(["Category", "Count", "Meaning"], [
    ["Automatic candidates", n(ic.automatic_candidates), "one weak signal; not an identity"],
    ["Automatic accepted pairs", n(ic.automatic_accepted), "two or more independent signals or a unique string; unreviewed"],
    ["Reviewed pairs", n(ic.reviewed_pairs), "read side by side by a reviewer or recorded by the main project"],
    ["Project PS4 identities", n(ic.project_identities), "recorded by the main project with three confidences"],
    ["  Windows equivalence: probable / guess", n((ic.project_equivalence_conf || {}).probable || 0) + " / " + n((ic.project_equivalence_conf || {}).guess || 0), "none confirmed"],
    ["  Run-time behaviour: probable / not assessed", n((ic.project_behaviour_conf || {}).probable || 0) + " / " + n(((ic.project_behaviour_conf || {}).none || 0) + ((ic.project_behaviour_conf || {}).guess || 0)), "behaviour needs a game run"],
    ["Pairs whose Windows function is reimplemented", n(ic.pairs_with_reimplemented_windows_function) + " of " + n(ic.reimplemented_windows_functions), "implemented in the reconstruction; the PS4 twin is research evidence"]])));
ma.append(panel("Signal families behind accepted pairs", el("p", "muted", "A pair counts once for every family that supported it. Graph families propagate from anchors; vslot comes from mapped classes."),
  bars(Object.entries(m.signal_families), {label: "Signal families"})));
ma.append(panel("Windows RTTI class map", bars(["reviewed", "auto-strong", "candidate", "ambiguous", "unresolved"].filter(k => o.rtti_status[k] != null)
  .map(k => [k, o.rtti_status[k], STATUS_NOTE[k]]), {label: "RTTI map status", total: o.rtti_vtables, muted: k => k === "unresolved" || k === "ambiguous"})));
ma.append(panel("Review verdicts", el("p", "muted", "Blind reviews of matcher pairs and anchor candidates (both bodies shown, no scores)."),
  bars(Object.entries(m.review_verdicts), {label: "Review verdicts"})));
const subs = m.subsystems.filter(r => r[1] >= 5);
ma.append(panel("Coverage of named Windows subsystems", el("p", "muted", "Named Windows functions per project subsystem with an accepted PS4 twin (subsystems with at least 5 named functions)."),
  table(["Subsystem", "Named Windows functions", "With PS4 twin", "Share"], subs.map(r => [r[0], n(r[1]), n(r[2]), pc(r[2], r[1])]))));
const rel = be.evaluation && be.evaluation.rel && be.evaluation.rel.all;
if (rel) ma.append(panel("Windows-relocated functions (REL v1)", el("p", null, n(rel.acc) + " of " + n(rel.n) + " relocated functions answered, " + n(rel.acc_ok) + " correct (evaluation mode)."),
  el("p", "muted", "Bodies of these Windows functions were moved by the protection layer and are reached through a jump stub. Only bodies classified as ordinary code are analysed. Most truth pairs are string-derived, so string-free matching here rests on 7 pairs.")));
const leads = m.ctor_leads;
ma.append(panel("Constructor leads for unnamed Windows functions",
  el("p", "muted", n(leads.length) + " unnamed Windows functions whose accepted PS4 twin constructs one mapped class; " + n(leads.filter(r => r[5] === "win-vtable").length) + " are corroborated on Windows alone (the function stores that class's vtable). Leads are automatic and need a reading before naming."),
  explorer({rows: leads, noun: "leads", placeholder: "Search leads by address or class", pageSize: 15,
    filters: [{label: "Windows check", options: [["all", "All checks"], ["win-vtable", "Corroborated"], ["no-ref", "Not corroborated"]], test: (r, v) => r[5] === v}],
    text: r => r.join(" "),
    view: rows => table(["Windows", "PS4", "Class", "Class map", "Pair", "Windows check"], rows.map(r => [r[0], r[1], r[2], tag(r[3]), tag(r[4]), tag(r[5] === "win-vtable" ? "corroborated" : "not corroborated", r[5] === "win-vtable" ? "complete" : "approximate")]))})));
const groupOf = s => ["project-pair", "reviewed-anchor"].includes(s) ? "reviewed" : "automatic";
ma.append(panel("Accepted pair explorer",
  el("p", "muted", "Every accepted pair with its class, evidence families, the Windows project name where one exists and the PS4 twin's class role. Candidate matches are not listed."),
  explorer({rows: m.pairs, noun: "pairs", placeholder: "Search address, name, class or signal",
    filters: [{label: "Provenance", options: [["all", "All provenance"], ["reviewed", "Reviewed"], ["automatic", "Automatic"]], test: (r, v) => groupOf(r[2]) === v},
              {label: "Match class", options: [["all", "All classes"], ...ACCEPTED.map(k => [k, k])], test: (r, v) => r[2] === v},
              {label: "Windows name", options: [["all", "Named or not"], ["named", "Named in the project"], ["anon", "Unnamed"]], test: (r, v) => v === "named" ? !!r[4] : !r[4]}],
    text: r => [r[0], r[1], r[2], r[3], r[4], r[5], r[6] ? r[6].join(" ") : "", r[7]].join(" "),
    view: rows => table(["Windows", "PS4", "Class", "Signals", "Windows name", "PS4 class role", "Review"],
      rows.map(r => [r[0], r[1], tag(r[2]), r[3], r[4] || "—", r[6] ? r[6][0] + " · " + r[6][1] + " (" + r[6][2] + ")" : "—", r[7] || "—"]))})));
mount.append(ma);

// ---------- classes ----------
const cs = sub("ps4-classes", "Classes and structures", "", "Structure is recovered from code: which functions store a class's vtable, allocation sizes, and the offsets and widths that methods access. Field names are only f_<offset>; types are access widths. No semantic meaning is inferred here.");
const recs = cl.records;
const nsCount = {};
recs.forEach(r => { nsCount[r.ns] = (nsCount[r.ns] || 0) + 1; });
cs.append(panel("Mapped classes by namespace (top 15)", bars(Object.entries(nsCount).sort((a, b) => b[1] - a[1]).slice(0, 15), {label: "Classes per namespace"})));
cs.append(panel("Namespace coverage", el("p", "muted", "Windows RTTI classes per namespace and how many are mapped to a PS4 vtable."),
  explorer({rows: m.namespaces, noun: "namespaces", placeholder: "Search namespace", pageSize: 15, text: r => r[0],
    view: rows => table(["Namespace", "RTTI classes", "Mapped", "Strong", "Reviewed", "Mapped share"], rows.map(r => [r[0], n(r[1]), n(r[2]), n(r[3]), n(r[4]), pc(r[2], r[1])]))})));
cs.append(panel("Structure coverage of mapped classes", bars([["constructor found", cls.with_ctor], ["destructor pair (D1/D0)", cls.with_dtor_pair],
  ["object size", cls.with_size], ["fields recovered", lay.classes_with_fields], ["embedded objects", recs.filter(r => r.embedded.length).length]], {label: "Structure coverage", total: cls.mapped})));
const bucket = s => s < 0x40 ? "< 0x40" : s < 0x100 ? "0x40–0xFF" : s < 0x400 ? "0x100–0x3FF" : s < 0x1000 ? "0x400–0xFFF" : "≥ 0x1000";
const sizeB = {}, fieldB = {};
recs.filter(r => r.size).forEach(r => { const b = bucket(r.size); sizeB[b] = (sizeB[b] || 0) + 1; });
const fb = k => k === 0 ? "0" : k < 5 ? "1–4" : k < 20 ? "5–19" : k < 50 ? "20–49" : "≥ 50";
recs.forEach(r => { const b = fb(r.own_fields + r.base_fields); fieldB[b] = (fieldB[b] || 0) + 1; });
cs.append(el("div", "two", null,
  panel("Object sizes (bytes)", bars(["< 0x40", "0x40–0xFF", "0x100–0x3FF", "0x400–0xFFF", "≥ 0x1000"].filter(k => sizeB[k]).map(k => [k, sizeB[k]]), {label: "Object size distribution"})),
  panel("Fields per class", bars(["0", "1–4", "5–19", "20–49", "≥ 50"].filter(k => fieldB[k]).map(k => [k, fieldB[k]]), {label: "Field count distribution"}))));
cs.append(panel("Vtable relationships", el("p", null, n(o.vtables) + " PS4 vtables recovered; " + n(o.inheritance_candidates) + " candidate inheritance pairs (identical functions at equal slots). " +
  "Candidate pairs are not confirmed inheritance; Windows RTTI base classes are listed per class below.")));
function layoutView(r) {
  const size = r.size || r.extent || 8;
  const box = el("div", "layout");
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", "Field layout of " + r.class + ", " + r.fields.length + " fields over " + size + " bytes");
  const vp = el("span", "seg vptr");
  vp.style.left = "0%"; vp.style.width = (8 / size * 100) + "%"; vp.title = "0x0 vptr";
  box.append(vp);
  r.fields.forEach(f => {
    const s = el("span", "seg" + (f[4] ? " conflict" : "") + (f[5] === "base" ? " base" : ""));
    s.style.left = (f[0] / size * 100) + "%";
    s.style.width = Math.max(0.4, f[1] / size * 100) + "%";
    s.title = "f_" + f[0].toString(16) + " · " + f[1] + " bytes";
    box.append(s);
  });
  r.embedded.forEach(e => { const s = el("span", "seg embedded"); s.style.left = (e[0] / size * 100) + "%"; s.style.width = "0.6%"; s.title = e[1] + " sub-object " + e[2] + " at 0x" + e[0].toString(16); box.append(s); });
  return box;
}
function classCard(r) {
  const det = el("details", "class-card");
  det.append(el("summary", "line", null, el("span", "mono", r.class), tag(r.status)));
  det.addEventListener("toggle", () => {
    if (!det.open || det.dataset.filled) return;
    det.dataset.filled = "1";
    const CK = {extent_le_size: "fields within object size", base_le_size: "base within object size", base_vs_win: "Windows bases at the same offset"};
    const ck = Object.entries(r.checks).filter(([, v]) => v != null).map(([k, v]) => (CK[k] || k) + ": " + (v === true ? "pass" : v === false ? "fail" : v)).join(" · ") || "none decidable";
    det.append(table(["Property", "Value"], [
      ["Windows / PS4 vtable", r.win_vtable + " / " + r.ps4_vtable],
      ["Class map evidence", r.families || "—"],
      ["Virtual slots (Windows / PS4)", n(r.win_slots) + " / " + n(r.ps4_slots)],
      ["Constructors / destructor pair", n(r.ctors) + " / " + (r.dtor_pair ? "found" : "not found")],
      ["Object size", r.size ? "0x" + r.size.toString(16) : (r.sizes.length ? "several: " + r.sizes.map(x => "0x" + x.toString(16)).join(", ") : "unknown")],
      ["Fields (own / from base methods / width conflicts)", n(r.own_fields) + " / " + n(r.base_fields) + " / " + n(r.conflicts)],
      ["Windows RTTI bases (displacement)", r.bases.map(b => b[0] + " (" + b[1] + ")").join(", ") || "none"],
      ["Embedded objects", r.embedded.map(e => "0x" + e[0].toString(16) + " " + e[1] + " " + e[2]).join(", ") || "none"],
      ["Checks", ck]]));
    if (r.fields.length) {
      det.append(el("p", "muted", "Layout: vptr (green), fields (blue), fields seen only in inherited methods (grey), width conflicts (amber), embedded objects (marker). Offsets and widths are observed accesses."), layoutView(r), el("p", "muted mono", "0x0 … 0x" + (r.size || r.extent || 8).toString(16) + (r.size ? " (object size)" : " (furthest field; size unknown)")));
      const fl = el("details", null, null, el("summary", null, "Field table (" + r.fields.length + ")"));
      fl.append(table(["Offset", "Width", "Access type", "Functions", "Width conflict", "Origin"], r.fields.map(f => ["0x" + f[0].toString(16), f[1], f[2], f[3], f[4] ? "yes" : "", f[5]])));
      det.append(fl);
    }
  });
  return det;
}
cs.append(panel("Class records", el("p", "muted", "One record per Windows RTTI class mapped to a PS4 vtable. Status is the class map's confidence; candidate rows are not confirmed identities."),
  explorer({rows: recs, noun: "classes", placeholder: "Search class or vtable address", pageSize: 20,
    filters: [{label: "Class map status", options: [["all", "All statuses"], ["reviewed", "reviewed"], ["auto-strong", "auto-strong"], ["candidate", "candidate"]], test: (r, v) => r.status === v},
              {label: "Structure", options: [["all", "Any structure"], ["fields", "With fields"], ["size", "With size"], ["dtor", "With destructor pair"], ["embedded", "With embedded objects"]],
               test: (r, v) => v === "fields" ? r.fields.length > 0 : v === "size" ? !!r.size : v === "dtor" ? r.dtor_pair : r.embedded.length > 0}],
    text: r => r.class + " " + r.win_vtable + " " + r.ps4_vtable + " " + r.ns,
    view: rows => { const box = el("div"); rows.forEach(r => box.append(classCard(r))); return box; }})));
mount.append(cs);

// ---------- architecture ----------
const ac = sub("ps4-architecture", "Architecture and discoveries", "", "Curated static findings. Each carries separate confidences for the PS4 identity, the Windows equivalence and runtime behaviour; runtime behaviour is not verified by this workstream.");
const dg = ar.diagram;
const flow = el("div", "flow");
flow.setAttribute("role", "img");
flow.setAttribute("aria-label", "Match frame pipeline: " + dg.pipeline.map(x => x.title).join(", then "));
dg.pipeline.forEach((x, i) => { if (i) flow.append(el("span", "flow-arrow", "→")); flow.append(el("div", "flow-box" + (x.provisional ? " provisional" : ""), null, el("b", null, x.title), el("small", null, x.text))); });
ac.append(panel("Match frame pipeline (static reading)", flow, el("p", "muted", dg.pipeline_note)));
const own = el("div", "own");
dg.bindings.forEach(x => own.append(el("div", "own-row", null, el("span", "mono", x.offset), el("span", null, x.text))));
ac.append(panel("Match object bindings", own, el("p", "muted", dg.bindings_note)));
const topics = [...new Set(ar.findings.map(f => f.topic))].sort();
const conf = v => tag(v || "n/a", v === "confirmed" ? "complete" : v === "probable" ? "active" : v === "guess" ? "approximate" : "");
ac.append(panel("Findings", explorer({rows: ar.findings, noun: "findings", placeholder: "Search findings, addresses or classes", pageSize: 10,
  filters: [{label: "Topic", options: [["all", "All topics"], ...topics.map(t => [t, t])], test: (f, v) => f.topic === v},
            {label: "Static chain", options: [["all", "Complete or partial"], ["complete", "complete"], ["partial", "partial"]], test: (f, v) => f.static_chain === v}],
  text: f => Object.values(f).join(" "),
  view: rows => { const box = el("div"); rows.forEach(f => box.append(el("article", "finding", null,
    el("div", "line", null, el("b", null, f.id + " · " + f.topic + " · " + f.platform), el("span", null, null, el("small", "muted", "PS4 "), conf(f.ps4_identity), el("small", "muted", " Windows "), conf(f.win_equivalence), el("small", "muted", " runtime "), conf(f.behaviour))),
    el("p", null, f.claim), el("p", "muted mono", (f.addresses || "") + " · static chain " + f.static_chain)))); return box; }})));
ac.append(panel("Indirect calls", el("p", "muted", "Virtual calls whose targets were traced (resolved) or remain open."),
  table(["Site", "Object", "Slot", "Candidates", "Status"], ar.unresolved_calls.map(u => [u.site, u.object_source, u.slot, u.candidates, tag(u.status, u.status === "open" ? "approximate" : "complete")]))));
if (ar.reviewed_classes.length) ac.append(panel("Classes identified by reading", table(["PS4 vtable", "Windows vtable", "Class", "Confidence", "Evidence"], ar.reviewed_classes.map(r => [r.ps4_vtable, r.win_vtable, r.class, conf(r.confidence), r.evidence]))));
ac.append(el("div", "two", null,
  panel("Listener registrations", el("p", null, n(ar.listeners.registrations) + " registrations, " + n(ar.listeners.callbacks) + " callbacks resolved to vtable slots; " + n(ar.entity_family) + " vtables in the match-entity class family."),
    el("p", "muted", "Named listeners: " + ar.listeners.listener_names.join(", "))),
  panel("Match-engine seed areas", el("p", "muted", "Exploratory index: seeds from concrete evidence (strings, constants, pad imports), grown two call levels; membership is capped at 400 per area. An area's name is a hypothesis, not a confirmed system."),
    table(["Area", "Seeds", "Members"], ar.areas.map(a => [a[0], n(a[2]), n(a[1])])))));
mount.append(ac);

// ---------- benchmarks ----------
const bm = sub("ps4-benchmarks", "Benchmarks and validation", "", "Frozen truth sets, fixed before the tools they score were tuned. Tune and held-out splits are fixed by name hash; held-out numbers were never used to choose settings.");
bm.append(el("div", "callout", null, el("b", null, "Leakage warning. "), el("span", null, be.leakage_warning)));
const ev = be.evaluation;
if (ev) {
  const comp = ev.composition;
  const cov = (s, a, ok) => s ? n(s[a] || 0) + " / " + n(s.n) + " (" + pc(s[a] || 0, s.n) + "), " + n(s[ok] || 0) + " correct" : "n/a";
  const b4 = ev.b4, br = ev.br_votes;
  bm.append(el("div", "three", null,
    panel("BR v1 · RTTI classes", el("p", null, n(comp.br.positives) + " class identities (" + Object.entries(comp.br.strata).map(([k, v]) => n(v) + " " + k).join(", ") + "), " + n(comp.br.negatives) + " Windows-only negatives."),
      table(["Split", "Vote family alone: answered, correct"], ["tune", "heldout"].map(s => [s, cov(br[s].strata.all, "anss", "oks")])),
      el("p", "muted", "Strict false positives: " + n(br.all.negatives["strict/ans"] || 0) + " of " + n(br.all.negatives["strict/n"]) + ". Platform analogues (render backend): " + n(br.all.negatives["analogue/ans"] || 0) + " strong, " + n(br.all.negatives["analogue/cand"] || 0) + " candidate — reported apart, not exact equivalents.")),
    panel("B4 v1 · functions", el("p", null, n(comp.b4.pairs) + " function pairs from virtual-slot correspondence (" + Object.entries(comp.b4.splits).map(([k, v]) => n(v) + " " + k).join(", ") + "); negatives " + Object.entries(comp.b4.negatives).map(([k, v]) => n(v) + " " + k).join(", ") + "."),
      table(["Split", "Accepted", "String-free", "Top-5"], ["tune", "heldout"].map(s => { const x = b4[s].all; return [s, cov(x, "acc", "acc_ok"), cov(x, "ns", "ns_ok"), n(x.top5) + " / " + n(x.n)]; })),
      el("p", "muted", "Strict false positives: " + n(b4.all.negatives["strict/accepted"] || 0) + " of " + n(b4.all.negatives["strict/n"]) + ". Render-backend analogues answered: " + n(b4.all.negatives["analogue/accepted"] || 0) + " (role analogues on PS4, not the same function).")),
    panel("REL v1 · relocated Windows functions", el("p", null, n(comp.rel.pairs) + " pairs: " + Object.entries(comp.rel.truth).map(([k, v]) => n(v) + " " + k).join(", ") + "."),
      table(["Stratum", "Accepted", "String-free"], ["all", "slot", "string"].filter(k => ev.rel[k]).map(k => [k, cov(ev.rel[k], "acc", "acc_ok"), cov(ev.rel[k], "ns", "ns_ok")])),
      el("p", "muted", "String truth uses the same evidence as the string-anchor matcher family; only the slot pairs are independent (small sample)."))));
  bm.append(el("p", "muted", "Evaluation mode: " + ev.mode + " · scored " + ev.ts + "."));
}
bm.append(panel("Baseline versus later stages", table(["Benchmark", "Measurement", "Accepted / coverage", "Precision", "String-free"], be.history.map(x => [x.bench, x.label, x.accepted, x.precision, x.string_free])),
  el("p", "muted", "Historical figures were measured on earlier states of the reference (see the history below)."),
  (() => {
    const series = be.b4_heldout_series.map(x => [x.label, x.accepted_pct, x.string_free_pct]);
    const now = ev && ev.b4.heldout.all;
    if (now) series.push(["Current reference (evaluation mode)", +(100 * (now.acc || 0) / now.n).toFixed(1), +(100 * (now.ns || 0) / now.n).toFixed(1)]);
    const box = el("div", "two");
    box.append(el("div", null, null, el("h3", null, "B4 held-out accepted coverage, %"), bars(series.map(r => [r[0], r[1]]), {label: "B4 held-out accepted coverage, percent"})),
      el("div", null, null, el("h3", null, "B4 held-out string-free coverage, %"), bars(series.map(r => [r[0], r[2]]), {label: "B4 held-out string-free coverage, percent"})));
    return box;
  })()));
const sv = be.structure_validation, chk = sv.checks || {}, xp = sv.cross_platform_fields;
bm.append(panel("Structure validation", table(["Check", "Result"], [
  ["Field extent within object size", n(chk["extent_le_size=True"]) + " pass, " + n(chk["extent_le_size=False"] || 0) + " fail (" + n(chk["extent_le_size=None"]) + " not decidable)"],
  ["Base size within derived size", n(chk["base_le_size=True"]) + " pass, " + n(chk["base_le_size=False"] || 0) + " fail"],
  ["Polymorphic Windows bases at the same PS4 offset", n(chk["base_vs_win=agree"] || 0) + " agree, " + n(chk["base_vs_win=missing"] || 0) + " missing"],
  ["Same field accessed by the paired Windows function", xp ? n(xp.paired_hits) + " / " + n(xp.accesses) + " (" + pc(xp.paired_hits, xp.accesses) + ") vs control " + pc(xp.control_hits, xp.accesses) + " · " + n(xp.pairs) + " pairs" : "n/a"]]),
  el("p", "muted", "Small samples: the cross-platform field check covers few pairs and is a lower bound (Windows accesses through other registers are missed).")));
mount.append(bm);

// ---------- in practice ----------
if (d.practice) {
  const pr = sub("ps4-practice", "In practice", "", "How the reference is used by the reconstruction, and what it cannot establish.");
  pr.append(panel("Searchable reference (" + d.practice.query_tool.name + ")", el("p", null, d.practice.query_tool.text)));
  const ex = el("div");
  d.practice.examples.forEach(x => ex.append(el("article", "event", null, el("time", null, x.date), el("h3", null, x.title), el("p", null, x.text))));
  pr.append(panel("Examples from the reconstruction", ex));
  pr.append(panel("Limitations", el("ul", null, null, ...d.practice.limitations.map(x => el("li", null, x)))));
  mount.append(pr);
}

// ---------- history ----------
const hi = sub("ps4-history", "Enrichment history", "", "Completed stages, why each stopped, and what it gives the reconstruction. Commit references are to the private research repository.");
const tl = el("div");
h.stages.forEach(s => tl.append(el("article", "event", null, el("time", null, s.date + " · " + s.id), el("h3", null, s.title),
  el("p", null, s.objective), el("p", null, s.result), el("p", "muted", "Decision: " + s.decision), el("p", "muted", "For the reconstruction: " + s.benefit),
  el("p", "muted mono", "Commits " + s.commits.join(", ") + " · " + s.ref))));
hi.append(tl, panel("Integration milestones", table(["Date", "Milestone", "Commit"], h.integrations.map(i => [i.date, i.text, i.commit]))));
hi.append(panel("Deliberately not published", el("ul", null, null, ...d.exclusions.map(x => el("li", null, x))),
  el("p", "muted", "Pseudocode and detailed evidence stay in the local query tool. Source " + d.source_commit + ".")));
mount.append(hi);
})();
