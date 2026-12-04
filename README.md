# Mon Café

A simple, mobile-first Progressive Web App (PWA) for counting hot drinks in French.

**Live site:** https://deodatobastos.github.io/mon-cafe/

## Drinks Tracked

- Café simple
- Cappuccino
- Double
- Crème
- Allongé
- Thé
- Chocolat chaud

## Features

- One-tap counting (`+` / `-` and tap-to-increment cards) with a live **Total servi** count, live total cost in EUR, editable per-drink prices (`€`), and a reset confirmation dialog.
- Automatic system language detection with a manual switcher for French (`FR`), English (`EN`), Portuguese (`PT`), German (`DE`), and Spanish (`ES`), translating both UI controls and drink names.
- Light (**Bistrot Parisien**) and dark (**Espresso Noir**) themes via the moon/sun button.
- Works offline as an installable mobile PWA (`Add to Home Screen`), saving counts in `localStorage`.
- Optional self-hosted Node.js server mode (`data/counts.json`) with automatic background sync across devices (for example over Tailscale).

## Local Development

```bash
npm install
npm start
```

By default, the server listens on `http://127.0.0.1:3456`. Override with `PORT=<port>` or `HOST=<host>`.

Run the test suite:

```bash
npm test
```

## Self-Hosting with Tailscale (Optional)

To share the same counts across your own devices over Tailscale HTTPS:

```bash
tailscale serve --bg --https=8443 http://127.0.0.1:3456
```

A sample `systemd` user unit is included in `deploy/mon-cafe.service`.
