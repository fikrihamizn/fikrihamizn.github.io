// Every project in the room, one file each. To fill an "Incoming project" spot, copy a p-*.js file,
// give it the spot's name as its slot (see place(...) in room.js) and add it here.
import { HAND } from './kit.js';
import twitch from './p-twitch.js';
import parking from './p-parking.js';
import melbourne from './p-melbourne.js';
import wellnest from './p-wellnest.js';
import heart from './p-heart.js';
export const PROJECTS = [twitch, parking, melbourne, wellnest, heart];

export function incomingCover(g, w, h) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#000'; g.lineWidth = 7; g.setLineDash([30, 20]); g.strokeRect(34, 34, w - 68, h - 68); g.setLineDash([]);
  const s = Math.min(w / 6.3, h / 3.6); g.fillStyle = '#000'; g.textAlign = 'center'; g.font = `700 ${s}px ${HAND}`;
  g.fillText('Incoming', w / 2, h / 2 - s * .12); g.fillText('project', w / 2, h / 2 + s * .95);
}
export function paint(p) {
  const c = document.createElement('canvas'), [w, h] = p.size; c.width = w; c.height = h;
  p.cover(c.getContext('2d'), w, h); return c;
}
