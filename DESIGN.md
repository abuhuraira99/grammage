# Design

Grammage is designed as a paper merchant's swatch book. Paper is sold by grammage, grams per square metre; software here is weighed in grams of CO₂e per unit of work. Every label is a card cut from a coloured stock, held to the others by a rivet, with the score printed large on the front and the working printed small on the back.

The category's usual look (green leaves, earth photos, dark-green gradients) is deliberately absent. Carbon is drawn as ink density, never as traffic lights.

## Stocks (colour)

Tokens live in `src/styles/global.css`.

| Token | Value | Use |
|---|---|---|
| `--cobalt` | `#233490` | Committed ground for the hero, footer and answer panels |
| `--cobalt-ink` | `#17236b` | Lines and text on light stock |
| `--pristine` | `#f3f4f1` | Card faces and sheets |
| `--desk` | `#e4e6e2` | App background, the desk the sheets lie on |
| `--mist` | `#c9d4d8` | Levers section, the back of the anatomy card |
| `--citrine` | `#e6cf2e` | Primary action, estimate tags, the cleanest-window band, the closing band |
| `--vermilion-stock` | `#c63a22` | Offsets section and vermilion cards (white text at 5.2:1) |
| `--ink` | `#16181d` | Body text |
| `--ink-2` / `--ink-3` | `#474c57` / `#595e68` | Secondary text, 5.2:1 or better on desk and paper |

Data colours were checked with a colour-vision-deficiency validator against the paper surface:

| Token | Value | Meaning |
|---|---|---|
| `--data-operational` | `#4058c8` | Operational carbon (E × I), carbon-free supply in hourly charts |
| `--data-embodied` | `#d9442a` | Embodied carbon (M), grid-supplied hours |
| `--data-clean` | `#b8a21a` | Carbon-free supply line |

Every stock carries a fine fractal-noise fibre at low opacity (`--fibre`).

## Type

- **Archivo Variable**, self-hosted, with both width (62 to 125%) and weight axes. Display and scores use it expanded and heavy (`font-stretch: 116–122%`, weight 840–860, tracking down to −0.045em), like a gsm stamp. Stock tags and data labels use it condensed in small caps (`font-stretch: 80–85%`).
- **Martian Mono Variable** only for measurement: the SCI formula, E/I/M/R, label codes, provenance tickets and code.
- Figures are always `tabular-nums lining-nums`.
- Scale: display `clamp(2.5rem … 6rem)`, h1 `clamp(2.1rem … 3.5rem)`, h2 `clamp(1.6rem … 2.4rem)`, body 1.0625rem.

## Components

- **SpecimenCard**: the label. The front carries the name, the weight per unit, the operational/embodied split, a 2×2 facts grid and an optional controls slot. The back prints the filled-in equation and a per-component table. The card flips in 3D; only the face in view sizes the card. A punched hole at the lower left shows the ground behind (`--hole`).
- **Ticket**: a string tag on any figure that opens its provenance (source, method, date) on hover, focus or tap.
- **Settle**: numbers travel to new values with spring mass and slight overshoot, like a meter needle. Reduced motion shows the final value at once.
- **SwatchFan**: cards fanned on the rivet. It riffles with the arrow keys, sideways swipes and horizontal drags, and spreads further on hover. On phones it stacks with a small offset inside the gutter.
- **Buttons**: cut stock tabs, 4px radius, 2.75rem minimum height. Primary is citrine on ink text.
- **Charts**: hand-written SVG, one axis, recessive grid, crosshair and keyboard read-out, a table view for the breakdown chart.

## Layout and motion

- Spacing runs on a 4px base (`--s-1` … `--s-9`), with more space above headings than below.
- Page width is capped at 82rem with a fluid gutter.
- The authored motion is the riffle and the settle. Everything else uses short ease-out transitions on state changes, and `prefers-reduced-motion` removes all of it.

## Accessibility

- WCAG 2.2 AA contrast throughout. Visible focus in cobalt on light and citrine on dark.
- Colour is never the only signal: verdicts are worded, splits are labelled with percentages, and estimates carry a text tag.
- Lighthouse: accessibility 100, best practices 100, SEO 100.
