// Twechon's Forager — more to say: travellers greet you as you pass, thank you when you help them,
// and have a Chat button with lines about the weather, the time, your islands and their homes.
// All of these lines are placeholders for Liam to rewrite.

const youName = () => (Chars.SKINS[G.ward.skin] || { name: 'friend' }).name;
// short greetings they call out when you walk past
function barkLine(id) {
  const q = npcQuest(id), pool = [`Hey, ${youName()}!`, 'Oh, hello there!', 'Nice day for it.', 'Need anything?'];
  if (q && hasAll(q.need)) return "You've got what I need!";
  if (q) pool.push('Got a minute?', 'Come and talk to me!');
  if (isNight()) pool.push('Bit dark out, isn\'t it?', 'Watch out for shadows.');
  if (raining()) pool.push('Ugh, I\'m soaked.', 'Lovely weather for goos.');
  if (SPEC[id] && homeOf(id)) pool.push('Back to work!', 'Home sweet home.');
  return pool[Math.random() * pool.length | 0];
}
// lines for the Chat button: their own lines first, then things about right now
function talkLines(id) {
  const N = NPCS[id], out = [...(N.chat || [])], home = SPEC[id] && homeOf(id);
  if (isNight()) out.push("Can't sleep. The stars out here are something else.");
  else out.push(G.clock < .4 ? 'Morning! Early start for you too, huh?' : 'Afternoons here are the best.');
  if (raining()) out.push('This rain is good for the crops, at least.');
  if (landsOwned() > 10) out.push(`You've got ${landsOwned()} lands now? That's a whole country.`);
  else out.push('Your islands are coming along nicely.');
  if (G.lvl >= 10) out.push(`Level ${G.lvl}! You've been busy.`);
  if (home) out.push(`I love my ${STRUCTS[home.k].name.toLowerCase()}. ${home.k === 'tent' ? 'A house would be nice one day, though.' : 'Best house I\'ve ever had.'}`, `${SPEC[id].name} keeps me busy. I'll leave what I find in my ${STRUCTS[home.k].name.toLowerCase()}.`);
  else if (SPEC[id] && G.npcs[id].stage >= N.quests.length) out.push(`If you ever build me a tent, I'd be glad to help out. I'm good at ${SPEC[id].name.toLowerCase()}.`);
  const others = Object.keys(G.npcs).filter(o => o !== id && G.npcs[o].here);
  if (others.length) { const o = others[Math.random() * others.length | 0]; out.push(`Have you met ${NPCS[o].name}? Nice to have company out here.`); }
  return out;
}
const THANKS = ['Thank you! This is exactly what I needed.', 'You came through. I owe you one!', 'Perfect! Here, this is for you.', 'Wow, thank you so much!'];
const thanksLine = id => NPCS[id].thanks ? NPCS[id].thanks[Math.random() * NPCS[id].thanks.length | 0] : THANKS[Math.random() * THANKS.length | 0];

// ---------------- greetings as you walk past ----------------
const barks = {}; // id -> { text, t }
function barkTick(dt) {
  if (!G || G.dg) return;
  for (const id in G.npcs) {
    const n = G.npcs[id], b = barks[id];
    if (b) { b.t -= dt; if (b.t <= 0) delete barks[id]; }
    if (!n.here || barks[id] || ui.mode) continue;
    n.barkCd = (n.barkCd || 0) - dt;
    if (n.barkCd <= 0 && Math.hypot(n.x - G.p.x, n.y - G.p.y) < 52) { barks[id] = { text: barkLine(id), t: 3.2 }; n.barkCd = rand(40, 70); Snd.talk(); }
  }
}
function drawBarks() {
  if (!G || G.dg) return;
  for (const id in barks) {
    const n = G.npcs[id], b = barks[id]; if (!n || !n.here) continue;
    const a = Math.min(1, b.t * 3, (3.2 - b.t) * 6), sx = Math.round((n.x - rcam.x) * SC), sy = Math.round((n.y - 58 - rcam.y) * SC);
    const fs = Math.round(Math.max(15, SC * 6)), px = Math.max(2, Math.round(SC * .8));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.font = `${fs}px "Game", monospace`;
    const w = Math.ceil(ctx.measureText(b.text).width) + px * 8, h = fs + px * 4, x0 = sx - (w >> 1), y0 = sy - h;
    ctx.fillStyle = '#120b18'; ctx.fillRect(x0 - px, y0 - px, w + px * 2, h + px * 2); ctx.fillStyle = '#f4eefc'; ctx.fillRect(x0, y0, w, h);
    ctx.fillStyle = '#120b18'; ctx.fillRect(sx - px * 2, y0 + h + px, px * 3, px); ctx.fillRect(sx - px * 2, y0 + h + px * 2, px * 2, px);
    ctx.fillStyle = '#f4eefc'; ctx.fillRect(sx - px * 2, y0 + h, px * 3, px);
    ctx.fillStyle = '#2a1a3e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.text, sx, y0 + h / 2 + 1);
    ctx.restore();
  }
}
