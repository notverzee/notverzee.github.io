// Twechon's Forager — export a save to move it to another device, and import it there.
// A save travels as a .json file, or as a save code you copy and paste (shorter, packed with gzip when the browser can).

const SAVE_APP = 'twechons-forager';
let saveDL = null; // the artifact's downloads helper, when the game runs on claude.ai
try { if (window.claude && typeof claude.use === 'function') claude.use('downloads').then(d => { saveDL = d; if (pop.kind === 'export') refreshExport(); }).catch(() => { }); } catch (e) { }
const inArtifact = () => !!(window.claude && typeof claude.use === 'function');
const canDownload = () => inArtifact() ? !!saveDL : true;

const b64enc = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const b64dec = s => { const bin = atob(s.replace(/\s+/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
async function pipeBytes(bytes, stream) { const out = new Response(new Blob([bytes]).stream().pipeThrough(stream)); return new Uint8Array(await out.arrayBuffer()); }
async function packCode(text) {
  const raw = new TextEncoder().encode(text);
  if (typeof CompressionStream === 'function') { try { return 'TWF1:' + b64enc(await pipeBytes(raw, new CompressionStream('gzip'))); } catch (e) { } }
  return 'TWF0:' + b64enc(raw);
}
async function unpackCode(code) {
  code = code.trim();
  if (code.startsWith('{')) return code;
  if (code.startsWith('TWF0:')) return new TextDecoder().decode(b64dec(code.slice(5)));
  if (code.startsWith('TWF1:')) {
    if (typeof DecompressionStream !== 'function') throw new Error('This browser can’t unpack save codes. Use the save file instead.');
    return new TextDecoder().decode(await pipeBytes(b64dec(code.slice(5)), new DecompressionStream('gzip')));
  }
  throw new Error('That doesn’t look like a save code or save file.');
}
const modeOfSave = d => d && d.mode === 'sandbox' ? 'sandbox' : 'survival';
const modeName = m => m === 'sandbox' ? 'Sandbox' : 'Survival';

// what goes into the file: the save exactly as this browser stores it, with a small label around it
function exportText(i) {
  let raw = null; try { raw = localStorage.getItem(keyOf(i)); } catch (e) { }
  if (!raw) return null;
  const save = JSON.parse(raw);
  return JSON.stringify({ app: SAVE_APP, v: 1, mode: modeOfSave(save), slot: i + 1, exported: Date.now(), save });
}
const ex = { i: 0, text: '', code: '' };
function exportName() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `twechons-forager-${slotMode}-slot${ex.i + 1}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}
function refreshExport(msg = '', bad = false) {
  if (pop.kind !== 'export') return;
  const kb = Math.max(1, Math.round(ex.text.length / 1024));
  $('popB').innerHTML = `<p class="sub">Move this save to another device: download the save file and open it there, or copy the save code and paste it in. On the other device, pick an empty ${modeName(slotMode)} slot and press <b>Import</b>.</p>
    <div class="svrow">${canDownload() ? `<button class="pbtn y" data-svdl="1">Download save file</button>` : ''}<button class="pbtn${canDownload() ? '' : ' y'}" data-svcopy="1">Copy save code</button></div>
    <textarea id="svCode" class="svcode" readonly spellcheck="false" aria-label="Save code">${esc(ex.code || 'Packing...')}</textarea>
    <p class="sub">Save file ${kb} KB &middot; code ${ex.code.length.toLocaleString()} letters${inArtifact() && !saveDL ? ' &middot; downloads aren’t available here, so copy the code instead' : ''}</p>
    <p id="svMsg" class="svmsg${bad ? ' bad' : ''}">${esc(msg)}</p>`;
}
async function openExport(i) {
  if (running && i === slot) save();
  const text = exportText(i); if (!text) return;
  ex.i = i; ex.text = text; ex.code = '';
  openPop(`Export ${modeName(slotMode)} slot ${i + 1}`, '', 'export'); refreshExport();
  ex.code = await packCode(text); refreshExport();
}
async function exportDownload() {
  const name = exportName();
  try {
    if (window.AndroidApp) { AndroidApp.shareFile(name, ex.text); refreshExport('Choose where to save or send ' + name + '.'); return; } // in the Android app: the phone's share sheet
    if (inArtifact()) { if (!saveDL) return; await saveDL.save({ filename: name, data: ex.text }); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ex.text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
    refreshExport('Save file downloaded: ' + name);
  } catch (e) {
    const c = e && e.code;
    refreshExport(c === 'declined' ? 'Download cancelled.' : c === 'rate_limited' ? 'One moment, then try again.' : 'Couldn’t download here. Copy the save code instead.', c !== 'declined');
  }
}
async function exportCopy() {
  if (!ex.code) return;
  if (window.AndroidApp) { AndroidApp.copy(ex.code); refreshExport('Save code copied. Paste it into Import on your other device.'); return; }
  try { await navigator.clipboard.writeText(ex.code); refreshExport('Save code copied. Paste it into Import on your other device.'); }
  catch (e) { refreshExport('Couldn’t copy automatically. The code is selected below: copy it by hand.', true); const t = $('svCode'); if (t) { t.focus(); t.select(); } }
}

// ---------------- import ----------------
let imSlot = 0;
function openImport(i) {
  imSlot = i;
  openPop(`Import into ${modeName(slotMode)} slot ${i + 1}`, `<p class="sub">Choose a save file you exported, or paste a save code.</p>
    <div class="svrow"><button class="pbtn y" data-svpick="1">Choose save file</button><input id="svFile" type="file" accept=".json,.txt,application/json,text/plain" hidden></div>
    <textarea id="svPaste" class="svcode" spellcheck="false" placeholder="Or paste a save code here" aria-label="Paste a save code"></textarea>
    <div class="svrow"><button class="pbtn" data-svpaste="1">Import pasted code</button></div>
    <p id="svMsg" class="svmsg"></p>`, 'import');
  const f = $('svFile'); f.addEventListener('change', async () => { const file = f.files && f.files[0]; if (file) importText(await file.text()); });
  const t = $('svPaste'); for (const ev of ['keydown', 'keyup']) t.addEventListener(ev, e => e.stopPropagation());
}
const imMsg = (m, bad = true) => { const el = $('svMsg'); if (el) { el.textContent = m; el.classList.toggle('bad', bad); } };
async function importText(text) {
  let d;
  try { d = JSON.parse(await unpackCode(text || '')); }
  catch (e) { imMsg(e && e.message && !/JSON|token|Unexpected/i.test(e.message) ? e.message : 'That save is damaged or incomplete. Copy the whole code and try again.'); return; }
  const save = d && d.app === SAVE_APP ? d.save : d; // a bare save works too
  if (!save || !(save.v >= 1 && save.v <= 3) || !Array.isArray(save.lands)) { imMsg('That isn’t a Twechon’s Forager save.'); return; }
  const m = modeOfSave(save);
  if (m !== slotMode) { imMsg(`That’s a ${modeName(m)} save. Open ${modeName(m)} on the title screen and import it into one of those slots.`); return; }
  if (readSlot(imSlot)) { imMsg('This slot already has a save. Delete it first, or pick an empty slot.'); return; }
  try { localStorage.setItem(keyOf(imSlot), JSON.stringify(save)); }
  catch (e) { imMsg('This browser has no room to store the save.'); return; }
  if (!readSlot(imSlot) || !load(imSlot)) { deleteSlot(imSlot); imMsg('That save couldn’t be opened.'); return; }
  closePop(); Snd.click(); showSlots();
  toast(`Save imported into slot ${imSlot + 1}`);
}

$('pop').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.svdl) exportDownload();
  else if (d.svcopy) exportCopy();
  else if (d.svpick) $('svFile').click();
  else if (d.svpaste) importText($('svPaste').value);
});
