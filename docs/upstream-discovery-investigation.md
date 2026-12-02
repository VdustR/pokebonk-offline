# Upstream discovery bound investigation

## December 2 startup import ordering

The [December reporter investigation](https://github.com/VdustR/pokebonk-offline/issues/59)
reproduced the 48-module rejection on HTML build `mx4gr24k` (SHA-256
`28b53b6300fa749f013764161dca793c5e443efd84872fa43510ec7bdcb3c092`). Its entry declares 20 dynamic loaders
before a top-level expression that imports the application. The previous search
visited all 20 loaders before entering the application and exhausted the shared
budget before finding its build mapping.

Within each module, the reporter now searches dynamic imports in top-level
expression statements before those in other statements. Both groups follow
static dependencies. This ordering is a search heuristic. It does not predict
which callbacks run. All imports remain eligible within the same budget.

The updated reporter found the exact mapping to 0.10.51 at module 31.
Both live reads returned identical HTML bytes and matching digests for all
28 shared modules. Two metadata-only replays reproduced the rejection at 48
and the match at 31. The [December 1 Actions run](https://github.com/VdustR/pokebonk-offline/actions/runs/46710612551)
did not retain its build identity, so its graph cannot be compared.

## November 27 bounded traversal repair

The current [discovery defect](https://github.com/VdustR/pokebonk-offline/issues/55)
is reproducible on build **mwy9li0u**, version **0.10.37**. Unlike the November 21
recovery below, this observation supports a traversal change. Discovery now
drains queued static dependencies before visiting another dynamic import. Both
queues retain the same global `seen` set, 48-module cap, same-origin asset path
validation, response size checks and error propagation. Dynamic imports remain
eligible when the static queue is empty; no filename is guessed or excluded.

On November 27, 2026, the unchanged-source probe ran from 02:19:26 to 02:19:44
UTC (10:19:26–10:19:44 Asia/Taipei), using Node 26.13.1 on macOS arm64 and
[main source](https://github.com/VdustR/pokebonk-offline/commit/4b11cc28133c53d7ec45070c090e75ac9f7e74ae).
It recorded raw response byte counts/hashes, HTML roots and parsed static/dynamic
import edges without saving or executing upstream game sources. It failed after
48 JavaScript modules and 21,393,442 response bytes including HTML. The HTML
SHA-256 was `abeff470e522911a283e51e93e57cfe8e2ccb839a23d1e11244c09d8b195cb4d`.

The boot entry queues 20 locale modules before the application entry. The
application's static imports now lead through menus/services to
`news-D27crYXi-mwy9li0u.js`; its own queued lazy imports precede that deeper
static dependency in the original FIFO traversal. The pending queue places the
news module after the 49th unique URL, outside the existing budget.
A static-priority probe reached its exact HTML-build mapping at module 45,
reading 21,498,951 bytes. HTML and all 44 shared module hashes matched between
observations. The news module SHA-256 was
`399b240ec029f2c0c76f7ac178ed98b86893124bb2d8844845f073d8a758ea70`.

This is a bounded search strategy, not JavaScript execution order. [Static
imports denote eager dependencies; dynamic imports can load conditionally or
on demand](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import).
Prioritizing the static closure avoids spending the remaining search budget on
lazy branches before metadata already reachable through that closure. Raising
the cap would enlarge the network budget; selecting a news filename would
introduce a build-specific assumption. Neither is needed for this repair.

The synthetic regression makes the original traversal exhaust its budget before
a nested static mapping. A separate test keeps dynamic fallback working across
static/dynamic duplicates and cycles; mixed static/dynamic chains must still
reject before request 49. Existing 48th-node, size, unsupported-URL, HTTP and
mapping ambiguity cases remain required. A replay built only from retained
import/mapping metadata produced original failure, repaired success, reverted
failure and repaired success again (48 / 45 / 48 / 45 fetched modules).
The rerun below uses the repaired production function and reports the current
visited prefix; upstream drift can change its result.

The [November 26 failed check](https://github.com/VdustR/pokebonk-offline/actions/runs/45797474192)
used the same source revision, but did not record its HTML build or graph. Its
historical cause remains unknown; current recovery does not establish that
cause. The [update tracker](https://github.com/VdustR/pokebonk-offline/issues/54)
remains an unaccepted game-update record. This repair does not capture or accept
an upstream snapshot, publish binaries, install devices or change vendor bytes.
Arbitrary future graphs can still exceed the unchanged bound and fail visibly.

## November 21 disposition and scope

The [November 20 version check](https://github.com/VdustR/pokebonk-offline/actions/runs/44708452663) failed at the existing 48-module discovery bound. The [November 21 check](https://github.com/VdustR/pokebonk-offline/actions/runs/44886369586) succeeded on the same [main source revision](https://github.com/VdustR/pokebonk-offline/commit/98e42caa9e9fa488cf39272d32a5b55b8c36d5e9), detecting upstream **0.10.19**, build **mwpmhsgg**. Discovery has currently recovered without a source change. The historical graph and the cause of its different traversal remain unverified.

This investigation preserves production behavior and its limits. It adds deterministic boundary tests and rerun instructions. It does not claim to repair the historical failure. It does not capture, accept, promote or publish an upstream snapshot. The [open update tracker](https://github.com/VdustR/pokebonk-offline/issues/50) still represents an unaccepted upstream update; its body and comments were read during investigation, and there were no comments or competing open PRs at the initial check.

## Observed evidence

The failed run, created November 20 at 09:10:23 UTC, threw `Upstream module graph exceeded limit`. The code increments the unique URL count and rejects before requesting the 49th module. The logs do not identify the HTML build, discovered URLs, or version module position. A larger legitimate graph, changed import ordering, or inconsistent upstream responses cannot be distinguished from those logs. Increasing the bound would be speculative.

A read-only live probe completed November 21 at 10:35:01 UTC (18:35:01 Asia/Taipei), using the unchanged `discoverUpstream` and `requestUpstream`. It read HTML plus **28 JavaScript modules** before finding the HTML build mapping. This is the visited prefix through the first match, not the complete upstream graph. A second probe parsed the same visited prefix and recorded dependency metadata without executing or saving upstream sources.

| Observed node | Relevant imports | SHA-256 of UTF-8 source |
| --- | --- | --- |
| HTML | Five JS roots: boot main, modulepreload polyfill, i18n, gfx, preload helper | `f53f2f9feb2450f849e3cc470d4ef2904e6f68fee55713ff116d7fadb3626ba4` |
| `/assets/main-DFRWp3BU-mwpmhsgg.js` | Four static imports; 20 locale dynamic imports followed by the game main dynamic import | `e338e09eb4b5217365d423b4c61ab1cfb4c4bc846e83a32271093cc883ad14e3` |
| `/assets/main-C2tzcbD2-mwpmhsgg.js` | Static imports include moves, i18n, gfx, preload helper and news | `8171fc297c1f44a2267f5a88e7577f98cd71f7f9bf19a77fc3881db19ac9515b` |
| `/assets/news-CwBiLp16-mwpmhsgg.js` | Contains the matching `{version: '0.10.19', build: 'mwpmhsgg'}` mapping | `e668bb612933b07afb870ef809751c3d5a5acdf4aae66986bed1a10d1189145f` |

The original probe decoded each response with `response.text()` and measured and hashed that source re-encoded as UTF-8. The visited sources totaled 15.8 MiB (16,584,471 UTF-8 bytes); each source stayed below the existing 4 MiB limit. These measurements describe decoded source, not a retained raw HTTP payload. The rerun below instead measures the response body bytes directly. This observation does not establish yesterday's build or graph. The current news module also lists older builds, but that does not establish which one the failed run served.

## Design and acceptance

The invariant is bounded discovery of a literal version mapping for the exact HTML build, without executing downloaded JavaScript. Keep the existing 48 unique-module limit, same-origin asset URL validation, per-response size checks, duplicate suppression, and visible failure propagation.

| Option | Decision |
| --- | --- |
| Increase the limit | Rejected: no retained historical graph establishes an appropriate replacement bound. |
| Prioritize filenames or change graph traversal | Rejected: current discovery succeeds; a naming or ordering heuristic has no demonstrated historical repair. |
| Preserve behavior and verify the boundary | Selected: records current recovery and protects success at 48, rejection before fetching 49, cycle handling and size rejection. |

One delivery unit contains this evidence and `test/upstream-version.test.ts`; splitting would separate the test premise from its evidence. Independent design review supported this scope before editing. Initial confirmation checkpoint: no unresolved design decision, new dependency, production behavior change, or required human decision. Historical causality is explicitly an evidence limit. Final integration must still verify tests, independent diff review, complete feedback, current main/head and the same scope.

## Rerun

Use the repository's pinned pnpm and supported Node version, then install the lockfile with scripts disabled. The deterministic tests make no network requests and contain synthetic modules, not copied upstream assets:

```sh
pnpm install --frozen-lockfile --ignore-scripts
node --test test/upstream-version.test.ts test/release.test.ts
pnpm test
pnpm typecheck
pnpm test:types
```

The boundary suite checks the 48th-module success and 49th-module pre-request rejection separately. It also checks duplicate roots, static/dynamic import cycles, exhaustion without a matching HTML build, and oversized responses with and without advertised lengths. Existing release tests check unsupported URLs, HTTP failures and ambiguous/malformed mappings. Isolated mutation trials must reject both an off-by-one lower cap and a cap that permits a 49th request; these trials validate test protection, not a historical fix.

For a current read-only observation that reports visited URLs and response metadata without saving game files or editing the tracker:

```sh
node --input-type=module <<'JS'
import {createHash} from 'node:crypto';
import {discoverUpstream} from './scripts/upstream-version.ts';
import {requestUpstream} from './scripts/upstream-request.ts';
const requests=[];
try {
  const result=await discoverUpstream(async url=>{
    const response=await requestUpstream(url);
    const bytes=await response.arrayBuffer();
    requests.push({url,status:response.status,bytes:bytes.byteLength,
      sha256:createHash('sha256').update(new Uint8Array(bytes)).digest('hex')});
    return new Response(bytes,{status:response.status,headers:response.headers});
  });
  console.log(JSON.stringify({observedAt:new Date().toISOString(),result,requests},null,2));
} catch(error) {
  console.error(JSON.stringify({observedAt:new Date().toISOString(),error:String(error),requests},null,2));
  process.exitCode=1;
}
JS
```

Future upstream changes can alter the observation. If the bound failure returns, retain the HTML build and dependency URL/hash metadata before proposing a traversal or bound change; do not promote the fetched responses as a snapshot. Repository maintainer VdustR owns reassessment through the existing daily check and update tracker. A newly failing run with this metadata is the reopening condition. There is no new monitor or automatic asset acquisition.

## Verification results

The focused discovery/release suite passed 15/15, including an independent reviewer rerun. Isolated copies with caps 48, 47, 49 and restored 48 produced pass, fail, fail and pass respectively. Production source was never modified. Type checking passed for 109 maintained inputs, and all 60 compiler probes passed.

The full `pnpm test` run passed 116/117 tests. Its offline-build test stopped at the pre-existing pending Changeset release guard. The same `offlineVersion()` call fails in unchanged main because `.changeset/draft-release-discovery.md` is pending. The [merged publisher-tooling change](https://github.com/VdustR/pokebonk-offline/pull/49), including its discussion, explicitly leaves that Changeset for the next normal packaging cycle; it did not require rebuilding unchanged binaries. This investigation preserves that guard and pending file. The full suite is therefore not reported as green, and packaging remains held until the normal versioning step. This baseline limitation does not affect discovery or the docs/tests delivery.

## Release boundary

The only Actions workflow runs the version reporter on schedule or manual dispatch on main. Pushes and PRs have no configured CI or deployment workflow. Tests and type checks therefore run locally and their current-head results must be recorded in the PR. Branch protection and rulesets were absent at initial inspection; final integration must recheck them.

The [Changesets policy](../.changeset/README.md) exempts documentation-only and test-only changes from an offline version bump. The [local release procedure](local-release.md) publishes native apps after separate resource review and packaging. This unit changes no packaged source or accepted game data, so its delivery endpoint is a reviewed merge to main with source readback; no native release is needed.
