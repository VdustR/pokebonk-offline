# Resource review boundary

The downloaded-file manifest proves byte integrity, not dependency completeness.
Offline 0.0.12 passed all 3031 payload hashes while the official desktop page
requested three missing platform icons and four missing CSS backgrounds.

`scripts/resource-contract.json` is an independent, checked-in baseline of
required resource paths and SHA-256 hashes of the pristine upstream HTML,
JavaScript, CSS, JSON catalogs and SVG inputs. It includes the accepted snapshot
inventory and independently reviewed dependencies. The original baseline added
the seven dependencies reproduced on the desktop page; the [0.9.8 review](upstream-0.9.8-review.md)
records their upstream replacements and new resource families. It is not
a generated output of acquisition, preparation, verification or promotion.

- Acquisition downloads the required paths as mandatory resources.
- Preparation rejects any changed, added or removed upstream input, or build
  identity, before writing output. It also rejects missing required files.
- Payload verification checks the independent requirements even when the file
  manifest has been regenerated without a missing file. It validates PNG and
  WebP signatures and checks the resource-review digest recorded at preparation.
- Native desktop acceptance opens the actual desktop page, checks its four
  inline platform SVGs and decodes all five computed CSS backgrounds. Network failures remain
  fatal; retries and missing-image reporting are not suppressed.

The daily version check reports builds through the [upstream version issue workflow](upstream-version-issues.md). Local synchronization deliberately holds upstream acquisition for dependency review.
Identity preflight reports a future upstream build as `review-required`, with
`changed=true` and `eligible=false`, and records the accepted and detected versions
in the workflow summary. Acquisition, validation and publication are skipped
until the independent contract has been reviewed. This hold emits an error
with review instructions and exits with status 1 after recording outputs and
the summary. An unchanged build succeeds; network, malformed identity and
acquisition/verification errors also remain failures. Direct acquisition also rejects unreviewed builds instead of
publishing unreviewed URL producers. Changes to tables, callback code, styles or catalogs are covered by
this conservative boundary without trying to solve arbitrary JavaScript.
Builder/runtime changes that do not change upstream inputs remain releasable.

## Reviewing an upstream update

1. Compare the pristine upstream input inventory and hashes with the contract.
   Trace changed URL producers and their finite catalog domains, including
   indirect icon maps, CSS URLs and callbacks. Prefer a complete authoritative
   upstream asset inventory if one becomes available.
2. Add all newly required paths to the independent contract and download their
   versioned original upstream bytes. Do not bless a candidate by copying its
   downloaded-file list or updating hashes alone. Preserve previously required
   paths unless the corresponding producer has been removed.
3. Run preparation, payload verification and native acceptance through the
   affected screens. Exercise a deliberately omitted image with an otherwise
   consistent manifest and an unreviewed producer change; both must reject.
4. Review the contract and snapshot together before accepting the new build.

The baseline prevents reviewed requirements from disappearing and blocks unknown
upstream changes. It does not prove exhaustive coverage of every unvisited
screen in the current minified game. Existing catalog checks and gameplay tests
remain necessary. A runtime screenshot alone cannot prove dependency closure.

## Reproduction evidence

On macOS, the installed Offline 0.0.12 page produced HTTP 404 for
`ui/icons/{pc-tower,laptop,handheld}.png` and
`ui/desktop/{forest,desert,coast,cave}.webp` under `assets/`.
The icon path is selected through an OS-to-icon map; the backgrounds are built
inside a map callback and applied through CSS. Literal icon discovery missed
both. Versioned upstream GETs returned valid PNG/WebP bytes for all seven.
The original verifier returned success despite these requests failing.
The maintained native desktop test now exercises this path without using the
user's profile or opening an external download.

### Appearance frame coverage

A subsequent audit of all five appearance-picker tabs found 20 missing frame
PNGs in the same captured upstream build: `top100`, `mon-ace`, `mon-master`, and
17 `type-*` frames. The original collection heuristic did not enumerate the
research-derived frame names. The unchanged-source gate correctly prevents
unreviewed upstream changes, but cannot discover a dependency omitted from its
initial baseline. These paths are now mandatory independently of acquisition.

Native acceptance enters the picker through the local leaderboard and decodes
all five tabs, including the full rendered frame catalog and banner backgrounds.
For this pinned research catalog, the frame tab exposes 17 type PNGs, two
Pokemon achievement PNGs, and the top-100 PNG. Removing a type frame reproduces
a decode failure; an otherwise consistent manifest omitting a required frame
also rejects. Background checks extract each CSS URL so a valid gradient layer
does not get mistaken for a missing image.

The audit also visited the main menu routes and the settings, achievement,
Dex/glossary, lab, treasure, event and daily-mutation subpages on a disposable
profile. Online-only profile content is unavailable in the local sandbox and
is not covered by this observation. These are bounded current-build checks,
not a guarantee about every future screen or remotely populated social state.

## Historical Linux native CI setup

