import { PROJECTS, paint } from './projects.js?v=8';
import { esc } from './kit.js?v=8';
const $ = s => document.querySelector(s), room = $('#room'), sheet = $('#project'), me = $('#me');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let world = null, current = null, lastFocus = null, stop = null;

$('#quick').innerHTML = PROJECTS.map(p => `<button type="button" data-open="${p.id}"><i style="background:${p.color}"></i>${esc(p.short)}</button>`).join('')
  + '<button type="button" data-open="about"><i style="background:#1f5c3a"></i>About me</button>';

function fill(p) {
  sheet.style.setProperty('--c', p.color); sheet.style.setProperty('--on', p.on);
  sheet.setAttribute('aria-label', p.title);
  sheet.innerHTML = `<div class="back"><button type="button" data-back>Back to the room</button></div>
    <div class="top"><div><div><h2>${esc(p.title)}</h2><p>${esc(p.lead)}</p></div></div></div>
    <div class="body"><dl class="facts">${p.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>${p.body}</div>`;
  const c = paint(p); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Cover of ${p.title}`);
  sheet.querySelector('.top>div').append(c);
}
async function show(id) {
  if (id === current) return;
  const p = PROJECTS.find(x => x.id === id), el = p ? sheet : me;
  if (!p && id !== 'about') return hide();
  current = id; $('#tip').hidden = true; stop?.(); stop = null;
  sheet.hidden = me.hidden = true;
  if (p) fill(p);
  if (world) {
    const r = await world.flyTo(id, calm ? 0 : 650);
    if (current !== id) return;
    if (p) { el.style.setProperty("--c", p.color); el.style.setProperty("--on", p.on); }
    for (const k of ['t', 'r', 'b', 'l']) el.style.setProperty('--' + k, r[k] + 'px');
  }
  el.hidden = false; el.scrollTop = 0; if (p) stop = p.ready?.(sheet); el.classList.add('in'); el.focus({ preventScroll: true }); room.inert = true;
}
function hide() {
  if (!current) return;
  current = null; stop?.(); stop = null; sheet.hidden = me.hidden = true; room.inert = false;
  world?.home(calm ? 0 : 600); lastFocus?.focus({ preventScroll: true });
}
const route = () => { const id = location.hash.slice(1); id ? show(id) : hide(); };
const go = id => { if (location.hash.slice(1) === id) route(); else location.hash = id; };
addEventListener('hashchange', route);
addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { lastFocus = o; go(o.dataset.open); }
  if (e.target.closest('[data-back]')) go('');
});
addEventListener('keydown', e => { if (e.key === 'Escape' && current) go(''); });

try {
  await Promise.race([Promise.all(['800 40px "Shantell Sans"', '700 40px "Shantell Sans"'].map(f => document.fonts.load(f, 'Mono'))), new Promise(r => setTimeout(r, 2500))]);
} catch {}
try {
  const { build } = await import('./room.js?v=8');
  world = build($('#stage'), $('#tip'), id => { lastFocus = $('#stage'); go(id); });
} catch (err) { console.error(err); const pic = $('#flat img'); pic.src = pic.dataset.src; $('#flat').hidden = false; $('#stage').hidden = true; $('#lead').hidden = true; }
route();
