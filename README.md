# PES 2021 research dashboard

This is a **static** GitHub Pages site. The visual interface is intentionally framework-free and loads the generated `summary.json` and `data.json`.

## Development

```sh
python3 -m http.server 8000
node scripts/validate.mjs
```

Open `http://localhost:8000/` in a browser. No build step is required.

## Data contract

- `summary.json`: milestone progress, subsystem records (implemented, verified, remaining, blocked, next, evidence kinds, review date), verification (latest verified master commit, baseline, tests run, failed and skipped, recent gates, fresh-career audit), evidence kinds, recorded checks with kind and date, roadmap, changelog, counts, freshness (publication, editorial review, verification) and review flags. Generated in the private project by `docs/build_data.py` from its progress registry and gate record; no percentages of game completion.
- `data.json`: published function, port, data-seed and research-finding records.
- `index.html`: retains the generator-managed `<!--SUMMARY-->` / `<!--/SUMMARY-->` embedded JSON block for the existing snapshot-publishing workflow. Its JSON must be identical to `summary.json`.
- `dashboard.js`: summaries, segmented estimate bars and reference checks.
- `research.js`: maps published function records to a clickable status matrix; searches, filters and paginates the wider research database.
- `dashboard.css`: shared design tokens and responsive layout.
- `ps4-eboot.json`: generated PS4 reference-enrichment export (counts, statuses, confidences, addresses, Windows RTTI class names, accepted function pairs, class layouts as offsets and widths, curated findings, benchmark results, stage history). Produced in the private project by `src/tools/enrich/dashboard_export.py` from the enrichment reference and copied here by the publishing workflow. It contains no pseudocode, disassembly, binary content or file paths; the generator and `scripts/validate.mjs` both reject path and pseudocode markers.
- `ps4.js`: the **PS4 Eboot Analysis** section (overview, cross-platform matching, classes and structures, architecture, benchmarks, history). Its figures describe the PS4 research reference, not reconstruction progress or fidelity, and are kept apart from the sections above.

**Interpretation:** a named address is not a reconstructed implementation. `ports[].fidelity === "exact"` is a classification in the published inventory and does not, by itself, prove independent differential verification. The research function map is a **published subset**, not percentage coverage of the executable. Subsystem categories are heuristic and inferred from names or implementation paths. In the PS4 section, `candidate` matches and class mappings are not identities, automatic and reviewed identities are shown apart, and benchmark figures are evaluation-mode scores (the directly scored reference is leakage-inflated). Progress percentages in `summary.json` are explicitly estimates, not measured coverage.

## Publishing

The existing GitHub Pages deployment runs `node scripts/validate.mjs` before uploading the site. A separate PR check runs the same validator. Data updates should update both the summary file and its embedded copy. The dashboard contains no externally hosted fonts, JS libraries or trackers.
