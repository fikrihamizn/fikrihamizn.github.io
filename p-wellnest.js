// WellNest: averages calculated from the data table stored inside the Power BI file (20,000 rows), matching the dashboard's own charts
import { HAND } from './kit.js?v=7';
const AVG = {"session":[["Under 45 min",592],["45 to 60 min",829],["60 to 75 min",1120],["75 to 90 min",1362],["90 to 105 min",1796],["Over 105 min",2079]],"workout":[["HIIT",1653],["Strength",1361],["Cardio",1212],["Yoga",897]],"level":[["Beginner",1281],["Intermediate",1277],["Advanced",1282]],"eaten":[["Low-Carb",2045],["Vegan",2039],["Keto",2027],["Balanced",2018],["Paleo",2011],["Vegetarian",2007]],"carbs":[["Low-Carb",252],["Balanced",250],["Paleo",250],["Vegetarian",250],["Keto",248],["Vegan",248]]};
const VIEWS = [
  ['session', 'Session length', 'Average calories burned', 'kcal', 'The clearest pattern on the dashboard. The longest sessions burn about three and a half times as much as the shortest.'],
  ['workout', 'Workout type', 'Average calories burned', 'kcal', 'HIIT burns the most and yoga the least, a gap of about 755 kcal a session.'],
  ['level', 'Difficulty', 'Average calories burned', 'kcal', 'Almost no difference. An exercise being labelled advanced says nothing here about how much it burns.'],
  ['eaten', 'Calories eaten by diet', 'Average calories eaten', 'kcal', 'All six diets sit within 40 kcal of each other.'],
  ['carbs', 'Carbs by diet', 'Average carbohydrates', 'g', 'Keto should be far lower than the rest, and it is not. That is a warning about the data, explained below.']];
const SHOTS = [['overview', 'Overview: how many people, their gender split, average age, height and BMI'], ['fitness', 'Fitness: calories burned by session length, workout type and difficulty'], ['nutrition', 'Nutrition: carbohydrates, proteins, fats and calories for six diet types'], ['allinone', 'All in one: the main fitness and nutrition charts on a single screen']];
export default {
  id: 'wellnest', slot: 'monitorRight', short: 'WellNest', title: 'WellNest fitness and nutrition dashboard',
  color: '#ff8fb3', on: '#000', size: [1120, 700],
  lead: 'What really changes how many calories a workout burns? This Power BI dashboard turns 20,000 fitness and diet records into pages that someone without a data background can read.',
  cover(g, w, h) {
    g.fillStyle = '#ff8fb3'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.font = `800 124px ${HAND}`; g.fillText('WellNest', 58, 168); g.font = `500 46px ${HAND}`; g.fillText('Fitness and nutrition', 62, 238);
    g.lineWidth = 11; g.strokeStyle = '#000'; g.lineJoin = g.lineCap = 'round'; const y = h - 74, top = AVG.workout[0][1];
    AVG.workout.forEach(([, v], i) => { const b = v / top * 300, x = 66 + i * 128; g.fillStyle = ['#ffe45c', '#fff', '#8fd6ff', '#fff'][i]; g.fillRect(x, y - b, 92, b); g.strokeRect(x, y - b, 92, b); }); // real averages by workout type
    const cx = 850, cy = 430; g.fillStyle = '#fff'; for (const s of [-1, 1]) for (const [dx, k] of [[112, 150], [156, 96]]) { g.beginPath(); g.roundRect(cx + s * dx - 22, cy - k / 2, 44, k, 12); g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(cx - 88, cy); g.lineTo(cx + 88, cy); g.lineWidth = 24; g.stroke();
  },
  facts: [['Records', '20,000'], ['Columns', '46'], ['Pages', '4'], ['Built with', 'Power BI']],
  body: `
  <section><h3>The dashboard</h3><p>Four pages, each with one story to tell. Swipe or scroll sideways to see them all.</p>
    <div class="shots" tabindex="0" aria-label="Dashboard screenshots">${SHOTS.map(([f, t], i) => `<figure><img src="wellnest-${f}.webp" width="1960" height="1082" alt="${t}" ${i ? 'loading="lazy"' : ''}><figcaption>${t}</figcaption></figure>`).join('')}</div>
    <p class="note">The Nutrition page is shown with its filter on, covering the 14,416 people who eat about three or more meals a day.</p></section>
  <section><h3>What changes the numbers, and what does not</h3><p>Pick a question to see the averages behind the dashboard’s charts.</p>
    <fieldset class="pick"><legend>Compare by</legend>${VIEWS.map((v, i) => `<label><input type="radio" name="wnView" id="wnView-${v[0]}" value="${i}" ${i ? '' : 'checked'}><span>${v[1]}</span></label>`).join('')}</fieldset>
    <div id="wnRead" aria-live="polite"></div>
    <p class="note">Calculated from all 20,000 records in the Power BI file, with no filter. Session lengths are grouped into bands to make them easier to compare.</p></section>
  <section><h3>Who is in the data</h3><dl class="facts"><div><dt>Women</dt><dd>10,028</dd></div><div><dt>Men</dt><dd>9,972</dd></div><div><dt>Average age</dt><dd>38.9 years</dd></div><div><dt>Average BMI</dt><dd>24.9</dd></div></dl></section>
  <section><h3>What to be careful about</h3><ul class="plain">
    <li>The records look computer-generated. People on a keto diet eat as many carbohydrates as everyone else, and 67 rows have less than zero sugar.</li>
    <li>So the dashboard shows how to explore and present this kind of data. Its averages should not be used as health or fitness advice.</li>
    <li>Longer sessions and more calories burned go together here, but averages alone cannot prove that one causes the other.</li></ul></section>
  <section><h3>Tools</h3><ul class="tools">${['Power BI', 'Power Query', 'Microsoft Excel', 'Dashboard design', 'Data visualisation'].map(t => `<li>${t}</li>`).join('')}</ul></section>`,
  ready(root) {
    const read = root.querySelector('#wnRead'), show = () => {
      const [k, , what, unit, say] = VIEWS[+root.querySelector('[name=wnView]:checked').value], rows = AVG[k], max = Math.max(...rows.map(r => r[1]));
      read.innerHTML = `<p class="note">${what}, in ${unit}</p><div class="bars wide">${rows.map(([n, v]) => `<div><b>${n}</b><span><i style="width:${v / max * 78}%;background:#c2185b"></i>${v.toLocaleString('en-US')}</span></div>`).join('')}</div><p><b>${say}</b></p>`;
    };
    root.querySelectorAll('[name=wnView]').forEach(i => i.addEventListener('change', show)); show();
  }
};
