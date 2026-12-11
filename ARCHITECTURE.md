# Architecture

99G1C is a single-page app delivered as **one HTML file** with inline CSS and JavaScript. There is no framework, no bundler and no runtime dependency. A small Python script concatenates the sources.

## Build pipeline

`src/build.py` reads the page shell `src/gilded-sevens.html`, patches its markup, and produces one document:

1. HTML head and body are taken from the shell and patched with `rep(old, new)` (asserting each anchor exists).
2. CSS is appended in order: `v3.css`, `bj.css`, `games.css`, `plinko.css`, `mega.css`.
3. JavaScript starts from `v3.js`. Two markers are replaced by splicing in other modules:
   - `/*@@BJ@@*/` becomes `bj.js`, `games.js`, `plinko.js`, `mega.js`, `classic.js`, then `intro.js`.
   - `/*@@ONLINE@@*/` becomes `online.js` followed by `admin.js`. In `admin.js` the placeholder `/*@@ADMPUB@@*/null` is replaced by the public key from `admin_pub.json`.
4. The result is written to `src/99g1c.html` (a fragment, git-ignored) and wrapped into `index.html` with a minimal head.

Because everything lands in one `<script>`, **all modules share one scope**. Function declarations are hoisted, but `const`/`let` at top level are not: a module may only use another module's constants at call time, never at load time before they are defined.

## Runtime state

| Object | Purpose | Persisted |
| --- | --- | --- |
| `state` | Live balance (`bal`), displayed balance (`balShown`), bet, flags such as `busy`, `presId` | partly |
| `ui` | Preferences: nickname, volumes, `mstyle`, `bg`, `gfx`, Firebase URL (`fb`), player id (`pid`), email account (`acct`) | yes |
| `S` | Statistics and per-game counters (spins, hands, races, paid, wagered, history) | yes |
| `cfg` | Slot tuning: assist, bonus, boost, near-miss, wild and scatter multipliers, meter speed | preset id only |
| `game` | Current screen: `lobby`, `slots`, `bj`, `rl`, `cr` | no |

Saves live in `localStorage` under `99g1c-v1` as `{bal, ui, S, preset, pv, ...}`. `pv` is a preset version: saves older than `pv: 2` are moved to the "Fun" preset once. `save()` is debounced by callers and is a no-op after account deletion (`window.__g1cDeleted`).

All games spend and credit `state.bal` directly, using integer amounts, then call `renderHUD()`, `lobbyStats()` and `save()`.

## Screens and game switching

The lobby is `#welcome`. Slots live in `#stage`, blackjack in `#bj`, and roulette and cat racing are full-screen `.gm` overlays (`#rl`, `#cr`) mounted by `gmMount()` in `games.js`. `enterGame(g)` (blackjack module) and `gmEnter(g)` show one screen and hide the rest. The shared win banner, flash, ring and rays elements are moved into the current screen's fx host so the same presentation code works everywhere.

Mobile behaviour is handled by the `mobileLock` block in `v3.js`: it fixes `html`/`body`, blocks gestures and touch scrolling outside elements matched by `SCROLLERS`, and follows the visual viewport (`--vvh`, `--vvt`) so the keyboard never pans the page.

## Slots engine

- A seeded generator `R()` drives outcomes; `vis()` and `vr()` are the visual-only streams. Spins are therefore reproducible from `RS`.
- `admPredict` re-runs the engine to forecast the next spins exactly.
- Outcomes can be forced by a code queue: `J` (line jackpot), `L`, `M:<mode>`, `P:<tier>`, `G:<ICON>` (all 15 cells), `R:<ICON>` (five in a row).
- Presentation is tiered by `tierOf(pay, bet)`: win, nice, big, super, mega, jackpot. `present()` runs the slot version; `gmWin()` runs the same banner, shake, coin and ray effects for the other games.

## Blackjack

`bj.js` keeps its own state object (`bj`): shoe, hands, phase (`bet`, `play`, `dealer`, `settle`), streak and forcing flags. Actions go through `bjAct(k)` for `hit`, `stand`, `double`, `split` and `surrender`; `bjNext()` advances hands and `bjDealer()` plays the dealer; `bjFinish()` settles every hand (`bj` pays 2.5x, win 2x, push 1x, surrender 0.5x), applies streak bonus, then calls the shared win animation for big results. `bjSnap()` exports a compact snapshot for live mirroring.

## Plinko

