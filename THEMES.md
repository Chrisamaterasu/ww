# Making a theme

A theme is one folder inside `themes/`. Everything you can see comes from it: colours, fonts, spacing, corners, artwork, stickers, the icon and, if you like, the wording of the fun labels. Adding a theme needs no change to the app's code. Drop the folder in, build, and it appears under Settings, Look.

`themes/storybook` is the complete example. `themes/harbour` is a small one that borrows most things.

## Start here
1. Copy `themes/harbour` to `themes/your-theme`. Use lower-case letters and dashes.
2. Edit `theme.json` and `theme.css`.
3. Run `npm test`. It checks that nothing is missing and every colour pair is readable, and names whatever fails.
4. Look at it (see Previewing).

## The files
| File | What it is | Size | Can be borrowed |
|---|---|---|---|
| `theme.json` | Name, labels, sticker list, widget colours | | No |
| `theme.css` | Every value below, light and dark | | No |
| `symbols.svg` | Small line icons, one `<symbol>` each | 24 x 24 grid, `stroke="currentColor"` | Yes |
| `scene.svg`, `scene-dark.svg` | Picture behind the countdown | 800 x 460, anchored to the bottom | Yes, if named in your `theme.css` |
| `stickers/<id>.svg` | The mood stickers | 120 x 120 with a white cut-out edge | Yes |
| `stickers/png/<id>.png` | Copies for the iPhone widget | 180 x 180, transparent | Yes |
| `icon.svg` | App icon | 512 x 512, no transparency | Yes |
| `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Copies of the icon | 192, 512 and 180 | Yes |
| `fonts/` | Font files and their licences | `.woff2` | Yes |

"Borrowed" means: add `"extends": "storybook"` to `theme.json` and any file you leave out comes from there. The PNG files are made from the SVG files by `npm run art`.

**Scene:** the middle three quarters is always visible across, so keep anything important between 110 and 690. The bottom always shows; the top may be trimmed or, on tall phones, continued in plain `--scene-sky`, so make the top edge exactly that colour. Keep the left half calm, because the countdown sits there. The bottom edge should fade into `--page`.

**Icon:** keep the drawing inside the middle 80%, since Android trims the edges into a circle.

**Animated GIF or photo artwork:** not supported in themes. Use SVG.

## theme.json
```json
{
  "name": "Name shown in Settings",
  "extends": "storybook",
  "browserColour": { "light": "#rrggbb", "dark": "#rrggbb" },
  "labels": { "leave": { "title": "Shore leave", "under": "Leave" } },
  "stickers": [{ "id": "sunny", "label": "Sunny" }],
  "widget": { "light": {}, "dark": {}, "levels": {}, "round": 10 }
}
```
- `browserColour`: the strip around the clock and battery. Match the top of the scene.
- `labels`: optional. Names are those in `src/settings.json`. Change `title`, `under` or `short`. Keep `under` plain, since it says what the entry really is. `short` is for the small timetable: nine letters at most.
- `stickers`: order is the order shown. Keep `sunny`, `sunny-spells`, `cloudy` and `drizzle`, which stand for Great, Good, Okay and Tough.
- `widget`: `top` and `bottom` are the background, `ink` and `soft` the text. `levels` gives `[background, text]` for each busy level. Only the default theme's widget colours are used on the iPhone.

## theme.css values
All go in `:root`. Put only the ones that change inside `@media (prefers-color-scheme: dark)`.

**Page:** `--page` background, `--card` panels, `--card-edge` their outline, `--ink` text, `--ink-soft` quieter text, `--line` dividers, `--accent` and `--accent-ink` main buttons, `--accent-soft` and `--accent-soft-ink` gentle tags, `--focus` ring for keyboard users, `--shade` behind a sheet.

**People:** `--person-a`, `--person-a-soft`, `--person-b`, `--person-b-soft`. Name colour and pale background. Keep them clear of the green-to-orange scale.

**Busy levels:** `--free`, `--light`, `--busy`, `--flat`, `--leave`, `--away`, each with an `-ink` for its text. Free is a soft green and flat out a deep orange, so a quiet week looks green at a glance. Leave and away should be calm and different from both.

**Battery:** `--battery-charged`, `--battery-good`, `--battery-average`, `--battery-tired`, `--battery-very-tired`, `--battery-empty`. Avoid alarm red.

**Extras:** `--glow` and `--glow-ink` for "You're both keen tonight", `--note` and `--note-ink` for the handwritten card, `--toast` and `--toast-ink` for short messages, `--scene-ink` for the countdown, `--scene-sky` the plain colour above and behind it, `--scene-button` and `--scene-button-ink`.

**Type:** `--font-title`, `--font-body`, `--font-note`, `--weight-title`, `--weight-strong`, `--leading`, and sizes `--text-cell` (inside the week map), `--text-2xs`, `--text-xs`, `--text-s`, `--text-m`, `--text-l`, `--text-xl`, `--text-count`. Use `rem` so sizes follow the phone's text setting. Host fonts in the theme folder; loading them from another website is blocked.

**Space and shape:** `--space-1` to `--space-6`, `--gutter`, `--touch` (never under 44 px), `--round-s`, `--round-m`, `--round-l`, `--round-pill`, `--edge`, `--shadow-card`, `--shadow-sheet`, `--shadow-note`, `--note-tilt`, `--scene-height`, `--sticker-card`, `--sticker-fun`.

**Movement:** `--motion`, `--ease`. The app switches movement off when the phone asks for less.

**Artwork slot:** `.scene { background: var(--scene-sky) url("scene.svg") center bottom / min(133%, 34rem) auto no-repeat; }`, with the dark version inside the dark block.

## Contrast rules
Text needs at least 4.5 to 1, the focus ring 3 to 1. `npm test` checks each of these in light and dark:

`ink`, `ink-soft`, `accent`, `person-a` and `person-b` on both `page` and `card`; `ink` on `line` and both soft person colours; `ink-soft` on both soft person colours; each person colour on its own soft version; every `-ink` on its partner; `scene-ink` on `scene-sky`; and the widget's text.

Every busy level also carries a word and a symbol, so nothing depends on colour alone. Write colours in these pairs as six-digit hex so they can be checked.

## Previewing
- With the made-up-data demo running, open it, then Settings, Look.
- Light and dark follow the device. In Chrome: F12, then the three dots, More tools, Rendering, "Emulate prefers-color-scheme".
- Look at 360 px wide, with large text, on the home screen, the add screen and the sticker screen.
