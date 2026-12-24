# Bridge Racer — 20-Phase Development Prompts

> **Target Environment:** VS Code / Antigravity AI Agent  
> **Scope:** 2 Playable Levels • Single-Screen 2D Game • **12 Hours Total (720 min)**  
> **Recommended Stack:** Vanilla HTML5 `<canvas>`, CSS3, JavaScript ES Modules (zero build step, zero external assets)

---

## 1. Requirements Checklist

| Requirement | Covered In Phases |
| --- | --- |
| Trigger temporary bridges while racing across gaps | Phases 10, 11, 12, 16 |
| Single-screen 2D game (`1280×720` logical canvas, no scrolling) | Phases 1, 4, 5 |
| Player sprite and collision detection | Phases 6, 7, 8, 9 |
| Score and timer HUD | Phases 13, 14 |
| Restart button (click + `R` hotkey) | Phases 3, 14, 15, 19 |
| Win and lose conditions (with clear reason & replay) | Phases 9, 15 |
| Two playable levels with increasing difficulty | Phases 4, 16, 19 |

---

## 2. Target File Structure

```text
BRIDGE RACE/
├── index.html
├── README.md
├── css/
│   └── styles.css
└── js/
    ├── main.js
    ├── config.js
    ├── engine/
    │   ├── loop.js
    │   ├── input.js
    │   ├── collision.js
    │   └── audio.js
    ├── entities/
    │   ├── player.js
    │   ├── bridge.js
    │   ├── collectible.js
    │   └── hazard.js
    ├── levels/
    │   ├── levelData.js
    │   └── levelManager.js
    ├── game/
    │   ├── gameState.js
    │   └── renderer.js
    └── ui/
        └── hud.js
```

---

## 3. Global Context Anchor (Paste Once at Session Start)

Use this short preamble when starting your Antigravity session (or save it as a workspace rule file):

```text
You are building "Bridge Racer", a single-screen 2D racing/platformer game in vanilla HTML5 Canvas, CSS3, and JavaScript ES modules (no build tools, no external dependencies, no external image/audio files).

Core rules:
- Fixed logical canvas resolution: 1280x720, scaled responsively with devicePixelRatio and aspect-ratio letterboxing. No camera scrolling.
- Fixed-timestep simulation loop with clamped delta time.
- Clean modular ES module architecture under js/.
- Only modify files required for the current phase; do not break previously implemented features.
- After each phase, summarize what changed and give me exact verification steps in the browser.
```

---

## 4. 12-Hour Schedule Overview

| Block | Focus | Phases | Duration | Cumulative |
| --- | --- | --- | --- | --- |
| 1 | Foundation & Core Loop | Phases 1–5 | 2h 30m (150m) | 2h 30m |
| 2 | Player, Physics & Collision | Phases 6–9 | 2h 30m (150m) | 5h 00m |
| 3 | Temporary Bridges Mechanic | Phases 10–12 | 2h 15m (135m) | 7h 15m |
| 4 | Scoring, HUD, Win/Lose & Level 2 | Phases 13–16 | 2h 30m (150m) | 9h 45m |
| 5 | Game Feel, Audio, QA & Ship | Phases 17–20 | 2h 15m (135m) | 12h 00m |

---

## Block 1 — Foundation & Core Loop (0:00 – 2:30)

### Phase 1 — Project Scaffolding & Single-Screen Canvas Setup
- **Budget:** 30 min (0:00–0:30)
- **Files:** `index.html`, `css/styles.css`, `js/config.js`, `js/main.js`
- **Prompt:**
```text
[Phase 1/20 - Project Scaffolding & Canvas Setup]
Create the initial Bridge Racer project structure with zero build tools using ES modules:
- index.html (root layout shell, centered #game-wrapper, top #hud-bar placeholder, <canvas id="game-canvas">, overlay container #overlay-root)
- css/styles.css (dark sleek arcade styling, viewport-locked flex layout so nothing scrolls on 100vh/100vw, crisp canvas scaling keeping 16:9 aspect ratio)
- js/config.js (central constants: LOGICAL_WIDTH=1280, LOGICAL_HEIGHT=720, GRAVITY, fixed timestep, color palette tokens)
- js/main.js (bootstrapper that sets canvas backing resolution using devicePixelRatio, scales the 2D context cleanly to 1280x720, handles window resize, and renders a dark background with a subtle test grid and "Bridge Racer Ready" label)

Ensure clean ES module imports and no console errors.
```
- **Verify:** Open via Live Server or local HTTP server. Canvas stays crisp at 16:9 across window resizes with no scrollbars.

