# AnytimeGear v2: plan

A from-scratch rewrite of a sports-gear rental shop. No code, assets or styling come from v1.

## 1. What v1 did, and what v2 does with it

| v1 feature | v1 problem | v2 |
|---|---|---|
| Search by category, subcategory, dates, quantity | All fields mandatory; state lost on refresh | Everything optional, all state in the URL |
| Filter by price and brand, sort by price | "Newest" did nothing; empty result crashed the API | Price, brand, text search, availability; working sorts; real empty state |
| Product page with stock for dates | Unreachable without a prior search | Always reachable, with a day-by-day availability calendar |
| "Rent now", one product at a time | Never checked stock, so gear could be overbooked | Bag with several items, atomic stock check at checkout |
| My rentals table | Read-only | Upcoming / out now / overdue / past, cancel before start |
| Register, sign in (JWT) | Token in sessionStorage | httpOnly cookie session |
| Admin: products, categories, subcategories | API endpoints had **no authorization** | Role enforced in the service layer; also orders desk (mark returned) |
| Home, About, FAQ | Placeholder copy | Rewritten; no invented statistics |

No online payment existed in v1 and none is added: customers pay at pickup.

## 2. Architecture

npm workspaces, TypeScript everywhere, ESM.

- `packages/core`: types, zod schemas, seed catalogue, all business rules (`createGearService`), `MemoryStore`. No Node or DOM imports.
- `apps/api`: Fastify 5. Thin routes over the core service, `SqliteStore` on `node:sqlite`, cookie sessions. Serves the built web app too.
- `apps/web`: React + Vite + react-three-fiber. Talks only to the `GearApi` interface, which has two implementations:
  - `http`: calls Fastify (default)
  - `local`: runs the core service in the browser over localStorage (`VITE_API_MODE=local`). This is the GitHub Pages build, because Pages cannot run Node.

### Rules
- Dates are `YYYY-MM-DD` strings, inclusive at both ends. Fri to Sun = 3 days, charged as 3 days.
- Money is integer US cents.
- One order has one rental period and many lines.
- Free units for a range = capacity minus the **peak** daily quantity out on any day in it. Only orders with status `booked` hold stock. An overdue order (booked, end < today) holds stock through today as well.
- `Store` is synchronous, so check-then-book inside `store.transaction` cannot race.
- Max rental 60 days; start not before today; at most 365 days ahead.

## 3. Design: the sports hall floor

The idea comes from a multi-sport hall floor: one surface with every sport's court lines painted over each other, each in its own colour. **Each category owns a line colour**, and lines are the only decoration.

### Colour
| Token | Hex | Use |
|---|---|---|
| `--floor` | `#0E5E5B` | Hall floor: hero, footer, product stage |
| `--floor-deep` | `#0A4644` | Floor shading |
| `--chalk` | `#F3F6F5` | Page background |
| `--paper` | `#FFFFFF` | Raised surfaces |
| `--ink` | `#0F1F1E` | Text, primary buttons |
| `--ink-soft` | `#4C605E` | Secondary text (AA on chalk) |
| `--rule` | `#CBD6D4` | Hairlines |
| `--line-yellow` | `#FFC72E` | Court; also the main call to action on floor |
| `--line-sky` | `#7CC8FF` | Snow |
| `--line-blue` | `#2C62F0` | Water |
| `--line-lime` | `#B4DB3C` | Trail |
| `--line-red` | `#F0472E` | Wheels; |
| `--danger` | `#B3261E` | Errors |

Light only. Never use line colours for body text.

### Type
- Headings: **Instrument Sans Variable**, bold, the same family as the text, chosen for legibility. Page titles stay at 40px or less; only the About (48px) and home (64px) headlines are larger. Sentence case.
- Text and UI: **Instrument Sans Variable**. 16px base, tabular numerals for prices and dates.
- Scale: 13 / 14 / 16 / 18 / 20 / 22 / 30, page titles 28-40, home headline 32-64.

### Shape
- Painted line = 6px solid stroke in the category colour. Used for the active nav item, card hover edge, section arcs (SVG), calendar selection.
- Radius: 4px on controls and cards. Full circles only where a court has a circle.
- No drop-shadow cards, gradient text, glass, glow, eyebrow labels, numbered sections or emoji.

### 3D
Every product has a procedural three.js model (no downloaded assets): 14 shapes, two colours each.
- **Hero**: a hall floor seen at a low angle with overlapping painted lines; five or six pieces of gear stand on it, one per category. Pointer parallax; on load the lines paint themselves in once. Hovering gear lifts it; clicking opens its category.
- **Cards**: still thumbnails rendered once by one shared offscreen renderer, cached.
- **Product page**: draggable turntable on a floor disc.
- `prefers-reduced-motion`: static. No WebGL: flat line-art fallback. 3D code is lazy-loaded so text and search paint first.

### Pages
```
Home      [hero: title + search bar over 3D floor]
          [5 categories as floor lanes, each in its line colour]
          [popular gear, 4-up] [how it works: 3 short statements] [FAQ]
Gear      [search bar: dates, qty, text]
          [filters left 260px | result count + sort | grid 3-up]
Product   [turntable 7 cols | name, price/day, dates + qty, total, Add to bag]
          [availability calendar, 2 months] [specs, replacement value] [similar]
Bag       [period picker] [lines with qty] [summary: days x rate, total, Reserve]
Rentals   [grouped by phase, each with a time bar] [cancel]
Staff     [Orders | Products | Categories] dense tables, side form
```
Mobile: one column; filters in a dialog; search bar stacks; sticky reserve button on product.

### Voice
Plain and short. Buttons say what happens: "Add to bag", "Reserve gear", "Cancel rental", "Mark returned". Errors say what to do next.
