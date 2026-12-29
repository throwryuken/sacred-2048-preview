/* Android-only integration. SACRED 2048 v55 host bridge; storage keys use the sacred2048 prefix. */
(() => {
  'use strict';
  const native = window.SacredNative;
  if (!native) return;
  const prefix = 'sacred2048';
  const store = window.localStorage;
  const proto = Storage.prototype;
  const get = proto.getItem, set = proto.setItem, remove = proto.removeItem, clear = proto.clear;
  const valid = key => typeof key === 'string' && key.startsWith(prefix);
  let snapshot = {};
  try {
    snapshot = JSON.parse(native.snapshot() || '{}');
    if (snapshot.ready && snapshot.values && typeof snapshot.values === 'object') {
      Object.keys(store).filter(valid).forEach(key => remove.call(store, key));
      Object.entries(snapshot.values).forEach(([key, value]) => { if (valid(key) && typeof value === 'string') set.call(store, key, value); });
    } else {
      Object.keys(store).filter(valid).forEach(key => native.put(key, get.call(store, key)));
    }
  } catch (error) { native.storageWarning(); }
  proto.setItem = function(key, value) {
    key = String(key); value = String(value);
    if (this !== store || !valid(key)) return set.call(this, key, value);
    let saved = false;
    try { saved = native.put(key, value); } catch (_) { native.storageWarning(); }
    try { set.call(this, key, value); } catch (error) { if (!saved) { native.storageWarning(); throw error; } }
  };
  proto.removeItem = function(key) {
    key = String(key);
    if (this === store && valid(key)) { try { native.remove(key); } catch (_) { native.storageWarning(); } }
    return remove.call(this, key);
  };
  proto.clear = function() {
    if (this === store) Object.keys(store).filter(valid).forEach(key => native.remove(key));
    return clear.call(this);
  };
  const contexts = new Set();
  const OriginalAudioContext = window.AudioContext || window.webkitAudioContext;
  if (OriginalAudioContext) {
    const Wrapped = new Proxy(OriginalAudioContext, { construct(target, args) {
      const context = Reflect.construct(target, args); contexts.add(context); return context;
    }});
    if (window.AudioContext) window.AudioContext = Wrapped;
    if (window.webkitAudioContext) window.webkitAudioContext = Wrapped;
  }
  window.__sacredPause = () => {
    window.__sacredBackgrounded = true;
    window.MusicDirector?.background(true);
    window.dispatchEvent(new Event('pagehide'));
    contexts.forEach(c => { if (c.state === 'running') c.suspend().catch(() => {}); });
  };
  window.__sacredResume = () => {
    window.__sacredBackgrounded = false;
    contexts.forEach(c => { if (c.state === 'suspended') c.resume().catch(() => {}); });
    window.MusicDirector?.foreground(true);
    window.dispatchEvent(new Event('pageshow'));
  };
  window.__sacredBack = () => {
    const modal = document.querySelector('.victory-splash.show,.premium-modal.show');
    if (modal) { document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); return true; }
    if (document.getElementById('gameScreen')?.classList.contains('active')) { document.getElementById('mainMenuButton')?.click(); return true; }
    window.dispatchEvent(new Event('pagehide'));
    return false;
  };
})();
