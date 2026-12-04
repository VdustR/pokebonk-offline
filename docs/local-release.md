# Local release procedure

Actions only reports upstream versions. A local macOS checkout owns acquisition,
validation, packaging and publication. The default command publishes all four
desktop archives and one signed APK, plus `release-info.json` and `SHA256SUMS.txt`.

## Prerequisites

- A full-history, clean checkout, Node 24.12+ or 26+, pnpm 10.33.2 and dependencies
  installed from the lockfile. Use `pnpm install --frozen-lockfile` when needed.
- macOS with `codesign`, `ditto`, `zip` and `tar`; at least 8 GiB free for staging.
- An existing JDK 17+ in `JAVA_HOME`, Android SDK in `ANDROID_HOME`, SDK platform
  36 and Build Tools 36.0.0. Signing remains ad hoc on Mac, not notarized.
- The original Android keystore in `POKEBONK_ANDROID_KEYSTORE`, with
  `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_PASSWORD` supplied by the existing
  project secret provider. The pinned certificate must match; do not create a
  replacement key. Existing project-owned dotenv storage can be supplied with
  Node's `--env-file` option without printing or copying its contents. For a
  configured fnox provider, use `fnox exec --redact --only ANDROID_KEYSTORE_PASSWORD,ANDROID_KEY_PASSWORD -- pnpm release:local`.
- `gh` authenticated to the intended personal account with repository release
  access. The command uses that existing authentication; it does not export a token.

## Prepare and publish

1. Review upstream input changes using [the resource boundary](resource-completeness.md).
   Check identity with `node scripts/check-upstream.ts`, then run
   `EXPECTED_BUILD=<reviewed-build> pnpm sync:upstream`. Use focused source/catalog checks before native tests. Prepare the candidate with
   `node --import ./test/no-upstream-network.ts scripts/prepare-game.ts build/game cache/upstream-candidate`
   and run `node scripts/verify-game.ts`. Promote the verified digest with
   `node scripts/promote-upstream.ts cache/upstream-candidate vendor/pokebonk <validated-digest>`.
2. Apply any required Changeset and commit the reviewed source. For a focused
   source-native check, run `pnpm build`, prepare/verify the candidate, then run
   `node e2e/electron.ts build/game --smoke`. This uses a disposable profile and
   checks the unlock counts and starts eight maps, including the four added
   with Season 5 and New Island Boss Rush.
   It does not establish full packaged acceptance. Use
   `pnpm release:local prepare` to validate a PR before integration. This creates
   local artifacts and a receipt; it never publishes.
3. Integrate the reviewed change and synchronize to the exact current main
   commit. Run `pnpm release:local`. It checks types, compiler probes and unit
   tests, prepares and verifies the committed offline payload, runs the short
   source-native smoke before cross-platform packaging, builds every package,
   and runs the packaged native Mac acceptance. Disposable saves
   exercise manual/autosave restart, recovery, settlement and corrupt-data handling.
   When integration preserves the exact prepared commit (a normal fast-forward),
   the command reuses that receipt after checking source identity and all artifact
   hashes. It does not rerun unchanged acceptance. A squash or other new commit
   needs newly prepared provenance. A concurrent main update stops publication.
4. The command compares the Android version code against the actual latest
   published APK. Full-history main commit counts produce monotonically increasing
   codes above the migration floor. Preserve main history; repeated or lower codes
   fail before publication.
5. After all checks succeed, the command rechecks main, source cleanliness and
   every artifact hash. It uploads a draft, verifies all seven GitHub asset digests,
   then publishes as Latest and reads the result back. Existing public assets are
   never overwritten. Interrupted draft publication can resume with
   `pnpm release:local publish` from the same source commit and local receipt.