`plinko.js` mounts `#pl` (a `.gm` overlay) and a wide lobby tile. `plTable(risk,rows)` builds the multiplier table from an edge value and a shape exponent chosen so the fair return is about 97% (the player-facing default is a luck tilt of 145%: `plTilt`/`plLuckSlot`, stored as `ui.pl.lk`; `PLK.table/rtp/sim` are exposed for tests). `plDrop()` decides the slot first (binomial path, or `GMF.pl` when forced), computes the payout and then animates the ball along that path; landing credits the balance and queues `gmWin` for big hits. Several balls can be in flight, so `gmBusy()` counts them. Risk, rows, bet, speed and luck are stored in `ui.pl`. A cooldown (`plCd`, 560 ms divided by speed) separates drops; clicks during it fill a queue (`plPress`, drained by `plPump`).

## Mega 20x26

`mega.js` mounts `#mega`, a full-screen overlay with a canvas. The pure core (`mgGrid`, `mgEval`, `mgPay`, `mgForced`) is separate from rendering and exposed as `MGK` for tests. A win is a chain of one symbol starting on reel 1 (any of 50 rows) that may step one row per reel; wilds substitute from reel 2; 14+ scatters pay and add spins; a full 20 reel chain of sevens is the capped jackpot. Camera centre is in cell units, drawing is culled to the visible cells, a mini map handles jumping around the 50 row board. The admin command `{k:'mega',n}` (n clamped to 1-500) only calls `megaOffer`, which needs the player to accept the "Are you crazy?" dialog; `ui.mg` lets an unfinished gift resume.

## Debug panel

The panel (`#debug`) opens only through a double-click or double-tap on a logo (`dbgLogo` in `v3.js`) and only for the admin (`olLocked()`). Tabs are built in `dbgTabs`; per-game tabs fill their pane through the `window.DBG` helper (`grp`, `btn`, `status`, `chk`, `kv`, `note`). Forcing state lives in `GMF` (`rl`, `cr`, `pl` plus `*Sticky` and `crPhoto`) and the panes redraw through `__dbgRefresh()`.

## Roulette

- Wheel order is the European sequence in `RL_ORDER`; `rlCover(key)` expands a bet key (`n:17`, `s:17,20`, `c:...`, `col:2`, `doz:1`, `eo:red`) into the numbers it covers, and `RL_PAY` gives the profit multiple.
- `rlResolve(bets, n)` is a pure function returning the total return for a result. Every bet type has expected return exactly 36/37.
- A spin draws `n` first (or takes `GMF.rl`), then animates the ball so it lands in that pocket: the ball angle follows `E + A * (1 - t/T)^2.2` against a constant-speed wheel, so the end position relative to the wheel is the drawn pocket.
- The betting table is a CSS grid with absolutely positioned junction buttons for splits, streets, corners and six lines.

## Cat racing

- **Outcome first.** Each cat has a hidden strength `s = exp(score / 14)` from speed, stamina, zoom, mood, recent form and noise. Probabilities are `p_i = s_i / sum(s)`. The finishing order is drawn once with a Plackett-Luce sequence draw, then the animation is built to match it.
- **Odds.** Win, place, show, quinella, exacta and trifecta probabilities come from the Harville model over all permutations. Posted odds are `1 / (p * (1 + margin))`, rounded down to a ladder, so the margins are 10 to 16 percent.
- **Animation.** Each cat has a finish time (`F`) derived from its rank. Position is a smooth curve with an exponent and wobble that still reaches 1.0 exactly at `F`, so cats can swap places mid-race but never change the final order. A few cats take a short mid-race dip that vanishes before the finish. Photo finishes slow the clock.
- Bets resolve in `crFinish()` from the drawn order only.

## Sound

`Snd` is an IIFE around one `AudioContext` with buses for effects, music and reverb. Effects use `tone()` and `nb()` (noise bursts). Music is a step sequencer at 12 steps per bar (a triplet grid): `playStep` is the jazz generator, `playAlt` implements the other styles (lounge, synthwave, ragtime, ambient) from a four-chord progression each. `Snd.setStyle(id)` switches styles live. Longer cinematic music is streamed from `xcool.mp3` and `lightning.mp3` by `admLoad`.

## Online layer

All online features are optional and use the Realtime Database REST API (Server-Sent Events for streams) and the Firebase Authentication REST API. There is no SDK.

| Path | Content | Access (see `database.rules.json`) |
| --- | --- | --- |
| `/players/<uid>` | Leaderboard row | read: signed in; write: owner, validated |
| `/feed/<id>` | Big wins | read: signed in; create only, validated |
| `/live/<uid>` | Heartbeat and state mirror | write: owner; read: admin |
| `/cmd/<uid>/<id>` | Signed remote commands | write: admin; read: owner and admin; owner may delete |
| `/logins/<id>` | Login events | create: signed in, validated; read: admin |
| `/cfg` | Shared icon pack | write: admin; read: signed in |
| `/private/<uid>` | Email account save copy | owner only |
| `/admins/<uid>` | Admin list | console only |
| `/acct/<hash>` | Legacy accounts (transitional) | read by exact key, never listable, never writable |

