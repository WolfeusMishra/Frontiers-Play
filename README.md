# Frontiers — World Command

Play the public build at [Frontiers-Play](https://onlineanuragmishra.github.io/Frontiers-Play/). The deployed game includes an Android APK download.

An offline, real-time strategy game prototype for desktop and mobile browsers. Lead a fictional country through a staged world campaign using original maps and insignia.

## Start

Install Node.js 18 or newer, then run

```sh
npm start
```

Open http://127.0.0.1:4173 in your browser. You can also open `index.html` directly on desktop for play. For iOS installation and offline caching, host the folder on HTTPS, open it in Safari, then use Share → Add to Home Screen. The service worker caches the game after the first successful load. Browser storage must be enabled for saves.

## Android and GitHub Pages

The Android app bundles the game and runs offline in a WebView. It requires Android 8 or later and a current Android System WebView. The GitHub Actions workflow builds a debug-signed APK and uploads it as the `frontiers-android-debug` artifact. When Pages is enabled, the same APK is also available from the web game's download button.

To build locally, install JDK 17, Gradle 8.9 and Android SDK platform 35 with build tools 35.0.0, then run

```sh
gradle -p android :app:assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Debug signing keys can differ between builds, so Android may require uninstalling an earlier debug build before installing another. A production release needs a maintained signing key.

For Pages, select GitHub Actions as the publishing source under Settings → Pages. Private repository Pages availability depends on the GitHub plan. The workflow skips deployment when Pages is unavailable and still builds the APK.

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

Run `npm test` for simulation tests and `npm run playtest` for scripted campaign playthroughs.
