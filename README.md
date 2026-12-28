# WW

A small, private home-screen app for two people: how each other is going, how busy the week is, and what there is to look forward to.

This repository holds only the front end, the iPhone widget code and the themes. It contains no names, plans, workplaces, addresses or keys, and the page shows nothing until a phone is paired. The back end lives in one person's own Google account and is kept somewhere else, together with its set-up notes.

## Putting it on a phone
You need the web address and your own pairing code. A code opens the app as you, so treat it like a house key.

**Android (Chrome):** open the address, tap the three dots, **Install and create shortcut**, **Install**. Open WW from the new icon and paste your code.

**iPhone (Safari):** open the address, tap **Share** (behind the page menu button on some layouts), scroll down to **Add to Home Screen**, leave **Open as Web App** on, tap **Add**. Open WW from the new icon first, *then* paste your code: the icon and Safari keep separate storage.

**iPhone widget:** open the address with `widget/` on the end and follow the steps there. It uses the free Scriptable app and is a once-only job; later changes arrive by themselves. The iPhone decides when it refreshes, usually about every half hour.

## Updating
- **The app and widget:** change the files here, then run `npm test` and `npm run build`. The finished site is everything in `dist/`, which goes on the `gh-pages` branch. Phones pick it up by themselves when the app is opened or come back to, and the round arrow or Settings fetches it at once. Nobody has to pair again.
- **The back end:** paste the new file over the old one in Apps Script and save. Then **Deploy**, **Manage deployments**, the pencil, **Version: New version**, **Deploy**. Always edit the existing deployment: a *new* deployment has a new address, and both phones would need new codes.
- **Scoring, wording and choices** are all in `src/settings.json`. The back end uses the same file, so update both.

## Themes
Each theme is one folder in `themes/`. [THEMES.md](THEMES.md) explains how to make one. Each phone picks its own under Settings, Theme.

## Lost phone, or replacing a key
In the Apps Script project, choose the "new key" function for that person and press **Run**. The old phone and its widget stop working at once, and the other person's phone is not affected. The new pairing code appears in a private Google document, which deletes itself after about three days. An iPhone widget asks for the new code the next time its script is run in Scriptable.

## Keeping it safe
- Turn on two-step sign-in for the GitHub account: profile picture, **Settings**, **Password and authentication**, **Enable two-factor authentication**. Whoever controls this repository controls what the app and the widget do on both phones, and the widget may have been allowed to read an iPhone's calendar.
- Do the same for the Google account that runs the back end.
- Never put a pairing code, a key, the back-end address, a name or a workplace in this repository, an issue or a commit message. Anyone can read them, and history keeps them.

## Removing it
1. On each phone: Settings, **Unpair this phone**, then delete the icon. On the iPhone, also remove the widget and delete the WW script from Scriptable.
2. In Apps Script: **Deploy**, **Manage deployments**, **Archive**. From then on nothing answers. Then delete the project.
3. In Google Drive, delete the folder "WW app (private)". In Google Calendar, delete "Our Week" if you don't want the plans any more.
4. In your Google account's list of third-party connections, remove WW.
5. In this repository: **Settings**, right to the bottom, **Delete this repository**.

## For whoever works on it
- `npm install`, then `npm test`, `npm run typecheck`, `npm run build`. `npm run art` redraws the stickers, scenes, the two characters and the icons.
- `src/core` holds the rules (dates, scoring, open evenings, wording) and has no screen code. `src/app` is the screen. `widget/ww-loader.js` is what gets pasted into Scriptable; it fetches `widget/ww-widget.js` and keeps the last copy that worked.
- The key only ever travels in the body of a request. A save that is retried carries the same id, so it can't be made twice.

Fonts are Averia Serif Libre, Nunito and Patrick Hand, each under the SIL Open Font Licence (see `themes/storybook/fonts`).
