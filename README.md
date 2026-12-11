# 99G1C: 99Gamblers1Claude

A play-money casino that runs entirely in the browser: one HTML file, no frameworks, no server needed to play. It ships four games that share one balance.

**Play it:** https://kuba9284.github.io/casino-yes-addiction/

> Play money only. Nothing here is real gambling and nothing can be cashed out. 18+.

## Games

| Game | What it is |
| --- | --- |
| **Intro page** | A scroll-driven landing story shown first on every visit with ten scenes: title, slots, jackpots and the lucky wheel, blackjack and roulette, cats and plinko, Classic 777, the mega machine, real coins, online leaderboards (sample names) and a call to action. The mouse wheel, a swipe or the arrow keys change the scene (stripe-wipe transition, light sweep, chime). Visuals tilt toward your finger, depth layers drift behind, a sparkle trail follows the pointer, and tapping a visual plays it: respin the slots, spin the wheel, drop a coin (with the recorded clink), shuffle the leaderboard. "Enter the casino" is always visible at the top and opens the normal home page. Skipped automatically in automated browsers (`#nointro` skips it, `#intro` forces it). |
| **Slots** | A coin acceptor above the reels and a payout tray below them: every spin starts with a coin flying from the spin button into the slot (animation + sounds), and every win spits coins out (a drop, cascade, spray, fountain, coin rain or a gem-filled jackpot storm depending on the win size) that pile up under a running payout counter, with "WINNER" lamps, light beams on the big wins, and then fly into the balance (the old coins from the screen sides only appear if the coin slot is switched off). On by default, switch in Settings > Sound. 5 reels, 20 lines, wilds, scatters, free spins, a lucky wheel and a progressive jackpot ladder (mini, minor, major, mega, grand). |
| **Blackjack** | 3 to 2 payout, dealer stands on 17, double, split (up to four hands), insurance, late surrender and a win streak bonus. |
| **Roulette** | European wheel with a single zero. Straight, split, street, trio, corner, six line, column, dozen and even-money bets. Long-run return 97.3%. |
| **Plinko** | Drop a glowing ball through 8 to 16 rows of pegs. Low, medium and high risk tables (about 97% fair return; the default luck preset tilts the odds so players win about 145% over time, configurable in the debug tab), a short cooldown between balls (extra clicks queue), multi-ball, auto drop, 1x to 3x speed, combo and hot-streak effects. The slot is decided at the drop and the animation follows that path. |
| **Classic 777** | Lobby game, deliberately expensive and absurdly generous: a one arm bandit with 3 reels, one payline, a real pull lever (tap the PULL button or drag the lever down), an AUTO mode, reels that spin downward, and coin labels that show the real cost of a pull ($250K, $1M, $5M, $25M) with the prize for that coin in the paytable, a coin acceptor on top and a payout tray at the bottom. One coin per pull, in four sizes ($250K, $1M, $5M, $25M). Three sevens pay 7,777x, diamonds 1,200x, bells 350x, bars 160x, lemons 80x, cherries 40x, plums 25x, plus pairs and single cherries/sevens; about 78% of pulls win and the return is roughly 590%. The third reel slows down in anticipation when the first two could complete a big line. Wins use the tiered coin payout show with the real recorded coin clink sound. |
| **Mega 20x26** | Admin gift, not in the lobby, drawn with the same SVG icons as the normal machine: asks the player "Are you crazy?", then zooms out to a portrait 20 reel x 26 row machine (520 symbols per spin) with a mini map and four zoom levels. Chains of one symbol pay from reel 1, wilds substitute, scatters add spins. Reels move like the normal machine (pull-back, acceleration, blur, ease-out landing, overshoot, scatter anticipation). Deliberately absurd (frenzy mode): the symbol mix is rigged towards rich symbols and wilds and a spin is re-rolled until it pays at least 2,500x bet, so every spin wins about 6 chains and averages roughly 15,000x bet; a full 20-seven jackpot (capped at 20,000x per chain) lands about 1 spin in 3. Balances are clamped below the leaderboard's 1e18 limit. |
| **Cat Racing** | Six cats per race from a stable of twelve, with moods and form. Win, place, show, quinella, exacta and trifecta at fixed odds. Photo finishes. |

Wins use a shared presentation (WIN, BIG WIN, SUPER WIN, MEGA WIN, JACKPOT) with counting amounts, confetti and coin showers.

## Features

- **Mobile first.** The page never scrolls or zooms, game screens fit a phone without scrolling, and inputs stay at 16 px so iOS does not zoom.
- **Audio.** Most sound effects and music are generated with the Web Audio API. The optional admin-triggered cinematic sequence also references two MP3 files; see [THIRD_PARTY_ASSETS.md](THIRD_PARTY_ASSETS.md) for their origin and rights notes.
- **Backgrounds.** Emerald felt, Midnight blue, Burgundy velvet, Sunset lounge, Noir and gold, Neon grid, Starry night.
- **Haptics.** Vibration on taps, spins, reel stops, wins, big wins and shakes (Android and other browsers with `navigator.vibrate`. iPhone Safari has no vibration API, so on iOS 17.4+ the game falls back to a hidden `<input type=checkbox switch>` toggle that gives a light haptic tick; it is lighter than Android vibration and depends on the iOS version). Can be turned off in Settings, Play.
- **Progress.** Daily bonus, levels, missions and stats are saved in `localStorage`.
- **Optional online mode.** Leaderboards, a live win feed and (optionally) an email account so the same progress follows you across two devices.
- **Luck presets.** Slot odds can be tuned from the debug menu (default is the "Fun" preset, about 150% return).

