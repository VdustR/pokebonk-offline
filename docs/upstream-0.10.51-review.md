# Upstream 0.10.51 resource and adapter review

Observed December 3, 2026 (Asia/Taipei): the official game reports 0.10.51,
build `mx4gr24k`. The accepted comparison input is 0.10.30, build `mwurkthy`.
The [update tracker](https://github.com/VdustR/pokebonk-offline/issues/54)
reports the available build; version detection remains separate from snapshot
acceptance.

## Source ownership and adapter updates

Upstream 0.10.51 expands the modular graph to 75 JavaScript modules, adding
Versus, Versus Pass, Training, Relay, and Build Plan/Share modules while
re-partitioning three existing owners:

- **League roster and mythic appearances** moved from `assets-*.js` to
  `math-*.js`. `inspectModularGame` now locates both owners across the module
  graph rather than assuming `config`, and `verifyGame` / `inspectModularAssets`
  receive the mythic catalog from its actual owner.
- **Backend factory and `season()`** moved from `main-*.js` to
  `services-*.js`. `inspectModularGame`, `patchModularGame`, and
  `prepare-game.ts` now patch the backend factory, inject
  `./offline-backend.js`, and apply `patchLiveRunAlias` on the actual backend
  module owner while keeping `patchOfflineStorageError` on `main`.
- **Lexical icon call resolution:** `versus-*.js` declares a local shadowed
  helper `m(c+1)` with the same minified identifier as an imported icon helper.
  `inspectModularIcons` now matches calls against ESLint scope references to
  the imported/declared icon binding rather than identifier spelling, while
  still rejecting unknown dynamic prefixes on real icon-function calls.

All 17 `data/*.json` catalogs are byte-identical to 0.10.30. Roster (138),
lab (25), shop items (75), biomes (14), achievements (438), medal ranks (4),
and event declarations (3) remain intact.

## Resource domains

Comparing the version table and all 127 dynamic asset/data URL factory calls
across the 75 modules identified the following new resource families:

- **Versus UI (`assets/ui/versus/`):** `emblem.png`, `pass.png`, six intro
  slides (`intro-1.jpg`–`intro-6.jpg`), ten rank emblems (`rank-*.png` from
  the nine-tier rank list plus `campeon`), and twenty tactics icons
  (`tac-*.png` across main, minor, and fragment tactics).
- **Versus Pass cosmetics and live layers:** 17 `vp-*` avatars, 12 `vp-*`
  frames, 6 `vp-*` banners, three live banner glow overlays
  (`vp-{arena,rift,summit}-glow.png`), and two animated avatar foregrounds
  (`{visionary,vp-herald}-fg.png`).
- **Music:** `assets/music/versus-menu.ogg` (covered automatically by the
  existing music loop catalog).
- **Optional shiny form sprites and mood portraits:** `pmd-forms-shiny/{id}.png`
  for `formsprites.json` sheet IDs (matching `pmd-shiny` optional handling) and
  `portraits-mood/{angry,determined,happy,inspired,joyous,sad,sigh,surprised}/{species}.png`
  (matching the UI's `onerror` fallback to `portraits/{species}.png`).

The independent contract in `scripts/resource-contract.json` updates the
versioned source graph and pristine input hashes (145 inputs, 4,099 required
paths), adds 79 new stable required paths, and removes zero previously required
stable paths.

## Verification boundary

Focused unit regressions cover shadowed local icon identifiers, separate mythic
module ownership, and the new animated-avatar, live-banner-glow, and Versus UI
collectors.

The accepted candidate contains 6,113 pristine files (snapshot digest
`0ed292adab56dd0bbd3063577731708c59afbe9ddb1e4c99473e275aad6bd387`).
Network-denied preparation produces 6,116 payload files (199.5 MiB); all 6,116
hashes pass verification and the source-native Electron smoke passes `forest`,
`furia`, `plateado`, `newisland`, and network isolation. Full packaged native
Mac acceptance and public release readbacks remain required before publication.
