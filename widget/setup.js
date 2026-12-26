// Fills in this site's own address and copies the loader.
const home = new URL('../', location.href).href, button = document.querySelector('#copy'), said = document.querySelector('#said'), box = document.querySelector('#code');
const code = (await (await fetch('ww-loader.js')).text()).replace('HOME_ADDRESS', home);
box.value = code; button.disabled = false;
button.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(code); said.textContent = 'Copied.'; } catch {
    document.querySelector('details').open = true; box.focus(); box.select(); said.textContent = 'Select all of the text below and copy it.';
  }
});