---

### Phase 2 — Fixed-Timestep Game Loop & State Machine
- **Budget:** 30 min (0:30–1:00)
- **Files:** `js/engine/loop.js`, `js/game/gameState.js`, `js/main.js`
- **Prompt:**
```text
[Phase 2/20 - Game Loop & State Machine]
Implement a rock-solid game loop and central state machine:
- js/engine/loop.js: createGameLoop({ update, render, fixedDt = 1/60, maxFrameDt = 0.05 }) using requestAnimationFrame, accumulator pattern for deterministic physics, clean start()/stop() methods, and protection against duplicate loops.
- js/game/gameState.js: central state store and transition helper with states: 'MENU', 'PLAYING', 'PAUSED', 'LEVEL_CLEAR', 'WIN', 'LOSE'. Track currentLevelIndex (0 or 1), score, bestScore (from localStorage safely wrapped in try/catch), timeRemaining, loseReason, and elapsedTime. Include resetLevelState() and resetRunState().
- Wire loop and state into js/main.js so updates run only when PLAYING and rendering always runs smoothly.
```
- **Verify:** Confirm state transitions log cleanly in dev console (or temporary state label on canvas) and pausing stops physics ticks without freezing rendering.

---

### Phase 3 — Input Controller & Controls Scheme
- **Budget:** 30 min (1:00–1:30)
- **Files:** `js/engine/input.js`, `js/main.js`
- **Prompt:**
```text
[Phase 3/20 - Input Controller]
Create js/engine/input.js to handle keyboard and pointer input cleanly:
- Continuous held states: left (ArrowLeft/A), right (ArrowRight/D)
- Edge-triggered "justPressed" actions (consumed once per fixed step): jump (ArrowUp/W/Space), triggerBridge (E/F/Shift/B), restart (R), pause (P/Escape), confirm (Enter), mute (M), plus direct bridge slot keys (1, 2, 3, 4)
- Prevent browser default scrolling on Arrow keys and Space
- Clear all held/buffered keys on window blur and visibilitychange so the player never gets stuck moving
- Expose getSnapshot(), consumeAction(name), bindCanvasClick(canvas, logicalCoordsFn), and destroy()

Wire input into js/main.js and clear consumed edge-triggered inputs inside the fixed update tick.
```
- **Verify:** Holding keys registers cleanly; tapping Space/E/R triggers exactly once; Alt-Tabbing clears stuck inputs.

---

### Phase 4 — Level Schema & Declarative Level 1 Layout
- **Budget:** 30 min (1:30–2:00)
- **Files:** `js/levels/levelData.js`, `js/levels/levelManager.js`
- **Prompt:**
```text
[Phase 4/20 - Level Schema & Level 1 Data]
Design a declarative, single-screen 1280x720 level schema and populate Level 1 ("Skyway Crossing"):
- js/levels/levelData.js: define LEVELS array with Level 1 (and a placeholder slot comment for Level 2). Use a readable two-tier or sweeping serpentine single-screen course so the entire track, all gaps, bridges, switches, and finish gate are visible at once:
  - Lower lane runs left → right across 2 generous temporary bridge gaps to a launch/step-up ramp/platform
  - Upper lane runs right → left across 1 temporary bridge gap to the Finish Gate (total: 3 temporary bridges in Level 1)
  - Properties per level: id, name, timeLimit (e.g. 55s), spawn {x,y}, finishGate {x,y,w,h}, killY (e.g. 740), platforms[] ({x,y,w,h,oneWay?}), bridges[] ({id, keyHint, x,y,w,h, activeDuration, deployDuration, warningDuration, cooldownDuration, triggerZone}), collectibles[] ({x,y,value,bonus?}), hazards[] (empty for Level 1).
- Double-check all jump heights, horizontal distances, and bridge widths mathematically so Level 1 is comfortably navigable and players cannot accidentally soft-lock.
- js/levels/levelManager.js: loadLevel(index) returning deep-cloned runtime entities/state so restarts never mutate base level data.
```
- **Verify:** Sanity-check coordinates fit within `0..1280` × `70..700` leaving breathing room at top for HUD and bottom abyss.

