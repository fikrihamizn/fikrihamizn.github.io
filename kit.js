export const HAND = '"Shantell Sans",cursive';
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// A line chart drawn at its own width, with a crosshair and tooltip. Returns a function that stops it.
export function line(el, o) {
  const T = 14, B = 30, L = 46, R = 14; let W = 0, H = 0;
  const X = i => L + (W - L - R) * i / Math.max(1, o.n - 1), Y = v => T + (H - T - B) * (1 - v / o.max);
  el.innerHTML = '<svg role="img"></svg><div class="tt" hidden></div>'; const svg = el.firstChild, tt = el.lastChild; svg.setAttribute('aria-label', o.label);
  const draw = () => {
    W = el.clientWidth; H = el.clientHeight; if (!W) return; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); let last = -99;
    svg.innerHTML = (o.shade ? `<rect x="${X(o.shade[0])}" y="${T}" width="${X(o.shade[1]) - X(o.shade[0])}" height="${H - T - B}" fill="${o.shade[2]}"/>` : '')
      + o.ticks.map(t => `<path d="M${L} ${Y(t)}H${W - R}" stroke="${t ? '#ddd' : '#000'}"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end">${o.fmt(t)}</text>`).join('')
      + o.x.map(([i, t]) => { const x = X(i), wide = t.length * 7.5; if (x - last < 14 || x + wide / 2 > W + 4) return ''; last = x + wide * (i ? .5 : 1); return `<text x="${i ? x : L}" y="${H - 8}" text-anchor="${i ? 'middle' : 'start'}">${t}</text>`; }).join('')
      + o.series.map(s => { let d = '', up = true; s.v.forEach((v, i) => { if (v == null) { up = true; return; } d += `${up ? 'M' : 'L'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`; up = false; }); return `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>`; }).join('')
      + (o.dot ? `<circle cx="${X(o.dot[0])}" cy="${Y(o.series[o.dot[1]].v[o.dot[0]])}" r="5" fill="${o.series[o.dot[1]].c}" stroke="#fff" stroke-width="2"/>` : '') + `<path class="cx" d="" stroke="#000"/>`;
  };
  const move = e => { const b = el.getBoundingClientRect(), i = Math.max(0, Math.min(o.n - 1, Math.round((e.clientX - b.left - L) / (W - L - R) * (o.n - 1)))); svg.querySelector('.cx').setAttribute('d', `M${X(i)} ${T}V${H - B}`); tt.innerHTML = o.tip(i); tt.hidden = false; tt.style.left = Math.max(0, Math.min(W - tt.offsetWidth, X(i) + (X(i) > W / 2 ? -tt.offsetWidth - 10 : 10))) + 'px'; };
  const off = () => { tt.hidden = true; svg.querySelector('.cx')?.setAttribute('d', ''); };
  el.onpointermove = el.onpointerdown = move; el.onpointerleave = off;
  const ro = new ResizeObserver(draw); ro.observe(el); draw(); return () => ro.disconnect();
}
