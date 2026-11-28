# Brewsmith — Your Website Can Make Coffee

A dark-and-gold coffee-machine site with a fully working animated brewer, a
drink selector, a brew-strength control, and a demo bean store with cart and
demo checkout. Original rebuild written from scratch in React 19 + TypeScript
+ Vite + Tailwind CSS v4, with bilingual EN/AR support.

## Honest source note

This site is a **faithful interpretation, not a frame-by-frame copy**. The
source was Facebook reel 21 ("YOUR WEBSITE CAN MAKE COFFEE" / "AI ANIMATED
WEBSITE", 66k views) on the page "Umair Web app developer". Only the reel's
cover frame was visible — a dark/gold coffee site with a machine pouring
coffee — because Facebook's login wall blocked watching the video itself.
Everything here (layout, copy, machine design, recipes, store) was created
from that cover-frame impression and the reel's title; no video frames and no
one else's code were copied.

## Features

- **Animated coffee machine** (CSS/SVG only, no photos): bean hopper, spinning
  grinder, group head, pour stream, steam wand and a cup that visibly fills.
- **Working "Brew" button** — brewing runs in live stages: Grinding →
  Pouring → Steaming, with a brew timer counting seconds, a progress bar, and
  the button disabled while brewing. When it finishes, a "Your coffee is
  ready" state appears (with steam rising off the cup).
- **Drink selector** — Espresso / Latte / Cappuccino / Mocha. Switching
  changes the pour colour, the recipe steps, the cup content (fill level and
  milk layer) and the price.
- **Recipe steps per drink** — a checklist that checks off live as the brew
  progresses (grind, tamp, extract, steam milk, pour, …).
- **Brew-strength selector** — Mild / Balanced / Bold. Changes the dose note
  and the grind time (mild 2.5s, balanced 3s, bold 4s), so total brew time
  varies from 9.5s to 11s.
- **Coffee beans store** — 6 bags (Ethiopia, Colombia, Brazil, Kenya, Sumatra,
  House Blend), roast levels, $12–$28, add-to-cart with quantities.
- **Cart drawer** — quantity controls, remove, subtotal, and a demo checkout
  with validated name/email form and a confirmation screen with a demo order
  number. **Demo checkout: no payment is taken and nothing is really ordered.**
- **Extras** — a "How it works" strip and a footer with a demo-data note.
- **Bilingual EN/AR** — language toggle in the nav, `dir="rtl"` in Arabic,
  preference saved in `localStorage`. Cart, drink and strength selections also
  persist in `localStorage`.

## Run

```bash
npm run build   # tsc + vite
npm run dev     # local dev server
```

`node_modules` is symlinked to the shared template
(`/home/hatch/workspace/code-chill-copies/template/node_modules`); do not
`npm install`.

## Files

- `src/App.tsx` — the whole site (hero, brewer, drinks, beans, cart drawer)
- `src/index.css` — dark/gold theme + machine animations
- `locales/en/common.json`, `locales/ar/common.json` — translations, exact key parity
