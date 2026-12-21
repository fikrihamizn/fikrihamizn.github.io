// HeartExpert: the decision steps and factor weights are the ones in the project's own FastAPI code (final report, section 3.4).
// Only fixed example patients are offered here. Do not turn this into a live symptom checker.
import { HAND } from './kit.js?v=4';
const WEIGH = { age: { Elderly: 'high', 'Middle-aged': 'medium' }, 'chest pain': { Severe: 'high', Moderate: 'medium', Mild: 'medium' }, 'short of breath': { Yes: 'high' }, 'cold sweat': { Yes: 'high' }, fatigue: { Yes: 'medium' }, dizziness: { Yes: 'medium' }, smoker: { Yes: 'high' }, diabetes: { Yes: 'high' }, 'blood pressure': { High: 'high', Elevated: 'medium' }, 'family history': { Yes: 'high' }, inactive: { Yes: 'medium' } };
const PATIENTS = [
  ['Ali, 62', { age: 'Elderly', 'chest pain': 'Severe', 'short of breath': 'Yes', 'cold sweat': 'Yes', fatigue: 'Yes', dizziness: 'Yes', smoker: 'Yes', diabetes: 'Yes', 'blood pressure': 'High', 'family history': 'Yes', inactive: 'Yes' }],
  ['Quiet signs, with diabetes', { age: 'Young', 'short of breath': 'Yes', 'cold sweat': 'Yes', diabetes: 'Yes' }],
  ['Older and inactive', { age: 'Elderly', 'chest pain': 'Mild', 'cold sweat': 'Yes', fatigue: 'Yes', dizziness: 'Yes', inactive: 'Yes' }],
  ['Healthy young adult', { age: 'Young' }]];
