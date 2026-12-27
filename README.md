# Dudley Downhill

**Play it: https://daytonanl.github.io/dudley-downhill/**

An ad-free launch, roll, smash and upgrade game for phones. It runs in the browser, so there is nothing to install. No ads, tickets, timers, logins or purchases.

## Play it on your Mac

Needs [Node.js](https://nodejs.org) 22 or newer. In this folder:

```bash
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

## Play it on your phone from your Mac

With `npm run dev` running and the phone on the same Wi-Fi, open the "Network" address it prints (like `http://192.168.1.20:5173`). Offline play only works from a real `https://` address.

## Put it online

```bash
npm run build
```

`npm run deploy` tests and builds the game and puts it on GitHub Pages (the `gh-pages` branch). To use another host, upload everything in `dist/` to any static web host with `https`. After one visit the game works offline. `npm run single` makes a one-file version in `dist-single/`, which has no offline support of its own.

## How to play

- Pull the rock back and let go. Pull sideways to aim. The Launch button is a quick shot at 85% pull.
- Swipe left or right to steer, and keep swiping to keep turning. Arrow keys work too.
- People stroll across the path and run away when the rock comes close. Swipe after them and bump them for coins: they tumble, get up and wave. A rare tycoon in a bright blue suit is worth eight times as much.
- A red ring means the rock cannot break that object at its current speed. Bumpers, including the red ones that slide across the path, only break during Kimia power.
- Smashing things fills the Kimia power meter. When it is full, tap anywhere: a golden shockwave clears the way, and for a moment nothing can stop the rock, not even bumpers.
- Three small goals are always waiting. Finishing one pays coins and brings a new one. Tap the goals to swap one you do not like.
- There are seven slopes, each harder than the last. The buildings and statues beside the path are scenery and cannot be hit.
- Finish a slope to unlock the next one. Upgrades and coins carry over, and you can go back at any time.

## Saved progress

Progress is kept on the phone itself, separately for each person, in two places in the browser's storage. If one is lost or damaged, the game restores it from the other. Nothing is sent anywhere. Clearing browser data erases it, and Safari can clear it after about 7 days without a visit unless the game is added to the Home Screen. Settings > "Move or back up progress" gives a code to restore it anywhere. In a private tab progress may not be kept. When the game runs inside another site's page, such as a shared Claude link, phone browsers can also forget it, so host it at its own address if saving matters.

## Changing the game

| What | Where |
|---|---|
| Slopes, objects, prices, skins | `src/data.js` |
| Upgrade strength, saving | `src/economy.js` |
| Physics, layouts, controls feel | `src/sim.js` |
| Goals | `src/goals.js` |
| Models and rock looks | `src/models.js` |
| Scenery pictures | `src/scenery/`, sizes in `src/data.js` |
| Camera, particles, lighting | `src/view.js` |
| Screens and input | `src/main.js`, `index.html`, `src/style.css` |
| Sounds | `src/audio.js` |

`npm test` checks the rules. `npm run balance` lets an automatic player finish the game and prints the pacing, so run it after changing prices or physics. `npm run check` tests touch, saving and offline play while `npm run preview` is running.
