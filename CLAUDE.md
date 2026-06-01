# Pizzeria Luca Quiz

A menu knowledge quiz app for Pizzeria Luca (Lancaster, PA). Staff and fans are shown a pizza name and must select every correct ingredient from a shuffled pool of options. Wrong picks are penalized. Scores and struggle history persist in localStorage.

## Stack

- **React 19 + TypeScript** — Vite scaffold, `moduleResolution: bundler`
- **Tailwind CSS v4** — via `@tailwindcss/vite` plugin (no config file; CSS-first via `@theme inline`)
- **shadcn/ui** — radix-nova preset; installed components: `button`, `card`, `input`, `badge`
- **Fonts** — Playfair Display (headings, italic semibold for LUCA wordmark), DM Sans (body), DM Mono (labels/scores) via Google Fonts

## Deployment

- **Vercel**: https://luca-pizza-quiz.vercel.app
- **GitHub**: https://github.com/Christopher-Jawn/luca-pizza-quiz

## Brand

| Token    | Hex       | Usage                              |
|----------|-----------|------------------------------------|
| Charcoal | `#1a1612` | Header bg, selected cards, buttons |
| Cream    | `#f5f0e8` | Page background, card bg           |
| Rust     | `#c44b2b` | Primary CTA, score percentage      |
| Gold     | `#c8952a` | Eyebrow text, ornaments, BIANCO    |
| Brown    | `#6b4423` | Secondary / muted text             |

Background has a fixed SVG `feTurbulence` grain overlay at 3.2% opacity (`body::after` in `src/index.css`).

## Key Files

- `src/data/pizzas.ts` — all 15 pizzas with typed `Ingredient` (name + imageUrl placeholder) and `Pizza` interfaces
- `src/App.tsx` — single-file quiz app; four phases: `start → question → review → final`
- `src/index.css` — Tailwind v4 imports, shadcn theme, brand color/font additions to `@theme inline`, grain overlay
- `src/components/ui/` — shadcn components (button, card, badge, input)
- `src/lib/utils.ts` — shadcn `cn()` utility

## Quiz Logic

- 15 pizzas shown in shuffled order
- Each question shows the pizza name + up to 12 ingredient options (all correct ones + distractors from other pizzas)
- Scoring: `+1` correct selection, `−1` wrong selection, min `0` per pizza
- `localStorage` key `luca_quiz_struggles` tracks miss counts per pizza ID across sessions

## Remaining Work

1. **Ingredient images** — `imageUrl` field exists on every `Ingredient` in `src/data/pizzas.ts` but is currently an empty string. Add real photo URLs or local assets and render them inside the ingredient cards.

2. **Visual pizza builder** — As ingredients are selected on the question screen, layer them onto an illustrated pizza base (layering/z-index effect). Each topping should appear as a visual element stacked on the pizza graphic.

3. **Mobile optimization** — Review tap target sizes, card grid at small viewports, and header/spacing on sub-360px screens.
