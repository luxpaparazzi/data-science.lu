# Website changes for Data Atlas v228

The standalone reader opens from the ZIP’s root `index.html`. This folder contains the additional website source files requested for v228. The rest of the ZIP retains the Atlas directory structure.

## Apply to the website

1. Install the Atlas files in the website’s existing `assets/data_atlas/` location. Leave this `website-changes/` folder outside the public assets.
2. Merge the `assets/`, `atlas/`, `demos/`, `de/` and `fr/` folders here into the **website source root** at the same paths. Preserve any subsequent site edits. Use the four Quarto templates and the host script together.
3. Rebuild the website with the existing Quarto process. Refresh cached host pages and the host script together. The site’s publication step copies `Demo-Luxembourg-Population/share-demo.mjs` to `/assets/population-share-demo.js`.

## What changed

- `atlas/atlas-benchmark_test.ts` discovers every catalogue entry with a benchmark link and verifies its rendered link, label, viewer URL and viewer file. The current six entries exclude Measure Additivity.
- `atlas/atlas-static-render_test.ts` checks the supplied context or “These examples use other inputs.” alongside the closed disclosure. The ordering and example checks remain in place.
- `assets/population-demo.js` starts the iframe once, with the current query string and fragment. The four demo templates leave the initial address in `data-src`, preventing a premature browser request. Method navigation accepts both fragment links and links expanded to the same document. The study pages are unchanged.
- `atlas/population-demo_test.js` checks every template and counts initial source assignments for the default address and two links with settings, including a second execution of the host script.

## Repeat the checks

Run these tests from the website source root after placing v228 in the existing asset directory.

```sh
node --test atlas/population-demo_test.js
deno test --allow-read atlas/atlas-benchmark_test.ts atlas/atlas-static-render_test.ts
deno test --allow-read --filter '/embedded demo resizes|demo runs each editable|live notebook is opened/' _translations/build-notebooks_test.ts
```

All 7 Node tests and all 11 selected Deno tests passed locally. The two original failing assertions reproduced against v227 before the edits.

The local Chromium check used the iframe and script from each English demo template with the packaged reports and the website’s supporting assets. It intercepted the sharing menu locally, reopened the resulting public view path and checked the restored controls. No posts were sent. The site was not deployed.

For each of `/demos/luxembourg-population/` and `/demos/luxembourg-population-ds-ml/`, open `?focusPlace=0204#compare-js` and refresh twice. Then check each of the following fragments with `?lens=density&focusPlace=0204&focusYear=2025` and again for 2026.

| Method | Fragment |
| --- | --- |
| JavaScript | `#compare-js` |
| Parquet | `#compare-parquet` |
| SQL exploration | `#explore` |
| Saved notebook | `#analyse` |
| Published report | `#present` |

For each method, open the direct link, refresh it, share the view, reopen the link, change methods, share again and reopen. Check desktop links and the phone selector. Each visit should request the outer demo document once with the complete query. The fragment must be present on the first frame navigation. Loading a new report inside that document is expected. Check Esch-sur-Alzette, the density measure and the year. Across both runs, 92 visits, 20 switches and 40 shared-link reopenings passed. The reopenings are included in the visit count.
