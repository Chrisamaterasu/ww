// Fills in this site's own address and copies the loader.
const home = new URL('../', location.href).href, button = document.querySelector('#copy'), said = document.querySelector('#said'), box = document.querySelector('#code');
const code = (await (await fetch('ww-loader.js')).text()).replace('HOME_ADDRESS', home);
box.value = code; button.disabled = false;
// Inside WW itself this phone is already paired, so there is no need to go looking for the code. It only ever goes to the clipboard, and only on a tap.
let link = null; try { link = JSON.parse(localStorage.getItem('ww.link') ?? 'null'); } catch { /* not paired here */ }
if (link?.url && link?.key) {
  document.querySelector('#with-code').hidden = false; document.querySelector('#without-code').hidden = true;
  document.querySelector('#copy-code').addEventListener('click', async () => {
    const says = document.querySelector('#said-code');
    try { await navigator.clipboard.writeText('WW1.' + btoa(`${link.url}|${link.key}`).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')); says.textContent = 'Copied. It works like a key, so only paste it into Scriptable.'; }
    catch { document.querySelector('#with-code').hidden = true; document.querySelector('#without-code').hidden = false; }
  });
}
button.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(code); said.textContent = 'Copied.'; } catch {
    document.querySelector('details').open = true; box.focus(); box.select(); said.textContent = 'Select all of the text below and copy it.';
  }
});
