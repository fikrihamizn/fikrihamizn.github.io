// Smart parking: a JavaScript version of the Python genetic algorithm in the report (same data, weights and steps)
import { HAND, line } from './kit.js?v=8';
const S = [['P1', 5, 'Disabled'], ['P2', 15, 'Standard'], ['P3', 20, 'EV'], ['P4', 25, 'Standard'], ['P5', 30, 'EV'], ['P6', 35, 'Standard']];
const V = ['General', 'EV', 'General', 'Disabled', 'EV'], BEST = 47.5;
const wrong = (v, s) => V[v] !== 'General' && S[s][2] !== V[v];
const cost = c => c.reduce((t, s, v) => t + .5 * S[s][1] + (wrong(v, s) ? (V[v] === 'Disabled' ? .3 * 200 : .2 * 100) : 0), 0);
const fit = c => 1 / (1 + cost(c)), rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function evolve({ mut, gens, size, tol = 20 }) {
  const pop = []; while (pop.length < size) { const c = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 5); if (!pop.some(p => p.join() === c.join())) pop.push(c); }
  const best = [], mean = []; let top = null, topFit = -1, idle = 0;
  for (let g = 0; g < gens; g++) {
    const [a, b] = [...pop].sort((x, y) => fit(y) - fit(x)), cut = 1 + rnd(3), kid = a.slice(0, cut);
    for (const s of b) if (!kid.includes(s) && kid.length < 5) kid.push(s);
    if (kid.length < 5) kid.push(...shuffle([0, 1, 2, 3, 4, 5].filter(s => !kid.includes(s))).slice(0, 5 - kid.length));
    if (Math.random() < mut) { const i = rnd(5); let j = rnd(4); if (j >= i) j++; [kid[i], kid[j]] = [kid[j], kid[i]]; }
    let w = 0; pop.forEach((c, i) => { if (fit(c) < fit(pop[w])) w = i; }); pop.splice(w, 1); pop.push(kid);
    const lead = pop.reduce((x, y) => fit(y) > fit(x) ? y : x); best.push(fit(lead)); mean.push(pop.reduce((t, c) => t + fit(c), 0) / size);
    if (fit(lead) > topFit) { top = lead; topFit = fit(lead); idle = 0; } else if (++idle >= tol) break;
  }
  return { top, best, mean };
}
const SET = [{ n: 'Default', mut: .2, gens: 50, size: 15 }, { n: 'More generations', mut: .2, gens: 100, size: 15 }, { n: 'Small population', mut: .2, gens: 50, size: 5 }, { n: 'More mutation', mut: .5, gens: 100, size: 15 }];
const RUNS = [[57.5, 'Every rule met'], [70, 'One EV without a charger'], [112.5, 'Disabled driver in the furthest space'], [72.5, 'One EV without a charger']];
const car = (body, stroke = '#000') => `<svg viewBox="0 0 60 100" aria-hidden="true"><rect x="8" y="4" width="44" height="92" rx="15" fill="${body}" stroke="${stroke}" stroke-width="3.5"/><path d="M14 34Q30 24 46 34L42 46H18ZM18 74H42L45 84Q30 90 15 84Z" fill="#000"/><path d="M4 32h5M51 32h5" stroke="${stroke}" stroke-width="4"/></svg>`;
const HUE = { General: '#fff', EV: '#ffe600', Disabled: '#5bb8ff' };