Release discovery uses GitHub's authenticated, paginated release collection,
which includes drafts. The [tag lookup endpoint](https://docs.github.com/en/rest/releases/releases#get-a-release-by-tag-name)
only returns published releases, so it cannot verify or resume an unpublished
upload. API and malformed-response errors remain failures, not missing releases.

Artifacts live in `release/<tag>-<commit-prefix>/`; the acceptance receipt,
Android verification and publication readback live under the corresponding
`cache/local-release/` directory. A failed preparation retains its evidence. Resume the same command after diagnosing
its failed stage; do not move or delete a valid journal merely to rerun everything.
The final receipt is written only after complete acceptance. A new source commit
needs new provenance and a new prepared artifact set.

## Stage recovery and diagnostics

`stages.json` in the source-specific work directory records successful stage
products, SHA-256 hashes and execution/reuse/failure timings. Preparation is bound
to the exact commit, source digest, Android version code, host, Node/pnpm and
installed compiler/Electron/packager/Playwright versions, plus the selected JDK,
Android SDK/platform and signing keystore identity. Passwords are never recorded.
These are local trusted-workspace checkpoints, not transferable cross-commit proofs.

The order is source checks, offline payload, native smoke, four desktop packages,
signed Android APK, complete packaged native acceptance, then release metadata.
On resumption, product bytes are checked before reuse. A missing or changed product
reruns its stage and every later stage. A changed preparation identity invalidates
all stages and retains the old journal as history. An incomplete stage has no
success record and runs again. Partial directories with no journal, malformed
journals, unexpected release filenames and unavailable inputs remain explicit
failures. Do not fabricate a receipt or use a partial journal to publish.

A single-writer lock at `cache/local-release/prepare.lock` protects the checkout's shared build directories across all source commits. A live or foreign
owner is refused. An exited same-host owner can be recovered using its uniquely
named owner file. An incomplete lock requires checking its owner before manual
cleanup. Keep other worktrees and shared SDK/package caches intact.

`[stage] started/passed/reused/failed` output includes elapsed milliseconds.
A late native failure can therefore retry without rebuilding unchanged desktop
archives or re-signing the APK. Complete receipts additionally verify all seven
artifact hashes before reuse; publication still checks exact main, signing/version
policy, provenance and public digests. `publish` resumes only a complete receipt.

Native UI/gameplay checks record bounded focus, keyboard, visibility, pointer-lock and run-state
events through context-level initialization, including across reloads. Failures
retain `events.json` and a Playwright trace under a uniquely named `evidence/native-*`
directory; traces from successful contexts are discarded. Tracing stops before
creating save-test data. Save/restart checks keep their original write-to-close
sequence and storage/cold-profile failure diagnostics. Unexpected fresh-run
pauses report the run state immediately instead of consuming the entire startup
timeout. Tests never automatically resume an unexpected pause.

For runner changes, start with `node --test test/release-stages.test.ts` and
`pnpm build && node e2e/diagnostics-repro.ts`. The latter uses a tiny disposable
Electron fixture to check normal readiness, pause reporting, a deliberate missing
resource and event collection across reload. Then use the real source smoke and
one complete committed-source preparation for the affected native release path.
Keep full acceptance and publication/device readbacks separate from these fixtures.

The packaged Mac test uses the package's embedded game and a disposable profile.
Windows, Linux, Intel Mac when it is not the host, and physical Android behavior
are not established by this run. Their package identities are verified; APK
signing, version code and absence of the Internet permission are checked.
Broader native controls remain available for changes affecting those boundaries.

## Bounded failure handling

A passing local release check permits publication. A historical, unreproduced
failure is recorded with available evidence; unknown cause alone is not a
release blocker and does not justify a speculative production patch.

For an anomaly without a current reproduction, allow at most two focused
experiments or 30 minutes of additional investigation, whichever comes first.
This is a work budget, not proof that a defect cannot recur. Count all model
switches, hypotheses, batches and waits toward the same budget. Each experiment
must change a named implementation or delivery decision; unchanged full-suite
retries are not an investigation plan.

At the limit, stop and choose a disposition: repair a supported defect, defer
the unreproduced observation, or request a concrete decision for credible material
harm. Reopen only for a matching new failure or concrete new evidence. A current
reproducible failure, signature mismatch, incomplete package or corrupted payload
still prevents publication, even before its root cause is known.

## Install and recover

Install only the verified public archive. Before replacing the user's app,
save and quit normally, take a cold profile backup outside the worktree, retain
the previous app, and verify that replacement leaves the profile bytes unchanged
before first launch. Confirm the new version and existing saved run without
resuming or discarding it. Publication and installation are separate acceptance
steps; a built ZIP alone completes neither.