### Authentication

`faTok()` returns a Firebase ID token, refreshing it or creating an anonymous account when needed. `olRest()` and `fbStream()` append it as `?auth=`. After sign-in `ui.pid` is set to the user id, so every path above is keyed by uid and the rules compare `auth.uid` to the key. Without `FB_KEY` (or without a database URL) the code falls back to the old open behaviour.

### Email accounts and migration

An email login is a Firebase email/password user; the password is the PBKDF2 output `acPw(email, password)` (64 hex characters), so existing passwords keep working unchanged. `acMigrate()` converts a device that was logged in under the old system silently (sign in or sign up with its stored email and derived secret, copy the save to `/private/<uid>`, then discard the stored secret). `faLogin()` handles manual logins: it tries Firebase, falls back to the legacy `/acct` record to verify the old hash, and creates the Firebase user on success. Devices of one account share one uid, so a separate per-device id (`ui.dev`) decides whether a remote save is newer than "this device".

### Remote control

Commands in `/cmd/<uid>` can only be written by an admin (rules) and are also signed with ECDSA P-256 against the public key in `admin.js`; the private key is never in this repository. Players on the Claude artifact join both the artifact room and the Firebase channel, so the admin sees players on either site. If Firebase refuses `/live` to the admin (the signed-in user id is not listed under `/admins`) the admin tab shows the id and the exact console step. Commands older than 60 seconds wait for the next user gesture, may be queued up to 14 days, and are protected from replay by a signature log. Debug tooling is hidden from online play unless the owner's nickname is used (`olLocked`); that check is only a UI convenience, the rules and signatures are the security boundary.

## Testing

`tests/rules_test.js` runs 50+ access checks against `database.rules.json` using `tests/rules_sim.js`, a small rules simulator (the official emulator could not be downloaded in the build sandbox, so treat it as a close approximation and re-check in the Firebase Rules Playground). `tests/mock2.js` is a local Auth + database mock that enforces the same rules for browser tests.

There is no test runner in the repository. Changes are verified with Playwright against a locally served build and a small in-memory mock of the Firebase REST API: forced results through `window.GMF` (roulette number, cat order), screenshots at phone sizes (390x844, 375x667) and checks that no `pageerror` fires. Pure functions (`rlResolve`, odds, Harville probabilities) are worth testing in Node with an extracted copy.

## Known limits

- The RNG is client side, so none of this is secure against a determined player; it is a toy.
- Cat races are private to each player. A shared table would conflict with per-player forcing.
- Values reported by clients (balances, wins) cannot be verified.

`classic.js` mounts `#classic`, a full-screen overlay (z-index 120) with `#clSlot` (coin acceptor), `#clWin` (3 reel window, WAAPI strip animation), `#clTray` and a lever. It reuses `coinInsert(false, ex)` and `coinPayout(pay, bet, false, ex)` from `v3.js` by passing its own element set (`ex`); while it is open `body.clOn` lifts the coin effects above the overlay. `clEval` is the pure payout function (exposed with `clRnd` as `window.CLK`). It does not touch the slots stats that drive the drawdown assist, and the balance is clamped below 9e17.

`intro.js` builds `#intro` (z-index 300) on load. It captures wheel, touch and key input (scene changes with a lock against trackpad inertia), shows a fixed "Enter the casino" button, and on enter plays a short exit animation and removes itself, leaving `#welcome` as the home page. It does nothing when `navigator.webdriver` is set (tests), unless the hash is `#intro`.

Intro immersion: pointer/finger parallax (`--mx/--my` drive tilt, beams and a glow), letter-by-letter titles, count-up stat pills, a light sweep and a stage kick on every scene change, and looping reel scenes (slots and Classic 777) that spin, land on sevens and fire a win burst. The Classic lever is a child of `#clCab`, so it moves with every shake, and it follows the finger while dragged. All lobby tiles are forced square in `classic.css`.

The coin payout show no longer draws its own running total (`tk` is detached): the win banner is the only counter on slots and Classic 777. Lobby tiles are enlarged in `classic.css` (full width up to 520px, bigger icons).

Intro scenes are addressed by id (`I[id]`), so new scenes only need an entry in `SC` plus an optional branch in `startScene`. Interactions: `tap(x,y,inVis)` runs on a touch or mouse tap that did not move (ripple plus a scene-specific poke); `trail()` follows the pointer; `.inWipe` bars play on every scene change; an idle timer nudges the scroll hint after 6.5 s.