---

### Phase 5 — Layered Renderer & Static World Drawing
- **Budget:** 30 min (2:00–2:30)
- **Files:** `js/game/renderer.js`, `js/main.js`
- **Prompt:**
```text
[Phase 5/20 - Layered Renderer & Static World]
Build js/game/renderer.js to draw the entire single-screen world cleanly using the 1280x720 logical coordinates:
- Layer 1: Atmospheric twilight/cyber-industrial gradient sky, subtle distant city skyline silhouettes, faint architectural grid
- Layer 2: Bottom abyss hazard glow / energy trench spanning the full width
- Layer 3: Solid platforms with bevel highlight top edge, structural rivets/stripes, support pillars extending below, and visual distinction for one-way step platforms
- Layer 4: Anchor pylons on both sides of every bridge gap so players instantly read where temporary bridges deploy
- Layer 5: Start spawn pad marker and animated Finish Gate (checkered arch/portal)
- Layer 6: Faint dashed tether line connecting each bridge trigger pad to its target gap

Connect renderer to js/main.js so Level 1 renders completely and crisply.
```
- **Verify:** Looking at the screen with zero movement, the entire route from Start → Bridge Gaps → Finish Gate is instantly readable.

---

## Block 2 — Player, Physics & Collision (2:30 – 5:00)

### Phase 6 — Player Entity & Responsive Racing Physics
- **Budget:** 40 min (2:30–3:10)
- **Files:** `js/entities/player.js`, `js/config.js`
- **Prompt:**
```text
[Phase 6/20 - Player Entity & Physics]
Create js/entities/player.js implementing a crisp, snappy arcade racer controller:
- Properties: x, y, w (30), h (42), vx, vy, facing (1/-1), grounded, coyoteTimer, jumpBufferTimer, animState, animTime, invulnTimer
- Horizontal physics: fast acceleration, snappy ground deceleration/friction, responsive air control (~75% of ground), capped maxRunSpeed (~340 px/s)
- Vertical physics: crisp jump velocity (~560 px/s upward), gravity (~1450 px/s^2), slightly heavier fall gravity (~1800 px/s^2) for tight platforming feel, variable jump height when releasing jump early, capped maxFallSpeed
- Game-feel timers: coyote time (0.10s after leaving a ledge) and jump buffer (0.12s before landing)
- Clean reset(spawn) method

Keep movement math isolated from collision resolution so Phase 7 can integrate seamlessly.
```
- **Verify:** Tune config constants in `js/config.js` so a normal jump feels snappy and clears roughly `105–115px` height and `220–250px` horizontal distance.

---