export default {
  id: 'smart-parking', slot: 'couchBook', short: 'Smart parking', title: 'Smart parking with a genetic algorithm',
  color: '#00b487', on: '#000', size: [760, 1020],
  lead: 'Who should park where? This optimization project lets good parking plans evolve, so disabled drivers get the nearest space, electric cars get a charger and everyone walks less.',
  cover(g, w, h) {
    g.fillStyle = '#00b487'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.font = `800 116px ${HAND}`; g.fillText('Smart', 54, 150); g.fillText('parking', 54, 262);
    g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = 'round'; const y0 = 350, bw = (w - 108) / 3, bh = 290;
    for (let r = 0; r < 2; r++) for (let i = 0; i <= 3; i++) { g.beginPath(); g.moveTo(54 + i * bw, y0 + r * (bh + 20)); g.lineTo(54 + i * bw, y0 + r * (bh + 20) + bh - 22); g.stroke(); }
    [['#5bb8ff', 0, 0], ['#fff', 1, 0], ['#ffe600', 2, 0], ['#fff', 0, 1], ['#ffe600', 1, 1]].forEach(([c, i, r]) => { const x = 54 + i * bw + bw / 2 - 62, y = y0 + r * (bh + 20) + 24; g.save(); g.translate(x, y); g.scale(2.06, 2.2); g.lineWidth = 3.5; g.strokeStyle = '#000'; g.fillStyle = c; g.beginPath(); g.roundRect(8, 4, 44, 92, 15); g.fill(); g.stroke(); g.fillStyle = '#000'; g.fill(new Path2D('M14 34Q30 24 46 34L42 46H18ZM18 74H42L45 84Q30 90 15 84Z')); g.restore(); });
    g.fillStyle = '#fff'; g.font = `800 120px ${HAND}`; g.textAlign = 'center'; g.fillText('P', 54 + 2.5 * bw, y0 + bh + 20 + 178); g.textAlign = 'left';
  },
  facts: [['Case study', '5 vehicles, 6 spaces'], ['Possible plans', '720'], ['Lowest possible cost', '47.5'], ['Built with', 'Python']],
  body: `
  <section><h3>The problem</h3><p>Most car parks work first come, first served. That ignores who needs to be close to the door and who needs a charger. With more cars and spaces, the number of possible plans grows far too quickly to check by hand.</p></section>
  <section><h3>Watch it find a plan</h3><p>Each run starts with random plans, breeds the best two, sometimes swaps a pair of cars, and drops the worst plan. Lower cost is better.</p>
    <fieldset class="pick"><legend>Settings</legend>${SET.map((s, i) => `<label><input type="radio" name="gaSet" id="gaSet${i}" value="${i}" ${i ? '' : 'checked'}><span>${s.n}</span></label>`).join('')}</fieldset>
    <p class="note" id="gaDesc"></p>
    <div class="acts"><button type="button" id="gaRun">Run once</button><button type="button" id="gaMany">Run 500 times</button></div>
    <div class="lot" id="gaLot"></div><p class="key"><span><i style="background:#5bb8ff"></i>Disabled driver</span><span><i style="background:#ffe600"></i>Electric</span><span><i style="background:#fff;border:2px solid #000"></i>General</span></p>
    <p class="big" id="gaOut" aria-live="polite"></p>
    <p class="key"><span><i style="background:#0b8f6a"></i>Best plan’s fitness</span><span><i class="dash"></i>Average fitness</span></p><div class="chart small" id="gaChart"></div>
    <p class="note">A JavaScript version of the Python program, using the same data, weights and steps. The starting plans are random, so every run is different.</p></section>
  <section><h3>How a plan is scored</h3><ul class="path"><li><b>Distance</b>Half a point for every metre between the entrance and each car’s space.</li><li><b>Accessibility</b>60 points if a disabled driver is not in the disabled space.</li><li><b>Charging</b>20 points for each electric car without a charger.</li></ul>
    <p class="note">Nothing forbids a bad plan. The penalties make it expensive, so it dies out.</p></section>
  <section><h3>What the original tests showed</h3><p>The report shows one run for each of four settings. Only the default settings met every rule, and even that plan was not the cheapest possible.</p>
    <div class="bars wide">${RUNS.map(([v, t], i) => `<div><b>${SET[i].n}</b><span><i style="width:${v / 1.6}%;background:${i ? '#000' : '#0b8f6a'}"></i>${v}</span><em>${t}</em></div>`).join('')}<div><b>Best possible</b><span><i style="width:${BEST / 1.6}%;background:#8a8a8a"></i>${BEST}</span><em>Checked against all 720 plans</em></div></div>
    <p class="note">One run per setting cannot show which setting is best, because luck plays a large part. Try “Run 500 times” above to compare them fairly.</p></section>
  <section><h3>Where it could go next</h3><ul class="plain"><li>Scale up to 50 to 200 vehicles across several parking zones.</li><li>Use live sensor data, so the plan updates as cars come and go.</li><li>Show trade-offs side by side with NSGA-II, a method that needs no fixed weights.</li><li>Let mutation adapt as the search settles down.</li></ul></section>
  <section><h3>Tools</h3><ul class="tools">${['Python', 'Genetic algorithm', 'Multi-objective optimization', 'Matplotlib'].map(t => `<li>${t}</li>`).join('')}</ul></section>`,
  ready(root) {
    const $ = s => root.querySelector(s), set = () => SET[+root.querySelector('[name=gaSet]:checked').value]; let stop = null;
    const legal = c => c.every((s, v) => !wrong(v, s));
    const lot = c => { $('#gaLot').innerHTML = S.map(([n, d, t], s) => { const v = c.indexOf(s), bad = v >= 0 && wrong(v, s); return `<div class="${bad ? 'bad' : ''}"><b>${n}</b><small>${d} m</small><div>${v < 0 ? '<span class="free">Empty</span>' : car(HUE[V[v]])}</div><small>${t === 'EV' ? 'Charger' : t}</small>${bad ? '<strong>Wrong space</strong>' : ''}</div>`; }).join(''); };
    const once = () => { const r = evolve(set()), k = cost(r.top); lot(r.top);
      $('#gaOut').innerHTML = `Cost ${k} <span>${k === BEST ? 'The best possible plan' : legal(r.top) ? 'Every rule met, but not the cheapest plan' : 'A rule is broken. This run got stuck, so try another.'}</span>`;
      stop?.(); stop = line($('#gaChart'), { n: r.best.length, max: .022, ticks: [0, .01, .02], label: 'Fitness by generation', series: [{ v: r.best, c: '#0b8f6a' }, { v: r.mean, c: '#000', dash: '5 4' }], x: r.best.map((_, i) => (i + 1) % 10 === 0 || i === 0 ? [i, `${i ? '' : 'Generation '}${i + 1}`] : 0).filter(Boolean), fmt: v => v.toFixed(2), tip: i => `<b>Generation ${i + 1}</b><br>Best ${r.best[i].toFixed(4)}<br>Average ${r.mean[i].toFixed(4)}` }); };
    const many = () => { let b = 0, ok = 0; for (let i = 0; i < 500; i++) { const t = evolve(set()).top; if (cost(t) === BEST) b++; if (legal(t)) ok++; } $('#gaOut').innerHTML = `${Math.round(ok / 5)}% met every rule <span>${Math.round(b / 5)}% found the best possible plan, over 500 runs with “${set().n}”. The car park shows the last single run.</span>`; };
    const desc = () => { const s = set(); $('#gaDesc').textContent = `Up to ${s.gens} generations, ${s.size} plans at a time, ${s.mut * 100}% chance of a swap.`; };
    root.querySelectorAll('[name=gaSet]').forEach(i => i.addEventListener('change', () => { desc(); once(); })); $('#gaRun').onclick = once; $('#gaMany').onclick = many; desc(); once();
    return () => stop?.();
  }
};