Settings (menu button) are split into Sound, Display, Play and Account tabs, plus an Admin tab for the owner. The debug menu (owner only) opens by double-clicking or double-tapping any logo; it has Overview, Slots, Luck, Money, Blackjack, Roulette, Cats, Plinko, Icons and Admin tabs and jumps to the tab of the game you are in. Backgrounds are animated.

## Online mode and security

Online features use a Firebase Realtime Database plus Firebase Authentication (project `g1c-4b741`). Without them the game works fully offline.

- Every player is signed in **anonymously** in the background. Their leaderboard row, live state and commands live under their own user id.
- **Email accounts** are real Firebase email/password accounts. The Firebase password is the existing PBKDF2 output of the player's password, so nobody has to change or retype anything. Saves of email accounts live in `/private/<uid>`, readable and writable only by that user.
- Old accounts in `/acct` stay readable (by exact key only, never listable, never writable) until each is converted, which happens silently on a logged-in device or at the next login.
- **One person, one leaderboard row.** A row can only be deleted by the user that wrote it, so a device retires its old row (`faRetire`) before it stops being that user (login, logout, account switch), and a failed or throttled token refresh never creates a new user. Rows that still share a username are hidden as ghosts (the freshest wins) and the admin can delete them in the debug Admin tab, Ghost accounts (rules allow admins to delete, never edit, a player row).
- **Admin rights** are a list in the database, `/admins/<uid>: true`, that can only be edited in the Firebase console. Remote commands are additionally signed (ECDSA), so a stolen database login alone is not enough to control a player.
- Rules enforce who may read or write what and validate types and sizes. See `database.rules.json`. The Web API key in the code is public by design.

### One-time Firebase setup

1. Authentication, Sign-in method: enable **Email/Password** and **Anonymous**.
2. Realtime Database, Rules: paste the contents of `database.rules.json` and publish. Do this **after** players have opened the updated game once, because players running an older version are refused by the strict rules.
3. Sign in once with your own email in the game (Settings, Account). Open Settings, Admin, copy "Your user ID", then in the console add `admins/<that id>` with the value `true`.
4. Optional hardening: in Google Cloud Console, Credentials, restrict the Web API key to the website `https://kuba9284.github.io/*` and to the Identity Toolkit API.
5. When every friend has converted, delete the old `/acct` node.

Known limits: leaderboard and feed values are reported by each player's browser and cannot be proven; rules only bound them. Rules cannot rate-limit, so someone with an account can still post many valid feed items.

## Build from source

The deployed `index.html` is generated. Edit the files in `src/` and rebuild:

```bash
python3 src/build.py      # writes index.html at the repository root
```

Requirements: Python 3 only. No `npm install`. To check the result parses, extract the last `<script>` block and run it through `new Function(...)` in Node, or open it in a browser.

GitHub Pages serves `index.html` from `main` using `.github/workflows/pages.yml`. If a deploy fails with "No artifacts named github-pages", re-run the workflow; it is a transient GitHub-side error.

## Project layout

```
index.html                 generated, served by GitHub Pages
src/gilded-sevens.html     page shell and slot markup
src/v3.js, v3.css          core: state, slots engine, sound, UI, settings
src/bj.js, bj.css          blackjack
src/games.js, games.css    roulette, cat racing, shared game screens, backgrounds
src/plinko.js, plinko.css  plinko game and its debug tab
src/mega.js, mega.css      mega 20x26 machine (admin gift)
src/online.js              leaderboards, feed, accounts
src/admin.js               live control and debug tooling
src/admin_pub.json         public key used to verify admin commands
src/build.py               assembles everything into one file
database.rules.json        secure Realtime Database rules
tests/                     rules simulator, rules tests and a local Auth+database mock
LICENSE                    proprietary license for project-owned material
THIRD_PARTY_ASSETS.md      notes on externally sourced/generated audio
xcool.mp3, lightning.mp3   audio referenced by cinematic effects
ARCHITECTURE.md            how it fits together
AGENTS.md                  rules for AI coding agents working on this repo
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for design details and [AGENTS.md](AGENTS.md) before changing code with an AI agent.

## License

Copyright (c) 2026 Kuba9284. All rights reserved. This is **not** an open-source project. The proprietary license applies only to project-owned material; third-party assets have separate rights and permissions. You may play the game and read the code for personal study, subject to GitHub's platform terms. See [LICENSE](LICENSE) and [THIRD_PARTY_ASSETS.md](THIRD_PARTY_ASSETS.md).