### Phase 7 — AABB Collision Engine & Platform Resolution
- **Budget:** 40 min (3:10–3:50)
- **Files:** `js/engine/collision.js`, `js/main.js`
- **Prompt:**
```text
[Phase 7/20 - Collision Detection & Resolution]
Create js/engine/collision.js with deterministic, anti-tunneling AABB collision utilities:
- aabbOverlap(a, b) helper
- resolveWorldCollisions(player, solidRects, oneWayRects, bounds):
  - Resolve X axis movement first, snapping player cleanly against platform sides and clamping to [0, LOGICAL_WIDTH]
  - Resolve Y axis movement second: full solid resolution for regular platforms; for one-way platforms (and active temporary bridges), collide only when previous bottom <= surface top + tolerance and vy >= 0
  - Properly update player.grounded, reset coyoteTimer when grounded, and zero vy on floor/ceiling impact
- Check finish gate overlap helper and point/circle overlap helper for collectibles

Integrate Player + Collision into js/main.js so you can run and jump across all solid Level 1 platforms (gaps remain uncrossable until bridges are added).
```
- **Verify:** No corner snagging, no tunneling through platforms at max fall speed, one-way upper platforms let you jump up through them and land cleanly on top.

---

### Phase 8 — Procedural Player Sprite & Animation States
- **Budget:** 40 min (3:50–4:30)
- **Files:** `js/entities/player.js`, `js/game/renderer.js`
- **Prompt:**
```text
[Phase 8/20 - Player Sprite & Animations]
Upgrade the player from a placeholder box to a crisp, high-contrast procedural 2D racer sprite drawn in canvas:
- Stylized runner/racer silhouette (aero helmet with glowing cyan visor, racing suit with team stripe, animated arms & stride legs, fluttering scarf/energy ribbon that trails opposite movement velocity)
- Flip horizontally based on player.facing
- Drive visual states from animState:
  - idle: subtle breathing bob
  - run: fast stride cycle + slight forward lean
  - jump: tucked upward stretch
  - fall: outstretched landing prep + downward ribbon
  - win: celebratory raised posture
  - lose: tumble/glitch tilt
- Add subtle squash-and-stretch on jump takeoff and landing impact
- Keep hitbox strictly aligned to the logical player rectangle (x, y, w, h)
```
- **Verify:** Sprite pops brightly against the dark background, faces the right direction, leans smoothly when running, and matches collision bounds visually.

---

### Phase 9 — Abyss/Gap Fall Detection & Instant Fail Hook
- **Budget:** 30 min (4:30–5:00)
- **Files:** `js/game/gameState.js`, `js/main.js`, `js/game/renderer.js`
- **Prompt:**
```text
[Phase 9/20 - Pit Fall Detection & Fail State]
Wire gap and abyss lose detection cleanly:
- When player.y > currentLevel.killY (or hits the bottom energy trench), transition gameState to 'LOSE' with loseReason: 'Missed the gap!' (or 'Bridge collapsed!' if the player fell through a collapsing bridge within the last 1.2s — track player.lastBridgeDropTimer)
- Trigger a brief subtle screen-shake offset value on lose so failure feels impactful
- Ensure pressing R restarts cleanly back to spawn with zero residual velocity or timers
- Draw a minimal temporary lose text banner on canvas until Phase 15 adds polished DOM overlays
```
- **Verify:** Walking into any gap immediately triggers LOSE and pressing `R` resets player position, velocity, and state cleanly.

---

## Block 3 — Temporary Bridges Core Mechanic (5:00 – 7:15)

### Phase 10 — Temporary Bridge Entity & Lifecycle State Machine
- **Budget:** 45 min (5:00–5:45)
- **Files:** `js/entities/bridge.js`
- **Prompt:**
```text
[Phase 10/20 - Temporary Bridge Entity]
Create js/entities/bridge.js implementing reusable temporary bridges with a strict state machine:
- States: 'INACTIVE' → 'DEPLOYING' → 'ACTIVE' → 'WARNING' → 'COLLAPSING' → 'COOLDOWN' → 'INACTIVE'
- Configurable per bridge: id, keyHint, x, y, w, h, deployDuration (e.g. 0.22s), activeDuration (e.g. 4.0s), warningDuration (e.g. 1.2s), cooldownDuration (e.g. 1.8s), triggerZone {x,y,w,h}, optional pairedBridgeId (for Level 2)
- Methods:
  - tryActivate(): starts DEPLOYING only when INACTIVE (optionally allow extending? No — keep tactical risk/reward strictly non-refreshable while active)
  - update(dt): advances phase timers deterministically
  - isSolid(): returns true strictly during ACTIVE and WARNING (and final 20% of DEPLOYING for responsive feel)
  - getProgress(): returns normalized remaining duration (0..1) while active/warning and cooldown fill (0..1) while recharging
  - getCollisionRect(): returns the bridge AABB when solid, else null
  - reset(): returns cleanly to INACTIVE
- Track whether player has crossed this bridge once (for first-crossing score bonus later).
```
- **Verify:** Each state transitions smoothly with exact durations; `isSolid()` turns `false` immediately upon entering `COLLAPSING`.

