# Deployment validation

final result: blocked

- Static references: 1,695 local references checked, no missing files.
- GLB files: 11 files checked for valid headers/lengths and self-contained image/buffer resources.
- Integrity: 406 source/packaged SHA-256 hashes are pinned in mirror-manifest.json and checked.
- JavaScript: 268 module syntax checks passed with node --check.
- ZIP: CRC validation passed; 416 files included; no git credentials or .git metadata included.
- Recovery: all 3 modified JS files reconstructed exactly from original bytes in the patch check.
- GitHub Pages compatibility: relative asset paths, /QQQ/ share URLs and schedule data path; original analytics removed; multiplayer and online voting disabled.
- Source visual inspection: original venue selector observed in cloud browser. Original 3D failed because WebGL context creation is disabled by the browser environment.
- Local browser preview: routing unavailable in this environment. This does not imply visual verification succeeded.
- 3D navigation, seats, camera, wardrobe, rendering and mobile touch remain unverified.
- User explicitly accepted packaging and deployment with untested 3D on 2026-12-10 and delegated completion. Deployment proceeds under that exception; this report remains blocked and is not a passed design QA report.

## Navigation and zoom update

- Language switching replaces browser history in place; no location.replace or reload is used by the language selector. Canonical text is retained for repeated switching; existing canvas, inputs, selected venue, and active scene remain attached.
- Return-to-map URLs stay within /QQQ/.
- Zoom controls and wheel/pinch ranges: 50%–300%, reset 100%; photo crop limits stay 66%–160%.
- Static validation: 408 pinned hashes and 1,697 local references.
- DOM regression checks: repeated language switches, dynamic labels, canvas/input identity, nickname value, and no-translate content. Zoom minimum, maximum, reset, null player, and photo crop limits checked.
- 3D rendering, wheel/pinch on a real WebGL scene, and mobile touch remain unverified under the previously accepted environment limitation.

- Published browser verification: switched Traditional Chinese → English → Japanese → Korean → Traditional Chinese. The selected Kwanglim venue and persistent page controls remained attached; language/zoom labels updated in place.
- Narrow-screen zoom controls use a three-column grid with a separate reset row. WebGL view rendering is still unverified.

## Automatic schedule synchronization

- GitHub Actions downloads the original dated snapshot hourly and shortly after midnight Asia/Seoul, validates all 14 venue records before writing, updates snapshot hashes and cache revision, and requests a Pages build after saving.
- Invalid date, missing venue, and malformed items are rejected. Failure does not overwrite the served schedule.
- Client refresh interval tested at 15 minutes (5 minutes for a partial source); existing memory/cache entries are capped accordingly.
- Source collection timestamps/statuses remain unmodified and are exposed separately from the mirror synchronization timestamp in data/sync-status.json.
- Schedule synchronization does not imply real-time ticket availability, nor automatic updates to models or hardcoded event assets.

## Personal version baseline

- Frozen backup branch and original/ comparison build reference commit 46be06e14d743987196a4c97e23de8a90de18cdd. Both builds share only the version selector; original assets use a separate Git tree and cannot be altered by personal model changes.
- Personal footer links and welcome social handle removed; empty hidden entryFooter retained because the existing application references its ID. Source provenance remains in README.
- Home version selector preserves venue/language when switching independent builds.
- Realism redesign is pending visual direction selection. No claim that models have already been rebuilt or verified.

## Personal geometry and input safety

- Personal build now modifies real box/cylinder/sphere geometries while preserving axis-aligned bounds, seat placement and collision data. Dynamic avatar body/head proportions are adjusted once per model, keeping the neck joint anchored.
- Unit tests cover finite normals, unchanged mesh bounds under non-uniform scale, scaling idempotence, contextmenu prevention, secondary-button rejection, pointer-identity-safe joystick release, and blur/pagehide/visibility/touchcancel/Escape cancellation of movement and auto routing.
- A source-scene screenshot confirmed the original large-head avatar and basic architectural geometry. The earlier render environment limitation has lifted in the connected browser, so post-deployment scene verification will be attempted.
- This first pass is NOT a per-venue photographic reconstruction and does not claim parity with the generated concept target. Full target visual QA remains blocked/pending until accurate venue-specific modeling and comparisons are complete.

## Restore original appearance and movement controls
- Personal geometry, proportions, materials, version selector and comparison site removed by user request. Original scene assets are retained byte-for-byte.
- Global context menu cancellation; manual input takes ownership of automatic routes; focus/capture interruption cancels stale input.
- Short exponential input ramp with immediate zero-input stop, bounded timestep, fixed joystick speed without automatic sprint.
