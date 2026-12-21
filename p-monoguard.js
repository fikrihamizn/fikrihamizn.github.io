// MonoGuard: figures from results/ in the project folder (test year 2023 unless said otherwise)
import { esc, HAND } from './kit.js?v=8';
const NAME = { linreg: 'Linear Regression', logreg: 'Logistic Regression', rf: 'Random Forest', xgb: 'XGBoost', lstm: 'LSTM', gru: 'GRU' };
const SHORT = { linreg: 'LinR', logreg: 'LogR', rf: 'RF', xgb: 'XGB', lstm: 'LSTM', gru: 'GRU' };
// model a, model b, MRI, prediction correlation, error overlap, SHAP overlap, stock-days both wrong
const PAIRS = [["linreg","logreg",0.79,0.98,0.9,0.43,543],["rf","xgb",0.55,0.61,0.57,0.43,418],["logreg","rf",0.5,0.53,0.54,0.43,392],["logreg","xgb",0.49,0.39,0.45,0.67,362],["logreg","gru",0.44,0.45,0.43,0.43,358],["linreg","rf",0.43,0.5,0.53,0.25,388],["linreg","gru",0.38,0.43,0.44,0.25,361],["linreg","xgb",0.37,0.38,0.47,0.25,374],["rf","gru",0.35,0.33,0.47,0.25,372],["lstm","gru",0.33,0.3,0.46,0.25,373],["rf","lstm",0.29,0.11,0.39,0.43,317],["xgb","gru",0.28,0.21,0.4,0.25,343],["logreg","lstm",0.27,0.22,0.37,0.25,310],["linreg","lstm",0.26,0.2,0.36,0.25,304],["xgb","lstm",0.18,0.03,0.31,0.25,277]];
const band = v => v >= .6 ? ['High', '#ff5c6c'] : v >= .4 ? ['Medium', '#ffb547'] : ['Low', '#6fd0c6'];
const find = (a, b) => PAIRS.find(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
const PERIODS = [['Test year 2023', 15.1, 30.4], ['Stable market 2017 to 2019', 16.3, 30.9], ['COVID-19 crash 2020', 16.4, 28.4], ['Recovery 2020 to 2021', 17.9, 28.5]];
const SHOTS = [['overview', 'Overview: every pair of models as a hexagon, with alerts beside it'], ['audit', 'Model Audit: the full risk matrix and a sortable list of pairs'], ['stress', 'Stress Monitor: similarity through calm markets, the 2020 crash and the recovery'], ['diversity', 'Diversity Advisor: the most varied mix of models against the most similar one']];

export default {
  id: 'monoguard', slot: 'monitorLeft', short: 'MonoGuard', title: 'MonoGuard',
  color: '#2f8fd8', on: '#000', size: [1120, 680],
  lead: 'If every trading model thinks alike, they all get it wrong on the same day. MonoGuard measures how alike six market prediction models really are, and shows where the risk sits.',
  cover(g, w, h) {
    g.fillStyle = '#2f8fd8'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(52, 74); g.scale(7.4, 7.4); // the project's own logo: a shield over three overlapping circles
    g.fillStyle = '#fff'; g.fill(new Path2D('M16 1.8 28.2 6.3V14.8C28.2 22.4 23 27.7 16 30.2 9 27.7 3.8 22.4 3.8 14.8V6.3Z'));
    g.strokeStyle = '#2f8fd8'; g.lineWidth = 1.5; for (const [x, y] of [[13.3, 13.2], [18.7, 13.2], [16, 17.9]]) { g.beginPath(); g.arc(x, y, 4.3, 0, 7); g.stroke(); }
    g.restore();
    g.fillStyle = '#000'; g.font = `800 84px ${HAND}`; g.fillText('MonoGuard', 60, h - 176); g.font = `500 41px ${HAND}`; g.fillText('Do your models', 62, h - 112); g.fillText('all think alike?', 62, h - 62);
    const r = 62; [...PAIRS].slice(0, 15).forEach((p, i) => { // one hexagon per model pair, real values
      const row = Math.floor(i / 3), x = w - 372 + (i % 3) * r * 1.8 + (row % 2) * r * .9, y = 92 + row * r * 1.56; g.beginPath();
      for (let k = 0; k < 6; k++) g.lineTo(x + r * Math.sin(k * Math.PI / 3), y + r * Math.cos(k * Math.PI / 3)); g.closePath(); g.fillStyle = band(p[2])[1]; g.fill(); g.lineWidth = 7; g.strokeStyle = '#000'; g.lineJoin = 'round'; g.stroke();
    });
  },
  facts: [['Type', 'Final year project'], ['Models compared', '6'], ['Data', '5 US stocks, 2014 to 2023'], ['Built with', 'Python, Streamlit']],
  body: `
  <section><h3>Similar models fail together about twice as often</h3>
    <p>MonoGuard picks the most varied and the most similar trio of models using earlier data, then tests both on a period they have not seen. The bars show how often all three models in a trio were wrong on the same stock on the same day.</p>
    <p class="key"><span><i style="background:#0b8f6a"></i>Most varied trio</span><span><i style="background:#e0364a"></i>Most similar trio</span></p>
    <div class="bars">${PERIODS.map(([n, a, b]) => `<div><b>${n}</b><span title="${n}, most varied trio: ${a}%"><i style="width:${a * 2.6}%;background:#0b8f6a"></i>${a}%</span><span title="${n}, most similar trio: ${b}%"><i style="width:${b * 2.6}%;background:#e0364a"></i>${b}%</span></div>`).join('')}</div>
    <p class="note">Part of this comes from Linear and Logistic Regression being near twins. Without that pair, the 2023 gap shrinks from 2.0 to 1.5 times, and is still significant. The crash covers only 50 trading days, so its gap is not statistically significant.</p></section>
  <section><h3>How alike is each pair?</h3>
    <p>The Monoculture Risk Index runs from 0 (nothing in common) to 1 (identical). Two unrelated models score about 0.15. Choose a square to see what the score is made of.</p>
    <div class="mri"><div class="grid" id="mriGrid"></div><div class="read" id="mriRead" aria-live="polite"></div></div></section>
  <section><h3>What goes into the index</h3><ul class="path">
    <li><b>Same predictions, 40%</b>How closely the two models’ scores move together.</li>
    <li><b>Same mistakes, 30%</b>Of the days at least one model got wrong, how many both got wrong.</li>
    <li><b>Same reasons, 30%</b>How many of their five most important inputs they share, found with SHAP.</li></ul>
    <p class="note">Changing those weights by up to 0.10 in either direction left every pair in the same risk band for 2023.</p></section>
  <section><h3>The dashboard</h3><p>Seven pages, built as a monitoring console. All 44 automated test cases pass. Swipe or scroll sideways to see more.</p>
    <div class="shots" tabindex="0" aria-label="Dashboard screenshots">${SHOTS.map(([f, t], i) => `<figure><img src="monoguard-${f}.webp" width="1680" height="1050" alt="${esc(t)}" ${i ? 'loading="lazy"' : ''}><figcaption>${esc(t)}</figcaption></figure>`).join('')}</div></section>
  <section><h3>An AI analyst that has to show its numbers</h3><p>A language model explains any result in plain English, using only MonoGuard’s own figures. Every number in its answer is checked against the results, and anything unsupported is highlighted. In a reliability test of 12 tasks asked five times each, all 60 answers from the main model used only numbers found in the results.</p></section>
  <section><h3>What it does not claim</h3><ul class="plain">
    <li>It is not a way to beat the market. The best model was right 55.5% of the time in 2023, and simply guessing “up” every day scored 55.6%.</li>
    <li>The results cover five large US stocks and six types of model. Other markets may behave differently.</li>
    <li>The model version was chosen using 2023, so that year is slightly optimistic. The other three periods are the independent check.</li></ul></section>
  <section><h3>Tools</h3><ul class="tools">${['Python', 'scikit-learn', 'XGBoost', 'PyTorch', 'SHAP', 'VADER sentiment', 'pandas', 'Streamlit', 'Plotly', 'LLM APIs', 'pytest'].map(t => `<li>${t}</li>`).join('')}</ul></section>`,
  ready(root) {
    const M = Object.keys(NAME), grid = root.querySelector('#mriGrid'), read = root.querySelector('#mriRead');
    grid.innerHTML = `<span></span>${M.slice(0, 5).map(m => `<span class="h">${SHORT[m]}</span>`).join('')}` + M.map((a, i) => i === 0 ? '' : `<span class="h">${SHORT[a]}</span>` + M.slice(0, 5).map((b, j) => {
      if (j >= i) return '<span></span>';
      const p = find(a, b); return `<button type="button" data-p="${a},${b}" style="background:${band(p[2])[1]}" aria-label="${NAME[a]} and ${NAME[b]}, ${p[2].toFixed(2)}">${p[2].toFixed(2)}</button>`;
    }).join('')).join('');
    const pick = (a, b) => {
      const p = find(a, b); grid.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.p === `${a},${b}`));
      read.innerHTML = `<h4>${NAME[p[0]]} and ${NAME[p[1]]}</h4><p class="big">${p[2].toFixed(2)} <span>${band(p[2])[0]} risk</span></p><div class="bars one">${[['Same predictions', p[3]], ['Same mistakes', p[4]], ['Same reasons', p[5]]].map(([n, v]) => `<div><b>${n}</b><span><i style="width:${v * 80}%;background:#000"></i>${v.toFixed(2)}</span></div>`).join('')}</div><p>Both were wrong on ${p[6]} of 1,235 stock-days.</p>`;
    };
    grid.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(...b.dataset.p.split(',')); }); pick('logreg', 'linreg');
  }
};