---

### Phase 11 — Bridge Triggering Mechanics (Keypress, Pad & Click)
- **Budget:** 45 min (5:45–6:30)
- **Files:** `js/main.js`, `js/levels/levelManager.js`, `js/entities/bridge.js`, `js/engine/collision.js`
- **Prompt:**
```text
[Phase 11/20 - Bridge Triggering & Collision Wiring]
Wire temporary bridge activation and solid surface collision into the live game loop:
- Allow three intuitive ways to trigger bridges so players never fight controls:
  1. Proximity trigger key: pressing E/F/Shift/B activates the nearest INACTIVE bridge (prioritizing the bridge whose triggerZone the player is standing in, or the closest bridge ahead within 320px).
  2. Direct slot key: pressing 1, 2, 3, or 4 triggers the corresponding numbered bridge anywhere on the single screen.
  3. Clicking directly on a bridge gap or its trigger pad with the mouse activates that bridge if INACTIVE.
- Pass all bridge.getCollisionRect() results into resolveWorldCollisions as one-way surfaces.
- If a bridge transitions from WARNING → COLLAPSING directly under the player, clear player.grounded and set player.lastBridgeDropTimer = 1.5 so Phase 9 reports "Bridge collapsed!" if they fall.
```
- **Verify:** You can race across Level 1 end-to-end by triggering each temporary bridge right before crossing, and standing on an expiring bridge drops you cleanly when it collapses.

---

### Phase 12 — Bridge Visuals, Countdown Bars & Collapse Telegraphing
- **Budget:** 45 min (6:30–7:15)
- **Files:** `js/game/renderer.js`
- **Prompt:**
```text
[Phase 12/20 - Bridge Visuals & Telegraphing]
Render rich, unmistakable visual feedback for every temporary bridge state in js/game/renderer.js:
- Trigger pad on the platform: glowing switch base, animated key badge ("E" / "1"), lit ring when ready, dimmed charging ring during cooldown
- INACTIVE: faint dotted hologram outline across the gap so players always see the span and slot key number
- DEPLOYING: glowing deck segments extending outward from the anchor pylon(s)
- ACTIVE: solid neon-teal / titanium hard-light deck with scrolling chevron sheen and a crisp horizontal timer bar directly beneath/along the span
- WARNING (final 1.2s): shift color from teal → amber → red with rhythmic flicker so collapse timing is unmistakable
- COLLAPSING: rapid fade/split downward break animation
- COOLDOWN: subtle recharging progress bar along the anchor pylon
- Tether line highlights brightly when its bridge is active or player is standing on its trigger pad
```
- **Verify:** Even without sound, a first-time player can tell at a glance which key activates each bridge, when it is safe to cross, and the exact moment it is about to drop.

---

## Block 4 — Gameplay Loop, HUD, Win/Lose & Level 2 (7:15 – 9:45)

