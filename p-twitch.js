// Twitch regression: figures from the project's output/ folder and report
import { HAND, line } from './kit.js?v=8';
// month, hours watched (millions), Model 7 value. The last month was held back, so its model value is a forecast.
const D = [["2016-01",480.2,null],["2016-02",441.9,442.7],["2016-03",490.7,433.0],["2016-04",378.0,442.8],["2016-05",449.8,401.4],["2016-06",446.4,412.1],["2016-07",446.3,433.7],["2016-08",382.1,416.2],["2016-09",362.8,371.7],["2016-10",453.0,365.8],["2016-11",449.7,393.6],["2016-12",490.5,453.6],["2017-01",601.3,506.0],["2017-02",500.9,516.8],["2017-03",516.4,417.2],["2017-04",535.4,409.8],["2017-05",506.9,508.9],["2017-06",510.8,493.7],["2017-07",566.9,522.2],["2017-08",533.5,538.9],["2017-09",527.6,501.6],["2017-10",585.2,520.5],["2017-11",575.6,555.3],["2017-12",573.1,576.5],["2018-01",720.2,643.0],["2018-02",615.7,710.3],["2018-03",721.3,747.3],["2018-04",729.3,794.2],["2018-05",762.2,825.7],["2018-06",789.1,845.3],["2018-07",796.2,896.6],["2018-08",855.9,930.9],["2018-09",815.1,938.4],["2018-10",852.7,912.4],["2018-11",865.6,916.1],["2018-12",846.0,988.4],["2019-01",949.1,1004.2],["2019-02",881.5,1012.1],["2019-03",947.7,1013.3],["2019-04",888.3,1015.9],["2019-05",939.5,975.1],["2019-06",939.1,968.7],["2019-07",916.7,978.7],["2019-08",999.2,961.9],["2019-09",878.1,960.4],["2019-10",900.3,888.5],["2019-11",879.2,891.5],["2019-12",881.5,908.8],["2020-01",1010.0,954.8],["2020-02",981.8,972.7],["2020-03",1218.4,1269.1],["2020-04",1792.3,1423.2],["2020-05",1755.8,1837.2],["2020-06",1629.3,1744.5],["2020-07",1572.6,1696.2],["2020-08",1620.7,1673.7],["2020-09",1585.5,1666.4],["2020-10",1774.1,1703.2],["2020-11",1789.2,1825.8],["2020-12",1877.3,1901.6],["2021-01",2173.8,2076.0],["2021-02",1979.6,2201.1],["2021-03",2181.7,2155.6],["2021-04",2238.0,2208.6],["2021-05",2308.3,2183.3],["2021-06",1963.6,2136.8],["2021-07",1953.9,1965.6],["2021-08",1974.6,1949.9],["2021-09",1857.5,1893.7],["2021-10",2020.2,1804.7],["2021-11",1812.1,1870.4],["2021-12",1872.4,1765.1],["2022-01",2162.4,1964.8],["2022-02",1983.5,2034.0],["2022-03",1934.6,1957.4],["2022-04",1869.8,1865.3],["2022-05",1894.1,1793.9],["2022-06",1834.8,1810.4],["2022-07",1897.3,1839.1],["2022-08",1953.2,1863.6],["2022-09",1817.1,1824.8],["2022-10",1883.3,1767.2],["2022-11",1694.3,1765.9],["2022-12",1674.1,1657.4],["2023-01",1867.0,1739.7],["2023-02",1712.0,1782.4],["2023-03",1790.5,1760.8],["2023-04",1757.7,1757.2],["2023-05",1812.6,1708.6],["2023-06",1755.7,1739.9],["2023-07",1826.3,1756.2],["2023-08",1787.3,1798.7],["2023-09",1690.5,1758.1],["2023-10",1820.2,1679.0],["2023-11",1774.2,1776.6],["2023-12",1842.7,1800.3],["2024-01",1963.4,1929.1],["2024-02",1797.0,1925.0],["2024-03",1826.6,1844.0],["2024-04",1689.1,1783.5],["2024-05",1727.1,1687.2],["2024-06",1617.7,1692.4],["2024-07",1660.4,1668.0],["2024-08",1711.4,1695.7],["2024-09",1699.0,1666.5]];
const MODELS = [['1', 'Streams, channels, games, COVID', '0.979', '0.98', 'Inputs overlap too much. Streams removed.'], ['2', 'Channels, games, COVID', '0.978', '1.04', 'Still overlapping. Games removed.'], ['3', 'Channels, COVID', '0.972', '0.89', 'COVID has the wrong sign. Removed.'], ['4', 'Channels', '0.972', '0.88', 'Errors follow a pattern. Last month’s hours added, then restarted.'], ['5', 'Streams, channels, games, COVID, last month', '0.983', '1.90', 'Channels not significant. Removed.'], ['6', 'Streams, games, COVID, last month', '0.983', '1.95', 'Games overlaps too much. Removed.'], ['7', 'Streams, COVID, last month', '0.979', '2.03', 'Every input significant with the expected sign. Final model.']];
const mon = s => new Date(s + '-15').toLocaleString('en-GB', { month: 'short', year: 'numeric' }), num = v => Math.round(v).toLocaleString('en-US');
export default {
  id: 'twitch-forecast', slot: 'wallBig', short: 'Twitch forecast', title: 'Forecasting monthly Twitch viewership',
  color: '#6a35ff', on: '#fff', size: [1200, 860],
  lead: 'What makes people watch more Twitch? A time series regression in R finds three drivers, then predicts a month it has never seen to within 2%.',
  cover(g, w, h) {
    g.fillStyle = '#6a35ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `800 92px ${HAND}`;
    ['Forecasting', 'Twitch', 'viewership'].forEach((t, i) => g.fillText(t, 70, 150 + i * 98));
    const bw = (w - 140) / D.length; D.forEach((d, i) => { const v = d[1] / 2308.3 * 440, last = i === D.length - 1; g.fillStyle = last ? '#ffd60a' : '#fff'; g.fillRect(70 + i * bw - (last ? 6 : 0), h - 60 - v, last ? 14 : bw * .62, v); });
  },
  facts: [['Data', '105 months, 2016 to 2024'], ['Variation explained', '97.9%'], ['Forecast error', '1.91%'], ['Built with', 'R']],
  body: `
  <section><h3>The model follows viewing closely, even through 2020</h3>
    <p>Hours watched on Twitch each month, in millions. Viewing grew steadily, jumped when lockdowns began, peaked at 2,308 million hours in May 2021, then settled well above its old level.</p>
    <p class="key"><span><i style="background:#6a35ff"></i>Actual</span><span><i class="dash"></i>Model</span><span><i style="background:#e9e4ff"></i>COVID-19 period in the model</span></p>
    <div id="twChart" class="chart"></div>
    <details><summary>Show the numbers</summary><div class="scroll tall"><table><thead><tr><th>Month</th><th>Actual</th><th>Model</th></tr></thead><tbody>${D.map(d => `<tr><td>${mon(d[0])}</td><td>${num(d[1])}</td><td>${d[2] == null ? 'None' : num(d[2])}</td></tr>`).join('')}</tbody></table></div></details></section>
  <section><h3>Three things that move viewership</h3><ul class="path">
    <li><b>More streams: +35 million hours</b>For every extra million streams broadcast in a month.</li>
    <li><b>The pandemic: +178 million hours</b>A month, from March 2020 to December 2021.</li>
    <li><b>Habit: 58% carries over</b>Each month keeps about 58% of the previous month’s hours.</li></ul>
    <p class="note">Each effect assumes the other two stay the same.</p></section>
  <section><h3>Predicting a month it had not seen</h3>
    <p>September 2024 was held back while the model was built, then forecast in one step.</p>
    <div class="bars wide"><div><b>Forecast</b><span><i style="width:60.8%;background:#000"></i>1,666 million</span></div><div><b>Actual</b><span><i style="width:62%;background:#6a35ff"></i>1,699 million</span></div></div>
    <p class="note">The forecast used the real number of streams for that month. Looking further ahead would mean forecasting streams first.</p></section>
  <section><h3>Seven models to get there</h3><p>The method starts with everything and removes one input at a time. A Durbin-Watson value near 2 means the errors no longer follow a pattern.</p>
    <div class="scroll"><table class="stack"><thead><tr><th>Model</th><th>Inputs</th><th>Adjusted R²</th><th>Durbin-Watson</th><th>Decision</th></tr></thead><tbody>${MODELS.map((r, i) => `<tr${i === 6 ? ' class="win"' : ''}>${r.map((c, j) => `<td data-l="${['Model', 'Inputs', 'Adjusted R²', 'Durbin-Watson', 'Decision'][j]}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
  <section><h3>My part</h3><p>This was a team project of four. My part of the study was the model building: Models 1 to 7, the tests on each one, and the decision about what to remove next.</p></section>
  <section><h3>What to be careful about</h3><ul class="plain">
    <li>The size of the errors is not constant over time (Breusch-Pagan p = 0.0096), so the significance tests are less certain than they look.</li>
    <li>Viewing trends upward, which can inflate how well a regression seems to fit.</li>
    <li>Major esports events, game releases and rival platforms are not in the data.</li></ul></section>
  <section><h3>Tools</h3><ul class="tools">${['R', 'RStudio', 'ggplot2', 'lmtest', 'car', 'Time series regression', 'Hypothesis testing', 'Model diagnostics'].map(t => `<li>${t}</li>`).join('')}</ul></section>
  <p class="note">Data: “Top games on Twitch 2016 - 2023” by Ran Kirsh, Kaggle.</p>`,
  ready(root) {
    return line(root.querySelector('#twChart'), { n: D.length, max: 2500, ticks: [0, 500, 1000, 1500, 2000, 2500], label: 'Actual and modelled monthly Twitch hours watched, in millions',
      series: [{ v: D.map(d => d[1]), c: '#6a35ff' }, { v: D.map(d => d[2]), c: '#000', dash: '5 4' }], shade: [50, 71, '#e9e4ff'], dot: [104, 1],
      x: D.map((d, i) => d[0].endsWith('-01') ? [i, d[0].slice(0, 4)] : 0).filter(Boolean), fmt: num, tip: i => `<b>${mon(D[i][0])}</b><br>Actual ${num(D[i][1])} million<br>${i === 104 ? 'Forecast' : 'Model'} ${D[i][2] == null ? 'none' : num(D[i][2]) + ' million'}` });
  }
};
