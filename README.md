# Frontiers — World Command

**Free to use · Proprietary software.** You may use the app and its authorized releases at no charge. All rights to the original code and project materials are reserved. See the [license](LICENSE).

Play [Frontiers in your browser](https://wolfeusmishra.github.io/Frontiers-Play/). No install is needed. The game runs offline after it has loaded once.

An offline, real-time strategy game prototype for desktop and mobile browsers. Lead a fictional country through a staged world campaign using original maps and insignia.

## Start

Install Node.js 18 or newer, then run

```sh
npm start
```

Open http://127.0.0.1:4173 in your browser. You can also open `index.html` directly on desktop for play. For iOS installation and offline caching, host the folder on HTTPS, open it in Safari, then use Share → Add to Home Screen. The service worker caches the game after the first successful load. Browser storage must be enabled for saves.

## GitHub Pages

GitHub Actions runs the simulation tests and publishes the browser game to [GitHub Pages](https://wolfeusmishra.github.io/Frontiers-Play/) whenever `main` changes. The game supports desktop and mobile browsers, including Safari on iPhone. On iOS, Safari can add it to the Home Screen.

The repository stores the game source and its playtest notes. The Releases panel is for versioned source snapshots. The live browser game is deployed through GitHub Pages.

## Play

Choose a starting country from the opening menu. Each map contains 20 countries. Drag your insignia to a neighboring territory to send troops, or select a friendly territory and a target and use the send button. Adjust the share before sending. Drag to friendly land to transfer troops. Select a held territory to upgrade its army production or economy.

Floating labels show troops at home and update during combat. Sending troops immediately reduces the home count. Select or hover over a country to see its incoming and outgoing troops. A pulsing red ring marks an attack on your territory.

Use the quick share buttons or slider to choose how many troops to send. Selecting a target shows the route and an estimate based on its current garrison. The estimate can change as troops grow or move. On touch screens, tap a friendly source and then a target. To transfer to another friendly territory, tap Choose destination first. Battle notices can focus the map on the affected country.

Troops clash one for one. Only troops at home defend a territory, and surviving attackers capture it. Each held territory produces troops and income every five seconds, up to 8,000 troops per territory. Captures yield loot. Rivals act independently and can attack while your troops are away.

Secure all 20 territories to advance. Your treasury and previously conquered territories continue growing. On the next map, choose a reserve base and send troops to a marked landing site. If you lose your foothold, retry from the map checkpoint. The campaign spans 12 continents and 120 maps.

Pan by dragging empty space, zoom with the wheel or pinch, and use the minimap to navigate. Pause with the button or Space. The command log records orders and updates. Use Menu to pause, resume or start a new campaign. Progress saves locally.

## Development

- `world.js` generates the maps and runs the simulation.
- `emblems.js` draws the country insignia.
- `tactics.js` calculates live troop activity and order estimates.
- `frontier-ui.js` handles drawing, input and saves.
- `frontier-ui.css` styles the responsive interface.
- `sw.js` provides offline caching.
- `PLAYTEST.md` records the reference comparison and verification.
- `scripts/prepare-site.js` assembles the browser files for Pages.

Run `npm test` for simulation tests and `npm run playtest` for scripted campaign playthroughs.
