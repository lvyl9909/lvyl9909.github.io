const root = document.documentElement;
const toggle = document.querySelector('#theme');
const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');

toggle.hidden = menu.hidden = false;
toggle.setAttribute('aria-pressed', root.dataset.theme === 'dark');
toggle.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  toggle.setAttribute('aria-pressed', dark);
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
});

function showMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.mast')) showMenu(false);
});
matchMedia('(max-width: 800px)').addEventListener('change', () => showMenu(false));

// Keep the original image link available when native dialogs are unavailable.
for (const figure of document.querySelectorAll('.work .figure')) {
  figure.addEventListener('click', event => {
    if (!window.HTMLDialogElement || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const view = document.createElement('dialog');
    view.className = 'framework-view';
    view.setAttribute('aria-labelledby', 'figure-title');
    view.innerHTML = '<header><span id="figure-title"></span><button aria-label="Close">×</button></header>';
    const name = figure.closest('article').querySelector('h3').textContent.split(':')[0];
    view.querySelector('span').textContent = name + ' framework';
    const image = figure.querySelector('img').cloneNode();
    image.removeAttribute('height');
    view.append(image);
    view.querySelector('button').onclick = () => view.close();
    view.onclick = e => { if (e.target === view) view.close(); };
    view.onclose = () => view.remove();
    document.body.append(view);
    view.showModal();
  });
}