const STEPS = [['Four or more major factors', 'High'], ['Diabetes, short of breath and a cold sweat together', 'High'], ['At least one major factor', 'Moderate'], ['Three or more lesser factors', 'Moderate'], ['None of the above', 'Low']];
const LOOK = { High: ['#000', '#fff'], Moderate: ['#ffd3d3', '#000'], Low: ['#fff', '#000'] };
function decide(p) {
  const f = Object.entries(p).map(([k, v]) => [k, v, WEIGH[k][v]]).filter(x => x[2]), major = f.filter(x => x[2] === 'high').length, lesser = f.length - major;
  const step = major >= 4 ? 0 : p.diabetes && p['short of breath'] && p['cold sweat'] ? 1 : major ? 2 : lesser >= 3 ? 3 : 4;
  return { f, major, lesser, step, risk: STEPS[step][1] };
}
const SHOTS = [['home', 'The questionnaire, with every answer echoed beside it'], ['high', 'High risk: black, urgent and impossible to miss'], ['moderate', 'Moderate risk: a red outline and follow-up advice'], ['low', 'Low risk: calm, with healthy habits to keep']];
export default {
  id: 'heart-risk', slot: 'wallSmallA', short: 'Heart risk', title: 'Heart attack risk expert system',
  color: '#ff6464', on: '#000', size: [1120, 832],
  lead: 'Can a computer reason through heart risk the way a checklist-minded expert would, and explain itself? HeartExpert weighs 12 answers, gives a risk level and shows the rule behind it.',
  cover(g, w, h) {
    g.fillStyle = '#ff6464'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.font = `800 128px ${HAND}`; g.fillText('Heart risk', 62, 172); g.font = `500 52px ${HAND}`; g.fillText('An expert system', 66, 250);
    g.save(); g.translate(w * .5, h * .655); g.scale(2.5, 2.35); const p = new Path2D('M0 78C-70 30 -92 0 -92 -34C-92 -66 -66 -84 -42 -84C-22 -84 -8 -74 0 -58C8 -74 22 -84 42 -84C66 -84 92 -66 92 -34C92 0 70 30 0 78Z'); g.fillStyle = '#fff'; g.fill(p); g.lineWidth = 5; g.strokeStyle = '#000'; g.lineJoin = 'round'; g.stroke(p); g.restore();
    g.lineWidth = 17; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#000'; g.beginPath(); [[0, .64], [.33, .64], [.38, .58], [.42, .64], [.455, .64], [.485, .46], [.53, .83], [.565, .64], [.61, .64], [.65, .59], [.69, .64], [1, .64]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](w * x, h * y)); g.stroke();
  },
  facts: [['Questions asked', '12'], ['Possible answer sets', '18,432'], ['Risk levels', '3'], ['Built with', 'React, FastAPI']],
  body: `
  <section class="wait"><h3>This is a student project, not a medical tool</h3><p>Chest pain, trouble breathing or a cold sweat can be signs of a heart attack. If that is happening to you or someone near you, call emergency services now. In Malaysia, call 999.</p></section>
  <section><h3>Follow its reasoning</h3><p>Choose an example patient to see which factors count, and which of the five checks decides the result. The first check that fits wins.</p>
    <fieldset class="pick"><legend>Example patient</legend>${PATIENTS.map(([n], i) => `<label><input type="radio" name="hrP" id="hrP${i}" value="${i}" ${i ? '' : 'checked'}><span>${n}</span></label>`).join('')}</fieldset>
    <div class="ask" id="hrRead" aria-live="polite"></div>
    <p class="note">The patients are invented. The steps and weights come from the project’s own code.</p></section>
  <section><h3>The app</h3><p>Swipe or scroll sideways to see every screen.</p>
    <div class="shots" tabindex="0" aria-label="App screenshots">${SHOTS.map(([f, t], i) => `<figure><img src="heart-${f}.webp" width="1680" height="1050" alt="${t}" ${i ? 'loading="lazy"' : ''}><figcaption>${t}</figcaption></figure>`).join('')}</div></section>
  <section><h3>How it was built</h3><ul class="path">
    <li><b>Gather the knowledge</b>Read guidance from the CDC, Mayo Clinic, Cleveland Clinic and others.</li>
    <li><b>Map it</b>Link the patient to symptoms, history and habits in a semantic network.</li>
    <li><b>Turn it into rules</b>Write IF and THEN rules, applied by forward chaining from the answers to a result.</li>
    <li><b>Serve it</b>A FastAPI service checks the answers and runs the engine.</li>
    <li><b>Show it</b>A React interface asks the questions and prints the rule behind each result.</li></ul></section>
  <section><h3>It rarely says “low”</h3><p>What the engine returns across all 18,432 possible sets of answers.</p>
    <div class="bars wide">${[['High', 8848], ['Moderate', 9528], ['Low', 56]].map(([n, v]) => `<div><b>${n}</b><span><i style="width:${Math.max(.4, v / 9528 * 78)}%;background:#c62828"></i>${v.toLocaleString('en-US')}</span></div>`).join('')}</div>
    <p class="note">This counts combinations, not real people. Most of them contain at least one major factor.</p></section>
  <section><h3>What needs fixing before anyone relies on it</h3><ul class="plain">
    <li>Severe chest pain on its own comes back as Moderate, with advice to book a checkup. In real life that is a reason to call for help at once.</li>
    <li>The rules come from published guidance. No cardiologist has reviewed them.</li>
    <li>It depends on honest answers, uses no ECG or blood test, and cannot detect a silent heart attack.</li></ul></section>
  <section><h3>Where it could go next</h3><ul class="plain"><li>Read heart rate and blood pressure from wearables.</li><li>Connect people in the high group to a real clinician.</li><li>Cover more conditions, such as arrhythmia and heart failure.</li></ul></section>
  <section><h3>Tools</h3><ul class="tools">${['Python', 'FastAPI', 'Pydantic', 'ReactJS', 'Lucide React', 'Rule-based reasoning', 'Semantic network'].map(t => `<li>${t}</li>`).join('')}</ul></section>
  <p class="note">A group project by a team of four for a knowledge-based systems course.</p>`,
  ready(root) {
    const read = root.querySelector('#hrRead'), show = () => {
      const r = decide(PATIENTS[+root.querySelector('[name=hrP]:checked').value][1]), [bg, ink] = LOOK[r.risk];
      const list = k => r.f.filter(x => x[2] === k).map(([n, v]) => `<li>${n[0].toUpperCase() + n.slice(1)}${v === 'Yes' ? '' : `: ${v.toLowerCase()}`}</li>`).join('') || '<li>None</li>';
      read.innerHTML = `<div class="hr"><b>Major factors: ${r.major}</b><ul class="tools">${list('high')}</ul><b>Lesser factors: ${r.lesser}</b><ul class="tools">${list('medium')}</ul></div>
        <div class="hr"><ol class="steps">${STEPS.map(([t], i) => `<li class="${i === r.step ? 'hit' : i > r.step ? 'skip' : ''}">${t}<span>${i === r.step ? 'Fits' : i < r.step ? 'No' : 'Not reached'}</span></li>`).join('')}</ol><p class="band" style="background:${bg};color:${ink}"><b>${r.risk} risk</b></p></div>`;
    };
    root.querySelectorAll('[name=hrP]').forEach(i => i.addEventListener('change', show)); show();
  }
};
