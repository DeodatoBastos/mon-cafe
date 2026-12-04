# Mon Café

A lightweight, mobile-first Progressive Web App (PWA) for counting hot drinks and tracking the total amount to pay in euros.

**Live app:** https://deodatobastos.github.io/mon-cafe/

## Drinks and Default Prices

Default prices follow the *Le Monde des Arômes* menu (20cl / Petit) and can be customized anytime via the `€` button in the app:

| Drink (FR) | Default Price |
| :--- | ---: |
| Café simple | 0,80 € |
| Cappuccino | 1,10 € |
| Double | 1,20 € |
| Crème | 1,10 € |
| Allongé | 1,05 € |
| Thé | 0,75 € |
| Chocolat chaud | 1,10 € |

## Features

- **Fast `+` / `-` counting:** Updates immediately with zero delay and ignores accidental taps on drink names or iOS double-tap zoom.
- **Live totals:** Shows both **Total servi** (cup count) and **À payer** (total EUR to pay) side by side, with a reset confirmation dialog.
- **Editable prices (`€`):** Adjust any drink price (supports `.` or `,` decimals), persisted in `localStorage`, with one-tap restore to defaults.
- **Multi-language (`FR`, `EN`, `PT`, `DE`, `ES`):** Automatically adapts to your device language with a manual switcher in the header, translating both controls and drink names while keeping the classic **Mon Café** title.
- **Light and dark themes:** Toggle between **Bistrot Parisien** (light) and **Espresso Noir** (dark) via the moon/sun button.
- **Offline-first PWA:** Installable on Android and iOS (`Add to Home Screen`) with full offline precaching and iOS Home Screen safe-area / top-blur handling.
- **Optional self-hosted sync:** When served by the included zero-dependency Node.js server (`data/counts.json`), counts sync automatically across devices (e.g., over Tailscale) with an offline mutation queue. On static hosting (GitHub Pages), the app switches cleanly to local-only storage.

## Local Development

```bash
npm install
npm start
```

The server listens on `http://127.0.0.1:3456` by default. Override with `PORT=<port>`, `--port <port>`, or `HOST=<host>`.

Run the test suite:

```bash
npm test
```

## Self-Hosting with Tailscale (Optional)

To share the same live counts across your own devices over Tailscale HTTPS:

```bash
tailscale serve --bg --https=8443 http://127.0.0.1:3456
```

A user `systemd` unit is included in `deploy/mon-cafe.service`.