### Phase 13 — Collectibles, Risk-Reward Scoring & Time Bonus
- **Budget:** 35 min (7:15–7:50)
- **Files:** `js/entities/collectible.js`, `js/levels/levelData.js`, `js/game/renderer.js`, `js/main.js`
- **Prompt:**
```text
[Phase 13/20 - Collectibles & Scoring System]
Add collectibles and a rewarding scoring loop:
- js/entities/collectible.js: collectible energy orbs (standard = 100 pts, high-risk bonus orb hovering mid-bridge = 250 pts) with floating sine-wave bob and collected state.
- Populate Level 1 collectibles along leading lines (guiding jump arcs and rewarding brave crossings over temporary bridges).
- Scoring rules in gameState:
  - Collectible pickup: base value (apply a subtle +25% combo multiplier if picked up within 2.5s of the previous pickup, capped at 2.0x)
  - First crossing of each temporary bridge: +150 pts
  - Level clear bonus: Math.ceil(timeRemaining) * 20 pts
- Add lightweight floating score popups (+100, +250, +150) rendered in world space that drift upward and fade over 0.7s.
- Update bestScore in localStorage whenever score exceeds it.
```
- **Verify:** Score rises immediately on pickups, first bridge crossings, and level completion; restarting a level restores all collectibles and prevents duplicate farming.

---

### Phase 14 — Score & Timer HUD + Restart Button
- **Budget:** 40 min (7:50–8:30)
- **Files:** `js/ui/hud.js`, `index.html`, `css/styles.css`, `js/main.js`
- **Prompt:**
```text
[Phase 14/20 - Score/Timer HUD & Restart Button]
Build a sleek, non-intrusive DOM HUD bar pinned directly above the canvas (never obscuring gameplay gaps):
- js/ui/hud.js: update(stateSnapshot) updating DOM only when displayed values change (avoid unnecessary layout thrashing)
- HUD items:
  - Level badge: "LEVEL 1/2" + level name
  - Score & Best Score counters (tabular-nums font styling so digits never jitter)
  - Countdown Timer (MM:SS.d or SS.d; shifts amber <15s and pulses red <8s)
  - Active bridge mini-status pills (numbered 1..N showing Ready / Active / Warning / Recharging)
  - Mute button (icon toggle, synced with M key)
  - Pause button (synced with P/Esc)
  - Always-accessible Restart button (clearly labeled "Restart [R]", works in PLAYING, PAUSED, WIN, and LOSE states)
- Style cleanly in css/styles.css with cohesive colors matching the canvas palette.
```
- **Verify:** Clicking Restart mid-run, while paused, or on end screens cleanly resets level state, timer, player, bridges, and score rules.

---

### Phase 15 — Win, Level Clear & Lose Conditions + Modals
- **Budget:** 35 min (8:30–9:05)
- **Files:** `js/ui/hud.js`, `js/game/gameState.js`, `index.html`, `css/styles.css`, `js/main.js`
- **Prompt:**
```text
[Phase 15/20 - Win / Level Clear / Lose Flows]
Complete all end-of-level and end-of-game conditions with crisp DOM overlay cards over the dimmed canvas:
- Timer reaches 0 while PLAYING → transition to 'LOSE' with loseReason: "Time's up!"
- Player reaches Finish Gate on Level 1 → award time bonus, transition to 'LEVEL_CLEAR' modal showing Level Score, Time Left, Time Bonus, Total Score, and "Next Level [Enter]" + "Replay Level [R]" buttons
- Player reaches Finish Gate on Level 2 → award time bonus, update bestScore, transition to 'WIN' modal showing Final Score, Best Score (with "NEW BEST!" badge if achieved), Total Run Time, and "Play Again [Enter]" button
- Any 'LOSE' → show modal with exact loseReason ("Missed the gap!", "Bridge collapsed!", "Hit hazard!", "Time's up!"), Score reached, and "Try Again [R]" button
- Pressing Enter or Space on modals triggers the primary action cleanly (with a 0.35s input lockout right after state change so a key held at death doesn't accidentally dismiss the screen).
```
- **Verify:** Test all win/lose triggers: fall into gap, wait on expiring bridge, let timer expire, complete Level 1, and complete Level 2 (temporary debug shortcut optional during test, removed before finishing).

---

