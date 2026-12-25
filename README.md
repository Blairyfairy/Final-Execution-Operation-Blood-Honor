# Operation: Blood Honor — Fusion Command

A self-contained, original sci-fi action campaign inspired by the supplied mission-plan artwork. Nine arcade encounters turn the briefing into an interactive flight, combat, rescue and extraction campaign. The original image is preserved in `assets/mission-plan.png` and displayed prominently in the briefing, with a full-size viewer.

The playable Deathstar scenario, ships, attacks, orbital energy glyphs and game rules are fictional. The gameplay adapts the supplied nine-part structure into abstract fantasy arcade mechanics rather than simulating real weapons or physical facilities.

## Play immediately

Unzip this folder and open `index.html` in a modern browser. There are no runtime package dependencies, external scripts, accounts, API keys or build steps. For reliable local persistence and asset loading, a local static server is recommended:

```bash
cd Operation-Blood-Honor
python3 -m http.server 8000
```

Visit http://localhost:8000. Click **Launch campaign**, choose a fleet wing and difficulty, and play any of the nine missions by selecting its mission button. The optional original music starts only when the Audio button is enabled.

## Publish with GitHub Pages

1. Create a new GitHub repository, for example `Operation-Blood-Honor`.
2. Upload the contents **inside** the unzipped `Operation-Blood-Honor` folder to the repository root. Ensure `index.html`, `style.css`, `assets/` and `src/` are at the root, not nested in another folder.
3. Commit the files to `main`.
4. In **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
5. Open the Pages URL GitHub provides after publishing.

Alternatively, after creating an empty repository:

```bash
git init
git add .
git commit -m "Initial release"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/Operation-Blood-Honor.git
git push -u origin main
```

No GitHub repository or website has been published automatically.

## Install & play offline

When hosted on HTTPS (including GitHub Pages) or on localhost, supported browsers can install the game as a standalone app. The app uses its own original crimson-and-gold crest for the favicon, mobile home screen, installed app, and interface. If the browser offers an installation prompt, the footer displays an **Install game** button. The first successful online visit caches the game's local assets for subsequent offline play; a browser may clear that cache, and installation/offline support varies by browser. Opening the HTML directly continues to work without the optional service worker.

The app manifest and all icon paths are relative, so they work under a GitHub Pages repository subpath. Open Graph and Twitter metadata are included; for maximum compatibility with public social link previews, replace the relative image URL in the metadata with the final absolute GitHub Pages image URL once known.

## Campaign

| Phase | Encounter | Playable objective |
|---|---|---|
| 01 | Assemble & prepare | Retrieve three supply caches while fending off hostile station interceptors. |
| 02 | Approach & cloak | Scan four spectral gates using the cloak ability. |
| 03 | Colony liberation | Recover five rescue pods while avoiding hostile pursuit fighters. |
| 04 | Disrupt & blind | Defeat four abstract guardian nodes. |
| 05 | Barrier breach | Collect four resonance keys and enter a fantasy portal. |
| 06 | Fusion salvo | Defeat five prism sentinels using energy weapons and pulse powers. |
| 07 | Resonance cascade | Collect five numbered fantasy sigils in sequence. |
| 08 | Chain reaction | Defeat the three-form Deathstar guardian and dodge telegraphed hazards. |
| 09 | Deathstar destruction & escape | Recover four allies, launch the dedicated fictional China Syndrome Fusion Missile with E or the on-screen button, watch its flight and the whole Deathstar explode and fragment, then reach the jump gate in the same arena. |

**Sequential campaign (v1.7):** complete mission 1, then advance using Next mission. Only the current mission is playable; cleared and future stages cannot be manually selected. A failed sortie can be retried. Mission 9 plays the full fusion-missile and destruction cinematic, disables the time limit when the station has been destroyed, and permits evacuation through the gate in that same arena. The destroyed arena is saved as an extraction checkpoint. The final victory screen remains in place, even after refreshing; no replay/next-map buttons or automatic wraparound exist. Only an explicitly confirmed Reset local progress starts a new campaign. Previous saves retain ordered completion progress, best scores, earned badges and preferences; out-of-order clears from the older level-selection mode are archived locally but do not skip the new sequence.

