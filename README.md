# Super Split

A simple white landing page with a fixed blue pixel-fish pond and a QR card. The left half scrolls while the right panel stays fixed. On phones, the pond sits below the short introduction in the normal page flow.

## Run locally

```sh
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). No installation, dependencies, build step, or remote services are required. The server binds only to this computer.

## Files

- `index.html` — page content, QR card, and sample WhatsApp conversations.
- `styles.css` — split layout and responsive styling.
- `pond.js` — original Canvas animation: pixel fish, circling school, pointer/touch repulsion, water grain, and ripples.
- `app.js` — conversation examples and preview buttons.
- `config.js` — WhatsApp destination and QR image path.
- `assets/qr-preview.svg` — a real QR that encodes **preview text**, not a phone number or website.
- `scripts/serve.mjs` — a local server with caching disabled while developing.

The repository contains the current pixel-pond frontend. Earlier local design explorations and generated previews are excluded from version control.

## QR and WhatsApp

The QR is deliberately a dummy, as requested. The “Try Super Split” buttons display a preview message and do not open WhatsApp yet.

When the real destination is ready, set `whatsappUrl` in `config.js` to the `https://wa.me/…` link and replace the QR SVG with a code encoding that exact URL. Both changes are necessary. Point `qrImage` to the replacement SVG if its filename changes.

## Art direction

The supplied split-screen recording informs the layout. The second recording informs the blue-and-white circling fish composition. The animation is original procedural code, with no video, image download, or external library. Fish move away from a mouse pointer or touch, then drift back into the school. The QR remains on a stable white card above the animation.

The left side is a first-pass content scaffold. Its switchable conversations illustrate group expenses and personal queries; they are not connected to a backend.

Use `PIXEL_SIZE`, `FISH_COUNT`, the fish parameters, and the `makeWater()` palette in `pond.js` to change the pond. The motion button pauses it; reduced-motion preferences start it still. Rendering stops in a background tab.

## Checks

```sh
npm run check
```

The frontend has no backend, live WhatsApp integration, storage, or payment functionality.
