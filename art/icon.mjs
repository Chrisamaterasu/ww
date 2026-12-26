// The app icon: the two W's by a mountain at first light. "npm run art" also makes the PNG copies.
import { writeFileSync } from 'node:fs';
import { pair } from './pair.mjs';
writeFileSync(new URL('../themes/storybook/icon.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb4c6"/><stop offset=".45" stop-color="#cfe2da"/><stop offset=".7" stop-color="#fbe7c4"/></linearGradient><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f97a2"/><stop offset="1" stop-color="#b9d0c9"/></linearGradient><radialGradient id="g"><stop offset="0" stop-color="#fff6d2"/><stop offset="1" stop-color="#fff6d2" stop-opacity="0"/></radialGradient></defs>
<path d="M0 0h512v512H0z" fill="url(#s)"/><circle cx="352" cy="150" r="150" fill="url(#g)"/><circle cx="352" cy="150" r="34" fill="#fffbe9"/>
<path d="M0 330L92 236L136 196L178 118L222 190L262 226L306 196L352 250L420 286L512 330V512H0Z" fill="url(#m)"/><path d="M178 118L200 154L188 172L202 196L182 186L172 214L158 184L146 190L158 154Z" fill="#fdfaf0"/><path d="M178 118L222 190L262 226L240 300L206 250L190 190Z" fill="#456f7a" opacity=".3"/>
<path d="M0 352Q130 312 262 344T512 330V512H0Z" fill="#7fae7c"/><path d="M0 402Q150 366 290 396T512 384V512H0Z" fill="#4f8560"/>
${pair('icon', { x: [166, 344], y: 316, s: 1.02 })}</svg>\n`);
console.log('icon');