### Phase 16 — Level 2 Design (Increasing Difficulty & Patrol Hazard)
- **Budget:** 40 min (9:05–9:45)
- **Files:** `js/entities/hazard.js`, `js/levels/levelData.js`, `js/game/renderer.js`, `js/engine/collision.js`, `js/main.js`
- **Prompt:**
```text
[Phase 16/20 - Level 2 & Escalating Difficulty]
Add a genuinely harder, exciting playable Level 2 ("Overclock Foundry") alongside Level 1:
- js/entities/hazard.js: simple moving patrol drone/energy barrier moving horizontally or vertically between two endpoints at steady speed, clearly telegraphed with a track rail and glowing danger core. Contact triggers 'LOSE' ("Hit security drone!").
- Expand js/levels/levelData.js with Level 2:
  - Tighter countdown timer (e.g. 42s vs Level 1's 55s)
  - 4 temporary bridge gaps (vs 3 in Level 1), with wider jumps and staggered heights
  - Shorter bridge activeDuration (2.4–2.9s vs Level 1's 4.0–4.5s) and slightly longer cooldowns (2.2s vs 1.5s)
  - One tactical twist: Bridge 2 and Bridge 3 alternate (or a tight dual-bridge relay requiring rapid trigger timing mid-run)
  - 2 readable patrol drones guarding safe ledges / jump landings (never unfairly spawning on spawn point or finish gate)
  - Higher-value bonus orbs encouraging daring timing lines
- Verify mathematically that Level 2 can be completed comfortably within 25–35s by a skilled player while feeling meaningfully tougher than Level 1.
```
- **Verify:** Complete Level 1 → Next Level loads Level 2 cleanly with updated HUD (`LEVEL 2/2`), harder bridge timings, working patrol drones, and full score carry-over.

---

## Block 5 — Game Feel, Audio, QA & Ship (9:45 – 12:00)

### Phase 17 — Game Feel Polish: Particles, Trails & Screen Shake
- **Budget:** 35 min (9:45–10:20)
- **Files:** `js/game/renderer.js`, `js/main.js`
- **Prompt:**
```text
[Phase 17/20 - Particles, Trails & Screen Shake]
Add lightweight, zero-allocation-friendly visual juice in js/game/renderer.js:
- Particle pool (capped at ~160 particles):
  - Jump takeoff & landing dust puffs
  - Bridge deploy sparks along the deck span
  - Bridge collapse falling shards
  - Collectible pickup star bursts
  - Finish gate celebration confetti burst
  - Lose impact burst
- Short fading motion ribbon/afterimage behind the player while moving near max speed or falling fast
- Smooth damped screen shake triggered by bridge collapse (subtle), patrol hit (medium), and abyss fall (medium)
- Ensure particles update smoothly even during brief win/lose celebration moments and clear cleanly on restart.
```
- **Verify:** Performance stays rock-steady at 60 FPS with zero memory buildup after repeated restarts.

---

### Phase 18 — Procedural Web Audio SFX & Mute Toggle
- **Budget:** 30 min (10:20–10:50)
- **Files:** `js/engine/audio.js`, `js/main.js`, `js/ui/hud.js`
- **Prompt:**
```text
[Phase 18/20 - Procedural Web Audio SFX]
Create js/engine/audio.js using the Web Audio API (zero external audio files):
- Lazily create and unlock AudioContext on first user gesture (safe fallback if blocked)
- Persist mute preference in localStorage
- Synthesized sounds:
  - jump(): crisp upward pitch sweep
  - land(): soft muted thud
  - bridgeDeploy(): futuristic rising hum/chord
  - bridgeWarningTick(): subtle crisp tick once every ~0.35s while a bridge is in WARNING
  - bridgeCollapse(): downward crunch/noise burst
  - pickup(comboLevel): bright chime whose pitch scales up with combo
  - levelClear() / win(): short upbeat arpeggio
  - lose(): short descending synth drop
- Wire every event cleanly in js/main.js and sync the HUD mute button and M key.
```
- **Verify:** Unmuting plays crisp, pleasant, non-clipping audio; muting silences everything instantly and persists across page refresh.