### Fleet wings

| Wing | Specialty | Active ability |
|---|---|---|
| Alpha | Recon & evasion | Ghost field: five-second protective cloak, plus energy refill. |
| Beta | Control & defense | Stasis field: nearby projectile clearance, enemy stun, area damage. |
| Gamma | Assault & fusion | Prism strike: wide-area damage plus one fusion charge. |
| Delta | Rescue & endurance | Emergency repair: restore hull and shields, brief protection. |

Your player is the lead Bird of Prey; the other three wings fly in friendly support formation, synchronize cloak, and fire only at hostile station patrols. Friendly support craft are non-colliding and cannot damage the lead ship. Hostile fighters use original twin-panel interceptor, pursuit, and bomber silhouettes, clearly marked as station NPCs rather than friendly winged craft. The main guardian and puzzle targets remain the player’s responsibility.

Three difficulty modes adjust enemy health, damage, speed, spawn rate and scoring. Wing changes and difficulty apply to the next sortie. Local saves store cleared missions, records, badges, wing and preferences.

## Controls

| Command | Keyboard / mouse | Gamepad |
|---|---|---|
| Movement | WASD / arrows | Left stick |
| Aim | Mouse (optional) | Right stick |
| Fire | Space / click and hold | RT / A |
| Boost | Shift | LB |
| Cloak | Hold C | B |
| Wing ability | Q | X |
| Fusion pulse / final mission missile | E | Y |
| Pause/resume | P / Esc | Start |

Space fires with automatic target assist when the mouse is outside the arena. Touch devices expose a directional pad and action buttons; touch the arena to aim and fire. Use the settings panel to force touch controls on/off, select visual intensity, difficulty, and the audio mixer settings. Switch to fullscreen with the console button.

## Features

- Canvas 2D real-time arena engine with custom original procedural craft and celestial graphics.
- Nine objective-driven encounters, three distinct hostile station fighter classes, a multi-form Deathstar guardian, and timed escape.
- Final-map station destruction exclusively by the separately armed fictional China Syndrome Fusion Missile. Blasters cannot destroy the station. The player launches the visibly animated missile with E or the UI button; its impact triggers a 5.25-second centered cinematic with widening fireballs, separating hull panels, shockwaves and debris. The escape gate opens only after destruction. The mission clock pauses during the missile flight and cinematic.
- Four friendly Birds-of-Prey-inspired ships with three AI wingmates, coordinated cloak, friendly IFF and hostile-only support fire.
- Four selectable ship roles, hull/shield/energy resources, cloak, boost, finite pulse charges, ability cooldowns, drops, and enemy projectiles.
- Score multiplier, live combo system, sortie scoring, six achievement badges, campaign ranks.
- Objective tracker, mission map, telemetry, radar, command log, pause/retry, fullscreen.
- Keyboard, mouse, touch, and Gamepad API controls; reduced-particle setting.
- Embedded supplied mission art with full-size viewer and original opt-in sound system.
- **v1.6 audio mixer:** Sound ON/OFF is a real master mute; it immediately stops music and all active effects. Music and sound effects have independent switches and volume controls. Channel choices and volumes persist locally; master sound defaults OFF on a new page load to respect browser autoplay rules. Enable it explicitly using the header or Settings. Use Test sound effects in Settings to check volume.
- Five stage profiles: Patrol (1–3), Combat (4–6), Siege (7), Guardian (8), Final assault (9). A new original high-energy battle score begins at mission 4; combat cues gain intensity in later missions. Positional blasters, impacts, explosions, cloaks, boost, wing powers, fusion pulses, pickups, alerts, boss phases, gate and victory cues use isolated generated samples. Music is lowered during major events. The fictional missile flies with its own launch cue and the station's detonation has a dedicated five-second sound. Pause/visibility changes silence active gameplay effects; resuming the finale continues its audio at the current cinematic offset.
- Custom branded favicon and device icon set, installable application manifest, optional offline shell, and social preview metadata.
- Browser-local progress; game pauses when the page loses visibility. No tracking or network services required.

