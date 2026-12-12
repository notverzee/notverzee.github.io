// Hooks for the Android app (it wraps this page in a WebView). On the web these do nothing unless called.
// The app calls androidBack() for the phone's Back button, and androidPause()/androidResume() when it goes to the background.
const inApp = () => !!window.AndroidApp;
window.androidBack = function () {
  try {
    if (typeof REVEAL !== 'undefined' && REVEAL.on) { revealSkip(); return 'ok'; }
    if (pop.open) { closePop(); return 'ok'; }
    if (!running) {
      if (ui.mode) { closeUI(); return 'ok'; }
      if (!$('slots').hidden) { $('slots').hidden = true; Snd.click(); return 'ok'; }
      return 'exit'; // nothing left to close on the title screen: the app goes to the background
    }
    if (ROOM) { leaveRoom(); return 'ok'; }
    if (buildMode) { buildMode = null; updateBuildBar(); return 'ok'; }
    if (!$('drop').hidden) { closeDrop(); return 'ok'; }
    if (ui.mode) { closeUI(); return 'ok'; }
    toggleDrop(); return 'ok'; // in the world, Back opens the menu like Esc does
  } catch (e) { return 'ok'; }
};
window.androidPause = function () {
  try { if (running && G) save(); } catch (e) { }
  try { if (Music.el && !Music.el.paused) { Music.el.pause(); Music.appPaused = true; } } catch (e) { }
  try { if (Snd.ac && Snd.ac.state === 'running') Snd.ac.suspend(); } catch (e) { }
};
window.androidResume = function () {
  try { if (Snd.ac) Snd.ac.resume(); } catch (e) { }
  try { if (Music.appPaused && Music.el) { Music.el.play().catch(() => { }); Music.appPaused = false; } } catch (e) { }
};
if (inApp()) document.documentElement.classList.add('inapp');
