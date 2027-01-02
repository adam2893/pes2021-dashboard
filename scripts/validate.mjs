// Dependency-free predeployment validation for the static dashboard.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";
import { validateWorkstreams } from "./validate-workstreams.mjs";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const html = read("index.html");
const summary = JSON.parse(read("summary.json"));
const data = JSON.parse(read("data.json"));
const marker = '<script type="application/json" id="summary-data">';
const begin = html.indexOf(marker), finish = html.indexOf("</script>", begin + marker.length);
assert(begin >= 0 && finish > begin, "Embedded summary missing");
assert.deepEqual(JSON.parse(html.slice(begin + marker.length, finish)), summary,
  "Inline summary and summary.json differ; publish both together");
for (const id of ["overview","roadmap","master-league","verification","research","ps4-eboot","changelog","gallery","external","error","footer","freshness"]) {
  assert(html.includes('id="' + id + '"'), "Missing dashboard mount: " + id);
}
for (const path of ["dashboard.js","research.js","ps4.js","external.js","navigation.js"]) new vm.Script(read(path), {filename:path});
assert(Array.isArray(summary.areas) && Array.isArray(summary.checks?.items), "Invalid summary shape");
assert(summary.verification?.recent && summary.freshness, "summary.json must use the registry v2 shape (docs/build_data.py)");
{
  for (const a of summary.areas) assert(a.implemented && a.next && a.reviewed_at && Array.isArray(a.verification),
    "Subsystem without implemented / next / review date: " + a.name);
  // Schema 3 (source schema since 2026-12-20): the statically supported, runtime-confirmed and uncertain parts are stated separately.
  for (const a of summary.areas) assert(a.verified !== undefined || (a.static && a.runtime && a.uncertainties),
    "Subsystem without static / runtime / uncertainties: " + a.name);
  assert(summary.roadmap.every(s => s.id && ["complete","active","partial","blocked","deferred","pending"].includes(s.status)),
    "Invalid roadmap stage");
  assert(summary.freshness?.published && summary.freshness?.editorial_reviewed_at, "Missing freshness record");
  const v = summary.verification;
  assert(v.verified_commit == null || (v.tests_total >= v.tests_failed + v.tests_skipped), "Inconsistent verification counts");
  assert(!JSON.stringify(summary).match(/0x[0-9A-Fa-f]|\/Users\/|\.sqlite\b/), "Summary contains an address or path");
}
assert(Array.isArray(data.functions) && Array.isArray(data.ports) && Array.isArray(data.findings),
  "Invalid research data shape");
assert(summary.counts?.port_rows_total === data.ports.length, "Port summary count differs from data.json");
const ps4 = JSON.parse(read("ps4-eboot.json"));
assert(ps4.schema === 1 && ps4.overview?.functions > 0 && Array.isArray(ps4.matching?.pairs) &&
  Array.isArray(ps4.classes?.records) && Array.isArray(ps4.architecture?.findings) && Array.isArray(ps4.history?.stages),
  "Invalid PS4 reference data shape");
assert(ps4.matching.pairs.every(p => ["project-pair","reviewed-anchor","string-anchor","auto-strong","vslot-strong"].includes(p[2])),
  "PS4 pair table must list accepted pairs only");
assert(!/\/Users\/|private-reference|\.sqlite\b|\*\(_[A-Z]+ \*\)|__fastcall/.test(read("ps4-eboot.json")),
  "PS4 data contains a path or pseudocode marker");
console.log("Dashboard validation passed: summary, DOM mounts, JavaScript syntax, research data and PS4 reference data.");
// External reference catalogue (published from 2026-12-20; optional until the first publication).
if (existsSync(new URL("../external-reference.json", import.meta.url))) {
  const ext = JSON.parse(read("external-reference.json"));
  assert(ext.schema === 1 && Array.isArray(ext.rows) && ext.rows.every(r => r.id && r.repo && r.kind && r.item !== undefined),
    "Invalid external reference catalogue shape");
  assert(!JSON.stringify(ext).match(/\/Users\/|\.sqlite\b|private-reference/), "External catalogue contains a private path");
}

for (const asset of ["assets/match-2d.webp", "assets/match-3d.webp", "assets/ui10-research.jpg"]) assert(existsSync(new URL("../" + asset, import.meta.url)), "Missing gallery asset: " + asset);

validateWorkstreams(summary, read("dashboard.js"));
