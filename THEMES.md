# Making a theme

A theme is one folder inside `themes/`. Everything you can see comes from it: colours, fonts, spacing, corners, artwork, stickers, the icon and, if you like, the wording of the fun labels. Adding a theme needs no change to the app's code. Drop the folder in, build, and it appears under Settings, Theme.

`themes/storybook` is the complete example. `themes/meadow`, `themes/village` and `themes/rainbow` have their own colours and places and borrow the rest. `themes/harbour` is the smallest: its own colours, nothing else.

## Start here
1. Copy `themes/harbour` to `themes/your-theme`, or `themes/meadow` if you want your own places too. Use lower-case letters and dashes.
2. Edit `theme.json` and `theme.css`.
3. Run `npm test`. It checks that nothing is missing and every colour pair is readable, and names whatever fails.
4. Look at it (see Previewing).

## The files
| File | What it is | Size | Can be borrowed |
|---|---|---|---|
| `theme.json` | Name, labels, sticker list, widget colours | | No |
| `theme.css` | Every value below, light and dark | | No |
| `symbols.svg` | Small line icons, one `<symbol>` each | 24 x 24 grid, `stroke="currentColor"` | Yes |
| `scenes/<id>-<light>.svg` | Pictures behind the countdown. Each place needs four: `dawn`, `day`, `dusk`, `night` | 1000 x 640, anchored to the bottom | Yes |
| `pair/<style>-<hair>-<clothes>-<light>.svg` | The two characters who stand in front, for the same four times, and `party` for the day a countdown reaches. Styles, hair and clothes are the lists called `couple`, `hair` and `wears` in `src/settings.json`; each person picks theirs in Settings | 472 x 288, transparent, with a pale cut-out edge | Yes |
| `stickers/<id>.svg` | The mood stickers | 120 x 120 with a white cut-out edge | Yes |
| `stickers/png/<id>.png` | Copies for the iPhone widget | 180 x 180, transparent | Yes |
| `pair/png/<name>.png` | Copies for the iPhone widget, shown when no feeling is set | 354 x 216, transparent | Yes |
| `icon.svg` | App icon | 512 x 512, no transparency | Yes |
| `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Copies of the icon | 192, 512 and 180 | Yes |
| `fonts/` | Font files and their licences | `.woff2` | Yes |

"Borrowed" means: add `"extends": "storybook"` to `theme.json` and any file you leave out is fetched from there. Nothing is copied, so an extra theme costs only what is new in it. The PNG files are made from the SVG files by `npm run art`.

**Scenes:** the middle four fifths is always visible across, so keep anything important between 110 and 890. The bottom always shows; the top may be trimmed. Keep the left two thirds calm from 80 to 380 down, because the countdown sits there. The app softly shades whatever is behind the words if it has to, but a calm picture needs none and looks better. Everything below 540 is behind the cards. Dawn and day get dark words, dusk and night get pale ones. The two characters stand at the bottom right, so don't draw people. `art/scenes.mjs` draws the Storybook ones, and its first lines say how to add a place. `art/scenes-meadow.mjs` and `art/scenes-village.mjs` use the same tools with their own light. Give each place an id no other theme uses, since switching one off is remembered by its id.

**Icon:** keep the drawing inside the middle 80%, since Android trims the edges into a circle.

**Animated GIF or photo artwork:** not supported in themes. Use SVG. Photos are added in the app itself, under Settings, Pictures at the top, and never go in this folder.

**Your own pictures for one look:** add them in the app too. A JPEG with the comment `WW look=meadow light=dusk` near its start, or simply named `WW meadow dusk.jpg`, is filed under that look and time of day (`dawn`, `day`, `dusk` or `night`), and takes the place of the drawn ones then. Such pictures stay in the app's private storage.

## theme.json
```json
{
  "name": "Name shown in Settings",
  "about": "A few words under the name when it is picked",
  "extends": "storybook",
  "browserColour": { "light": "#rrggbb", "dark": "#rrggbb" },
  "labels": { "leave": { "title": "Shore leave", "under": "Leave" } },
  "scenes": [{ "id": "valley", "name": "Quiet valley" }],
  "skies": { "dawn": "#rrggbb", "day": "#rrggbb", "dusk": "#rrggbb", "night": "#rrggbb" },
  "stickers": [{ "id": "sunny", "label": "Sunny" }, { "id": "trophy", "label": "Nailed it", "in": "good" }],
  "widget": { "light": {}, "dark": {}, "levels": {}, "round": 10 }
}
```
- `browserColour`: the strip around the clock and battery. Match the top of the scene.
- `labels`: optional. Names are those in `src/settings.json`. Change `title`, `under` or `short`. Keep `under` plain, since it says what the entry really is. `short` is for the small timetable: nine letters at most.
- `scenes`: the places, in the order shown. The first one stands for the theme under Settings, Theme. The app takes turns through them and any photos. `skies` is the colour at the very top of each light, used for the strip around the clock.
- `stickers`: order is the order shown. `in` puts one in a further section: `good`, `busy`, `hard`, `quiet` or `did`. `sign` keeps one out of the lists, for the small pictures on buttons. Without it, it is among the common ones at the top, which is best kept to five. Keep `sunny`, `sunny-spells`, `cloudy` and `drizzle`, which stand for Great, Good, Okay and Tough.
- `widget`: `top` and `bottom` are the background, `ink` and `soft` the text. `levels` gives `[background, text]` for each busy level. Only the default theme's widget colours are used on the iPhone.

## theme.css values
All go in `:root`. Put only the ones that change inside `@media (prefers-color-scheme: dark)`.

**Page:** `--page` background, `--card` panels, `--card-edge` their outline, `--ink` text, `--ink-soft` quieter text, `--line` dividers, `--accent` and `--accent-ink` main buttons, `--accent-soft` and `--accent-soft-ink` gentle tags, `--focus` ring for keyboard users, `--shade` behind a sheet.

**People:** `--person-a`, `--person-a-soft`, `--person-b`, `--person-b-soft`. Name colour and pale background. Keep them clear of the green-to-orange scale.

**Busy levels:** `--free`, `--light`, `--steady`, `--busy`, `--flat`, `--leave`, `--away`, each with an `-ink` for its text. Free is a soft green and flat out a deep orange, so a quiet week looks green at a glance. Leave and away should be calm and different from both.

**Battery:** `--battery-charged`, `--battery-good`, `--battery-average`, `--battery-tired`, `--battery-very-tired`, `--battery-empty`. Avoid alarm red.

**Gold words:** `--gold-day` and `--gold-night` for the few words on the picture, `--gold-day-gleam` and `--gold-night-gleam` for the light that passes over them, `--gold` and `--gold-gleam` for the one in use, `--font-saying` the letter style. Keep the day gold as dark as `#7a4a00`, or it is hard to read on a pale sky.

