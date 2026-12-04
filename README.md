# SuperSplit

A clean white landing page with locally hosted Geist typography, a fixed blue pixel-fish pond, and a dark smoky-glass QR card. The left half scrolls while the right panel stays fixed. On phones, the pond sits below the short introduction in the normal page flow.

## Run locally

```sh
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). No installation, dependencies, build step, or remote services are required. The server binds only to this computer.

## Files

- `index.html` — page content, QR card, and sample WhatsApp conversations.
- `styles.css` — split layout, restrained black headline typography, and responsive styling.
- `assets/people-circle.png` — 1,254px transparent six-person logo cutout, cleaned from the supplied screenshot using the built-in image tool; `assets/people-circle-prompt.txt` records the edit brief.
- `pond.js` — native-resolution Canvas renderer with interpolated motion, water grain, and ripples.
- `fish-art.js` — detailed top-down silver-fish sprites: rounded snouts, small eyes, gill lines, shaded scales, fin rays, and forked tails.
- `school.js` — individual swimming dynamics: gradual turns, momentum, neighbour alignment, separation, and smooth pointer/touch avoidance.
- `app.js` — QR scan guidance.
- `smooth-scroll.js` — dependency-free wheel/trackpad smoothing using the supplied response, multiplier, step cap, and settling threshold; native keyboard, touch, nested scrolling, zoom, and reduced-motion behavior are preserved.
- `assets/whatsapp.svg` — the canonical WhatsApp glyph from [Simple Icons](https://github.com/simple-icons/simple-icons/blob/develop/icons/whatsapp.svg), also used inline in the badge and button.
- `config.js` — WhatsApp destination and QR image path.
- `assets/qr-preview.svg` — a light-on-transparent QR that encodes **preview text**, not a phone number or website.
- `assets/fonts/` — locally hosted Geist variable webfonts and their SIL Open Font License.
- `scripts/serve.mjs` — a local server with caching disabled while developing.

The repository contains the current pixel-pond frontend. Earlier local design explorations and generated previews are excluded from version control.

## QR and WhatsApp

The QR is deliberately a dummy, as requested. “Try SuperSplit” focuses the QR, updates the scan instruction, and briefly pulses four corner brackets with a single 480ms QR nudge. On phones it scrolls the pond into view first and starts the shake once the code is visible. The cue restarts on repeated clicks and uses a static highlight for reduced-motion preferences. The camera instruction stays visible after the pulse finishes. It does not open a popup or send a message.

When the real destination is ready, set `whatsappUrl` in `config.js` to the `https://wa.me/…` link and replace the QR SVG with a code encoding that exact URL. Both changes are necessary. Point `qrImage` to the replacement SVG if its filename changes. The current smoky glass uses light modules on a transparent background; preserve a clean quiet zone and sufficient contrast when replacing the code. The buttons continue to guide visitors to the QR.

## Art direction

The supplied split-screen recording informs the layout. The second recording informs the blue-and-white circling fish composition. The animation is original procedural code, with no video, image download, or external library. Fish gently avoid a moving pointer. Clicking or tapping the water startles nearby fish into a fast, smoothly steered escape, then they coast back to normal swimming. The burst persists after touch release and is limited to fish near the splash; clicks on the QR card do not startle them. The QR sits on dark translucent glass with a live backdrop blur. A small part of the school can roam through the centre, so the fish remain softly visible beneath the smoky material.

The lower left side teaches three things through two compact code-native diagrams: keep groups separate, describe an expense naturally, and check a balance in a personal chat. A single static chat shows Goa trip, Flatmates, and Dinner plans in sequence. Each message names its group and people; the reply shows the group and calculated share. There are no tabs, confirmation controls, or separate group views. The personal chat then shows whole-group balances for Goa trip and Flatmates, with individual amounts and totals. These are illustrative examples, not a live WhatsApp interface. There are no device screenshots, feature grids, or long marketing sections.

Use `FISH_ART.scale` and the anatomy/palette in `fish-art.js` to change the fish. The sprites are drawn on a 96 × 48 pixel grid. Use the `makeWater()` palette in `pond.js` to change the water. Adjust population, swimming speed, and steering in `school.js`. Fish follow a loose current and react to one another; their positions are not assigned to fixed circular paths. The simulation advances at 120 Hz, with interpolated rendering and blended tail poses so it stays smooth across display refresh rates. Resizing preserves the school instead of restarting it.

There is no on-page pause control. Reduced-motion preferences start the fish still and replace the QR shake and pulse with a static highlight. Rendering stops in background tabs and when the pond is offscreen.

## Scrolling

The page mounts `smooth-scroll.js` once as an ES module. It adapts the supplied React component to this buildless site with no framework or library. Global CSS scrolling is `auto` so it does not compete with the animation. Keyboard, touch/pointer input, and resize stop wheel momentum; nested scroll containers and zoom/horizontal gestures stay native. Reduced-motion preferences disable the interceptor immediately, including when changed while the page is open. The QR button retains its explicit native scroll-into-view on phones.

## Checks

```sh
npm run check
npm test
```

The frontend has no backend, live WhatsApp integration, storage, or payment functionality.

## Typography

Geist is self-hosted from the [Google Fonts distribution](https://fonts.google.com/specimen/Geist). Its SIL Open Font License is included at `assets/fonts/OFL.txt`; the original licence source is [google/fonts](https://github.com/google/fonts/blob/main/ofl/geist/OFL.txt). Font files load locally, with no Google Fonts request at runtime.