## Repository layout

```text
index.html            Entry point and mission console
style.css             Responsive command interface
src/campaign.js       Encounter data, fleet roles, difficulty, save logic
src/game.js           Arcade engine, rendering, controls and UI
src/audio.js          Audio mixer, stage score selection, cue playback
src/app-shell.js      Optional install prompt and service worker registration
manifest.webmanifest  Install metadata and app icons
sw.js                 Scoped offline cache
favicon.ico           Multi-resolution browser tab icon
assets/icons/         Command crest and mobile/app icons
assets/mission-plan.png        Supplied briefing artwork (unchanged)
assets/fusion-underscore.mp3   Original generated instrumental underscore
assets/battle-score.mp3        Original generated high-intensity score
assets/sfx/                    15 generated and edited arcade sound effects
tests/audio.test.cjs           Mixer, mute, race, scene and cue tests
tests/campaign.test.cjs        Progression and persistence-model assertions
tests/engine.test.cjs          Deterministic full-campaign engine integration
tests/app-shell.test.cjs       Icon, manifest and offline-cache assertions
tests/browser_smoke.py         Optional Chromium desktop/mobile smoke test
.github/workflows/checks.yml   GitHub Actions code checks
```

## Validation

From the repository root, run:

```bash
npm test
```

No npm install is required. The tests use Node's built-in assertion and VM modules; they verify save sanitization, open mission selection, awards, rendering calls through a canvas adapter and all nine missions through simulated input. They are deterministic and do not patch game outcomes.

For the optional visual and browser input test, install Python Playwright and its Chromium browser:

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/browser_smoke.py
```

Set `CHROMIUM_PATH` to a compatible existing Chromium executable if necessary. The optional test checks real browser loading, dialog interaction, movement, pulse, cloak, pause, a real mission clear, checkpoint reload, disabled mission skipping, restored final victory, and mobile touch layout. It creates screenshots in the system temporary directory.

**Release validation:** v1.7 restores sequential progression, tests locked maps even through forced click events, checks both final missile launch paths, preserves destruction through checkpoint reload, and asserts the completed campaign cannot load any map through mission, restart, next, or replay controls.  v1.6 includes automated mixer mute/channel/volume/rapid-toggle, pause/resume, visibility, stage music, fallback, and gameplay cue routing tests. All packaged sound assets were decoded and checked for duration and non-silent signal. Playback quality was not verified through a live browser.  JavaScript syntax checks, campaign model tests and the full nine-stage deterministic engine integration passed. The original artwork was verified byte-for-byte. The soundtrack was decoded and its duration verified. The v1.5 finale tests prove ordinary blasters cannot destroy the station, the dedicated fictional missile must be armed by rescuing allies, both keyboard and button launch paths work, missile flight precedes impact, and the complete destruction sequence occurs before extraction opens. The v1.3 update allows direct selection of any mission, including mid-sortie, without forfeiting cleared records. The v1.2 faction update preserves the nine missions, briefing artwork, original soundtrack and local progress. All friendly/hostile faction and full-campaign integration checks passed. The v1.1 branding and app-shell update also passed favicon, manifest, file-reference, offline-cache, cache-isolation and audio-range tests. The updated faction silhouettes were inspected in a rendered Canvas frame. Actual browser PWA installation and offline usage are not yet live-browser tested. A real Chromium visual test could not be executed in the build environment because the browser binary was absent; the test is provided for a machine with Chromium installed. Physical gamepad input has not been hardware-tested.

## Credits and content

The briefing artwork was supplied by the requester and is kept intact. The playable game mechanics, interface, and procedural graphics are original for this project; the winged allied craft and twin-panel hostile interceptors are distinct original designs inspired by the briefing. The soundtrack was generated for this project and is not an existing franchise theme. The project is an unofficial fictional fan-inspired concept and is not affiliated with any franchise owner. Verify you have the appropriate rights to publish the supplied artwork before distributing the repository publicly.
