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

- One-tap counting (`+` / `-` and tap-to-increment cards) with a live **Total servi** counter and reset confirmation dialog.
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