---

### Phase 19 — Edge-Case Hardening, Playtest Tuning & Verification
- **Budget:** 35 min (10:50–11:25)
- **Files:** Targeted fixes across `js/`
- **Prompt:**
```text
[Phase 19/20 - Edge-Case Hardening & QA Pass]
Perform a focused bug hunt and balance pass across the entire Bridge Racer codebase:
1. Verify bridge collapse edge case: standing on a bridge right as it collapses reliably drops the player and sets "Bridge collapsed!" (never traps the player floating).
2. Verify restart spam safety: rapidly pressing R or clicking Restart cannot leak loops, duplicate event listeners, retain old floating popups, or carry Level 2 state back to Level 1.
3. Verify timer accuracy: pausing freezes the countdown timer completely; resuming continues cleanly; losing stops the timer immediately.
4. Verify player stuck/clipping: test every platform corner and bridge edge in both Level 1 and Level 2 to ensure zero snagging or accidental tunneling.
5. Verify focus/blur: pressing Alt-Tab while moving stops movement cleanly on return (optional auto-pause on blur when PLAYING).
6. Tune Level 1 & Level 2 bridge durations, jump clearances, and timers so both levels feel fair, exciting, and reliably winnable.
Fix any bugs found with minimal, surgical changes and report each fix.
```
- **Verify:** Run a full clean playthrough: Title → Level 1 Win → Level 2 Win → Play Again → Lose by Gap → Lose by Collapse → Lose by Drone → Lose by Timer → Mid-Run Restart.

---

### Phase 20 — Title Screen, UX Polish, Accessibility & README
- **Budget:** 35 min (11:25–12:00)
- **Files:** `index.html`, `css/styles.css`, `js/ui/hud.js`, `js/game/renderer.js`, `README.md`
- **Prompt:**
```text
[Phase 20/20 - Final UX Polish & Documentation]
Put the finishing polish on Bridge Racer and document it:
- Polished MENU overlay floating over the live animated Level 1 canvas (subtle ambient particles + idle finish gate shimmer) with:
  - Stylized "BRIDGE RACER" title and 1-line tagline ("Trigger temporary bridges. Beat the clock.")
  - Compact visual controls strip (A/D or Arrows: Move • W/Space: Jump • E or 1–4 / Click: Trigger Bridge • R: Restart • P: Pause • M: Mute)
  - Prominent "Start Race [Enter]" button (plus optional "Level Select: 1 | 2" quick-play buttons)
- Accessibility & responsiveness polish: clear focus-visible outlines on all buttons, good color contrast, aria-labels on icon buttons, graceful scaling on smaller laptop screens (e.g. 1280x720 and 1366x768)
- Create README.md with: project overview, how to run locally (VS Code Live Server / python -m http.server), controls table, game mechanics & scoring summary, level overview (Level 1 vs Level 2), folder structure, and how to add a Level 3 using levelData.js.
```
- **Verify:** Fresh browser load presents an inviting, readable title screen; clicking Start or pressing Enter jumps straight into crisp 60 FPS gameplay.

---

## 5. Final Sign-Off Checklist

- [ ] Temporary bridges trigger reliably via `E`/`F`/`Shift`/`B`, number keys `1–4`, and mouse click.
- [ ] Bridges visibly telegraph `DEPLOYING` → `ACTIVE` → `WARNING` → `COLLAPSING` → `COOLDOWN`.
- [ ] Single-screen `1280×720` layout with zero camera scrolling and zero browser scrollbars.
- [ ] Animated player sprite aligns cleanly with AABB collision hitbox.
- [ ] Score, Best Score, Timer, Level indicator, and Restart button stay clearly visible in HUD.
- [ ] Win, Level Clear, and Lose states all display clear reason, stats, and working replay/next buttons.
- [ ] Both Level 1 and Level 2 are fully playable and meaningfully escalate in difficulty.
- [ ] Zero console errors or warnings during full run and rapid restarts.
