// Twechon's Forager — on-screen touch controls: a joystick to walk, a big button to mine/fight/use what's in your hand,
// a button to interact with whatever the pop-up above it shows (talk, open, craft...), and one to eat.
// Settings > Controls: Auto (on for touch screens), On or Off.

const touchOn = () => SET.touchCtl === 'on' || (SET.touchCtl !== 'off' && isTouch);
const TC = { stick: null, act: null, near: null };
(function buildTouch() {
  const el = document.createElement('div'); el.id = 'touch'; el.hidden = true;
  el.innerHTML = `<div class="tstick" id="tStick"><div class="tbase"></div><div class="tknob" id="tKnob"></div></div>
    <div class="tcbtns">
      <button class="tb tbuse" id="tUse" aria-label="Interact"><img id="tUseIc" alt=""><span id="tUseTx">Use</span></button>
      <button class="tb tbeat" id="tEat" aria-label="Eat"><img data-i="berries" alt=""><span>Eat</span></button>
      <button class="tb tbrun" id="tRun" aria-label="Sprint"><span>Run</span></button>
      <button class="tb tbact" id="tAct" aria-label="Mine, fight or use"><img id="tActIc" alt=""></button>
    </div>`;
  document.body.appendChild(el);
  // (the data-i picture is filled in by main.js once the art is ready)
  const K = () => SET.keys, dirs = ['left', 'right', 'up', 'down'];
  const setDir = (vx, vy) => {
    const want = { left: vx < -.38, right: vx > .38, up: vy < -.38, down: vy > .38 };
    for (const d of dirs) { const k = K()[d]; if (want[d]) keys.add(k); else keys.delete(k); }
  };
  // the joystick: put your thumb anywhere on it and drag
  const st = $('tStick'), knob = $('tKnob');
  st.addEventListener('pointerdown', e => { e.preventDefault(); st.setPointerCapture(e.pointerId); TC.stick = e.pointerId; moveStick(e); Snd.init(); });
  st.addEventListener('pointermove', e => { if (TC.stick === e.pointerId) moveStick(e); });
  const endStick = e => { if (TC.stick !== e.pointerId) return; TC.stick = null; knob.style.transform = ''; setDir(0, 0); };
  st.addEventListener('pointerup', endStick); st.addEventListener('pointercancel', endStick);
  function moveStick(e) {
    const r = st.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R), d = Math.hypot(dx, dy), m = Math.min(d, R * .6);
    const nx = d ? dx / d : 0, ny = d ? dy / d : 0;
    const kz = parseFloat(getComputedStyle($('touch')).zoom) || 1; // the controls are drawn at the UI scale
    knob.style.transform = `translate(${Math.round(nx * m / kz)}px,${Math.round(ny * m / kz)}px)`;
    if (d < R * .18) setDir(0, 0); else setDir(nx, ny);
  }
  // the big button: same as holding Space
  const act = $('tAct');
  act.addEventListener('pointerdown', e => { e.preventDefault(); act.setPointerCapture(e.pointerId); TC.act = e.pointerId; keys.add(K().action); act.classList.add('down'); Snd.init(); });
  const endAct = e => { if (TC.act !== e.pointerId) return; TC.act = null; keys.delete(K().action); act.classList.remove('down'); };
  act.addEventListener('pointerup', endAct); act.addEventListener('pointercancel', endAct);
  // interact with what's next to you (the thing showing a pop-up)
  $('tUse').addEventListener('click', e => {
    e.preventDefault(); if (ROOM) { roomUse(); return; } const n = TC.near; if (!n || !running || ui.mode) return; Snd.init();
    if (n.npc) pending = { kind: 'npc', id: n.npc };
    else if (n.s) pending = n.s.k === 'plot' && n.s.crop && n.s.crop.g >= 1 ? { kind: 'harvest', s: n.s } : { kind: 'struct', s: n.s };
  });
  $('tEat').addEventListener('click', e => { e.preventDefault(); if (running && !ui.mode) eatBest(); });
  $('tRun').addEventListener('click', e => { e.preventDefault(); sprintTap = !sprintTap; $('tRun').classList.toggle('down', sprintTap); });
  // touches on the controls never reach the game world underneath
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) el.addEventListener(ev, e => e.stopPropagation());
})();
// once per frame: show or hide, and keep the labels in step with what's in your hand and what's nearby
let touchLast = '';
function touchTick() {
  const on = touchOn() && running && G && !G.dead && !ui.mode && !buildMode && !(typeof padOn === 'function' && padOn()), el = $('touch');
  if (el.hidden === on) el.hidden = !on;
  document.body.classList.toggle('touchctl', touchOn() && running);
  if (!on) { if (TC.stick !== null || TC.act !== null) { for (const d of ['left', 'right', 'up', 'down', 'action']) keys.delete(SET.keys[d]); TC.stick = TC.act = null; } return; }
  const near = ROOM ? (ROOM.near ? { word: roomWord(ROOM.near) } : null) : pickCue(true); TC.near = near;
  const hand = G.bar[G.active], ic = hand ? toolIcon(hand) : 'pick_' + G.tool, word = near ? near.word : '';
  const sig = ic + '|' + word;
  if (sig !== touchLast) {
    touchLast = sig; $('tActIc').src = Art.urls[ic] || '';
    $('tUse').disabled = !near; $('tUseTx').textContent = word ? word.replace(/ \(.*\)$/, '') : 'Use';
    $('tUseIc').src = Art.urls[near && near.npc ? 'scroll' : 'hammer'];
  }
}