Before local publication replaced hosted builds, both Linux window-manager setup steps called `e2e/install-linux-desktop.sh`.
The GitHub runner mirror list was observed retrying Azure Ubuntu indexes for
several minutes before official-archive failover. A related
[runner image report](https://github.com/actions/runner-images/issues/15040)
describes the same acquisition stall; the remote backend cause is unconfirmed.
The installer uses a temporary, command-scoped source list for Ubuntu 24.04
amd64, the Linux Kernel Archives' [Ubuntu HTTPS mirror](https://mirrors.edge.kernel.org/),
and the existing Ubuntu archive keyring. Every suite retains the
[Ubuntu archive authentication chain](https://manpages.ubuntu.com/manpages/noble/man8/apt-secure.8.html):
signed Release metadata authenticates the indexes and package hashes. No signing
key, runner-wide repository, DNS setting, signature policy, or TLS policy changes.
Both index refresh and installation have two retries and 20-second
connection/data timeouts; each workflow step has a six-minute total deadline.
Any index error fails before package installation. External mirror availability
is still required; this is an acquisition mitigation, not a DNS repair.

On November 11, 2026, two release attempts failed DNS resolution for both official
endpoints before validation. A
[hosted boundary probe](https://github.com/VdustR/pokebonk-offline/actions/runs/43036811755)
found the same failure as the runner, root, and APT sandbox users. A
[domain comparison](https://github.com/VdustR/pokebonk-offline/actions/runs/43037494895)
resolved and reached GitHub and kernel.org while all three Ubuntu archive domains
failed resolution. These observations do not establish the underlying resolver
or upstream DNS cause. The older runner-image report and its reply describe
failover freezes, which do not prove the cause of this DNS failure.

[Direct mirror acquisition](https://github.com/VdustR/pokebonk-offline/actions/runs/43037843835)
refreshed all three signed suites and installed Openbox and X11 utilities on an
actual hosted Ubuntu 24.04 amd64 runner. Native APT mirror-list selection also
passed the ordinary path, but a
[failed-primary control](https://github.com/VdustR/pokebonk-offline/actions/runs/43038244744)
stalled after switching to kernel.org for Release metadata and timed out at six
minutes while acquiring subsequent indexes. Therefore this installer keeps
direct acquisition instead of reintroducing mirror-list failover. The
all-mirrors-unreachable control was not reached and supplies no conclusion.
These narrow acquisition checks do not replace the required native desktop and
packaged application tests.

### Generated portrait readiness

The appearance renderer creates palette-derived portrait images hidden without
a `src`, then assigns the generated PNG asynchronously. Calling `img.decode()`
before that assignment rejects with `EncodingError` even though no resource
is missing; see the [image decoding contract](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode). Native acceptance waits for every portrait source to be assigned
and visible before decoding; corrupt and missing image sources still fail.
`e2e/appearance-readiness.ts` reproduces the pending-source failure in the real
Electron shell, holds a fixture producer result for two seconds, and verifies
both valid completion and permanent corrupt/missing-image rejection.
The main release failure had no HTTP or network errors; its original generic
decode exception did not record the specific image. This fixes a demonstrated
readiness gap and adds URL diagnostics without claiming that every decoder
error has this cause.

### Character preview overlap during automated acceptance

Calling the run-exit `toMenu()` method while already browsing character selection
created another menu scene without disposing the existing preview. The test
then launched a different character and left the Mewtwo preview at world origin,
overlapping the player. A controlled native comparison reproduced the overlap
with the direct test call and showed clean gameplay through the normal Back
button. This is distinct from missing assets. Acceptance now uses Back on menu
screens and holds the selected preview mesh reference to verify that launch
removes it from the rendered scene. Run settlement still uses the run-exit flow.

## Reviewed 0.8.86 update

The `mvwwqlzz` review compares the complete collected module/style graph with
`mvv70wso`. All 15 game/localization data catalogs are byte-identical. The
configuration's evaluated catalogs are unchanged; its differences are build,
version and release history. The 71 calls into the asset/data URL factories
retain the same normalized argument shapes and finite catalog domains.
All 3003 binary assets match the prior snapshot byte for byte after versioned
filename normalization. Eight stylesheets match after that normalization; the remaining
stylesheet adds layout, touch-orientation and co-op vote rules without new
resource URLs. Entry, preload, i18n loader and Three.js wiring remain unchanged
after filename normalization. Language modules add save/recovery, touch and
connection messages. The application adds autosave/recovery and transport/UI
behavior, with no additional asset family in its changed literals or URL calls.

The independent requirements retain the explicit desktop, appearance, sprite,
item, mutation, icon, model and treasure paths, with versioned graph filenames
updated together with the pristine snapshot. Existing catalog and missing-file
controls remain mandatory. The PWA manifest remains excluded from the native
payload, as preparation deliberately removes its link and file. These bounded
source comparisons and native checks do not establish completeness for every
remote social state or future build. See [local run recovery](local-run-recovery.md)
for the new backend compatibility boundary.

## Inferred paths and declared frame capabilities

A generated candidate URL does not establish that an asset should exist. The [0.9.13 review](upstream-0.9.13-review.md) corrects an earlier missing-PNG assumption: procedural look styles and PNG frame styles have different catalogs. Collection and preview patching share the actual frame-picker catalog, with verified module ownership. Declared frames remain mandatory; explicit overrides and other required resources keep their validation.

## Reviewed modular season-four resources

The [0.10.30 review](upstream-0.10.30-review.md) follows source ownership across
the split application, profile, cosmetics, registry and audio modules. Finite
form, badge, map, mythic, expedition, interactable-model and music catalogs
remain mandatory independently of the downloaded manifest. Ordered catalog
assembly is preserved; the initial roster declaration alone is incomplete.

The [0.10.51 review](upstream-0.10.51-review.md) extends modular ownership
resolution across `math` and `services`, switches dynamic icon inspection to
lexical scope references, and adds the Versus UI, live banner glow, animated
avatar foreground, optional shiny form sprite, and mood portrait families.

The [0.11.5 review](upstream-0.11.5-review.md) covers the Season 5 catalogs,
regional panorama layers, daycare, battle pass, banner thumbnails, and Season 5
appearance frames.
