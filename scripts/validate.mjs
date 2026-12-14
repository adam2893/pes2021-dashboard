// Dependency-free predeployment validation for the static dashboard.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const html = read("index.html");
const summary = JSON.parse(read("summary.json"));
const data = JSON.parse(read("data.json"));
const marker = '<script type="application/json" id="summary-data">';
const begin = html.indexOf(marker), finish = html.indexOf("</script>", begin + marker.length);
assert(begin >= 0 && finish > begin, "Embedded summary missing");
assert.deepEqual(JSON.parse(html.slice(begin + marker.length, finish)), summary,
  "Inline summary and summary.json differ; publish both together");
for (const id of ["overview","roadmap","master-league","verification","research","ps4-eboot","changelog","error","footer","freshness"]) {
  assert(html.includes('id="' + id + '"'), "Missing dashboard mount: " + id);
}
for (const path of ["dashboard.js","research.js","ps4.js"]) new vm.Script(read(path), {filename:path});
assert(Array.isArray(summary.areas) && Array.isArray(summary.checks?.items), "Invalid summary shape");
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
