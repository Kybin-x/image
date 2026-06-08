/* ============================================================
   home.js · renders the landing page (hero is in HTML, grid here)
   ============================================================ */

import { TOOLS, ICONS, toolHue, catLabel, mountShell, el } from './core.js';

mountShell('home');

const grid = document.getElementById('grid');
const cats = ['all', ...new Set(TOOLS.map(t => t.cat))];

function card(t) {
  const a = el('a', { class: 'card', href: t.href, 'data-cat': t.cat });
  a.style.setProperty('--hue', toolHue(t.cat));
  a.innerHTML = `
    ${t.tag ? `<span class="tag">${t.tag}</span>` : ''}
    <span class="ic">${ICONS[t.icon] || ICONS.spark}</span>
    <h3>${t.title}</h3>
    <p>${t.desc}</p>
    <span class="go">打开工具 ${ICONS.arrow}</span>`;
  return a;
}

TOOLS.forEach(t => grid.appendChild(card(t)));

/* filter tabs */
const filters = document.getElementById('filters');
cats.forEach((c, i) => {
  const b = el('button', { class: i === 0 ? 'on' : '' }, c === 'all' ? '全部' : catLabel(c));
  b.addEventListener('click', () => {
    filters.querySelectorAll('button').forEach(x => x.classList.remove('on'));
    b.classList.add('on');
    grid.querySelectorAll('.card').forEach(card => {
      card.classList.toggle('hide', c !== 'all' && card.dataset.cat !== c);
    });
  });
  filters.appendChild(b);
});

/* fill in the cross-sell icon */
const nsIc = document.querySelector('.note-strip .ns-ic');
if (nsIc) nsIc.innerHTML = ICONS.shield;