**Extras:** `--glow` and `--glow-ink` for "You're both keen tonight", `--note` and `--note-ink` for the handwritten card, `--toast` and `--toast-ink` for short messages, `--scene-sky` the plain colour while a picture loads. `--scene-ink-day`, `--scene-button-day` and `--scene-halo-day` are the words, buttons and soft glow used on bright pictures, and the `-night` versions on dark ones; `--scene-ink`, `--scene-button` and `--scene-halo` are whichever suits the plain start-up screen. `--scene-dim` takes the edge off bright pictures in dark mode; keep it above 0.9. `--pair-width` is the size of the two W's.

**Type:** `--font-title`, `--font-body`, `--font-note`, `--weight-title`, `--weight-strong`, `--leading`, and sizes `--text-cell` (inside the week map), `--text-2xs`, `--text-xs`, `--text-s`, `--text-m`, `--text-l`, `--text-xl`, `--text-count`. Use `rem` so sizes follow the phone's text setting. Host fonts in the theme folder; loading them from another website is blocked.

**Space and shape:** `--space-1` to `--space-6`, `--gutter`, `--touch` (never under 44 px), `--round-s`, `--round-m`, `--round-l`, `--round-pill`, `--edge`, `--shadow-card`, `--shadow-sheet`, `--shadow-note`, `--note-tilt`, `--scene-height`, `--sticker-card`, `--sticker-fun`.

**Movement:** `--motion`, `--ease`. The app switches movement off when the phone asks for less.

**Artwork slot:** `.scene { background: var(--scene-sky) url("scenes/valley-day.svg") center bottom / cover no-repeat; }` is the start-up and pairing screen, with a night version inside the dark block.

## Contrast rules
Text needs at least 4.5 to 1, the focus ring 3 to 1. `npm test` checks each of these in light and dark:

`ink`, `ink-soft`, `accent`, `person-a` and `person-b` on both `page` and `card`; `ink` on `line` and both soft person colours; `ink-soft` on both soft person colours; each person colour on its own soft version; every `-ink` on its partner; `scene-ink-day` on the dawn and day skies, `scene-ink-night` on dusk and night; and the widget's text.

Every busy level also carries a word and a symbol, so nothing depends on colour alone. Write colours in these pairs as six-digit hex so they can be checked.

## Previewing
- With the made-up-data demo running, open it, then Settings, Theme.
- Light and dark follow the device. In Chrome: F12, then the three dots, More tools, Rendering, "Emulate prefers-color-scheme".
- Look at 360 px wide, with large text, on the home screen, the add screen and the sticker screen.

## Colours from the picture

Unless someone picks otherwise under Settings, Theme, Colours, the app takes the main colour of the picture at the top and turns the theme's page, cards, lines and buttons towards it (`src/app/tone.ts`). It changes hue and strength only, never how light or dark a colour is, so the pairs above stay readable. The colours on offer are `tones` in `src/settings.json`: a name, a hue from 0 to 360 and a strength. `test/tone.test.ts` checks every hue in light and dark.
