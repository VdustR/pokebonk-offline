# Upstream 0.11.5 resource and adapter review

On December 4, 2026, the initial Season 5 review examined build `mx8vpoyp`
(0.11.3); on December 5, 2026, the official site served build `mx9dj4qd`
(0.11.5). The previous accepted snapshot was 0.10.51 (`mx4gr24k`). The
[update tracker](https://github.com/VdustR/pokebonk-offline/issues/66)
initially detected 0.11.1. The accepted snapshot uses build `mx9dj4qd`.

## Source and resource changes

The review followed the HTML, static and lazy imports, Vite asset URLs, styles,
version table and the catalogs used by the renderers. Season 5 separates the
Lab rules, season definition, asset version table and complete League roster.
The Lab upgrade record identifies its owner even when a tutorial mentions
the same upgrade. The roster includes 213 members, with 27 Lab upgrades,
97 shop items and 685 achievements. The held-item catalog contains 165 entries.
A filtered view omits one. The builder verifies that the complete catalog
contains every entry in the filtered view before using it.

- The resource contract includes ten emitted language JSON assets referenced by
  `new URL(..., import.meta.url)` as well as the distinct `data/i18n/` files.
  The species, moves, learnsets, abilities, types and base sprite catalogs have
  the same bytes as the previous snapshot. Forms, item data and the ten data
  translations changed. The current form catalog has 31 sprite sheets. It
  removed 30 sheet IDs from the previous catalog, including 30001, whose
  upstream image returns 404. No current form maps to any of those 30 IDs.
  The independent requirements retain every current sheet and form portrait.
- The terrain loader accepts named tile arrays for four additional biome shapes.
  Its regional panorama table specifies one layer for Whirl Deep, Albor and
  Sky Pillar. The official Whirl Deep near-layer URL returned 404. Its table
  requests only the far layer. Both Whirl Deep and Remolino use a separate
  vault texture.
- The daycare uses building, decoration, berry, treat and worker catalogs,
  a plant sheet and three ground textures. Doll decorations use portraits.
  Its 3D scene also loads models for each building ID and uses the suffixes
  a, b and c for rock and slab variants. Map landmarks, sanctuary columns,
  and delayed boss props have separate model loaders. The first native
  candidate exposed missing daycare props and four Mu-mu Farm landmarks.
  The battle pass chapter IDs supply the three chapter crests. Six clan
  division IDs and four tournament cup icons feed separate UI renderers.
- The appearance picker reads its 51 banner thumbnails from `ui/banners/t/`.
  Full-size banners and animated overlays are separate resources. The contract
  includes Season 5 battle pass, daycare, daily reward, clan and tournament
  cosmetics and the appearance renderers' foreground and glow layers.

The local adapter supplies Treecko as the initial Hoenn starter when the
captured roster includes it. Profile reload preserves an existing starter
choice. Daycare planting originally appeared in the UI, then disappeared when
the queued profile update completed. The offline backend applies the captured
game's daycare, login reward, pass and bond operations to a copy of the saved
profile and persists the batch in one write.

The native smoke starts each of the four new playable maps as well as
Forest, Furia, Plateado and New Island Boss Rush. Server-backed multiplayer,
rankings and clan activity retain the offline edition's existing limits.

## Candidate verification

The first candidate to pass all eight map checks contains 8,263 pristine
files. Its snapshot digest is
`f6195bb45e84271d36d35aed48a8a5c96d62a411af347af6a376ccea729e0b0c`.
The contract covers 197 source inputs and 5,027 required paths. Preparation
with upstream fetches disabled produced 8,266 payload files (271.8 MiB).
All 8,266 hashes passed. All eight native smoke maps entered gameplay, with
zero failed resources, renderer errors or external requests. A separate
disposable native profile opened the battle pass and daycare, planted a berry
and retained the plant across a complete app restart.

A separate native run opened all nine appearance tabs. The frame tab
requested 31 additional PNGs absent from the initial 0.11.3 candidate. The
looks catalog generates three explicit frames for each of species 377 through
386. The friendship renderer maps its species-specific frame keys to one shared
`ui/frames/mf.png`. The other eight tabs decoded their images.
The contract now requires all 31 paths (5,058 required paths and 197 inputs
total).

Comparing `mx9dj4qd` (0.11.5) against `mx8vpoyp` (0.11.3) shows the same 197
source inputs and 5,058 required paths after build-hash normalization. The
accepted 0.11.5 snapshot captures all 8,294 pristine files, including the 31
Season 5 appearance frame PNGs, with snapshot digest
`ba413b2c240349359c4efaedca5200e9166b4538f4c74a17accd2ab2ec218c53`. Preparation
with upstream fetches disabled produced 8,297 payload files (272.6 MiB) and
passed all 8,297 hash checks.
