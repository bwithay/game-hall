/* Portal helper, loaded by every game before its own script.
   1. Gives the game a window.storage that saves on this device, so progress
      survives closing the browser. Games already know how to use it.
   2. Adds an "all games" button that shows only on the game's start screen.
   Everything here is best effort: a failure can never block the game. */
(function(){
  'use strict';
  var me = document.currentScript;
  var homeUrl = (me && me.getAttribute('data-home')) || '../../';
  var showWhen = (me && me.getAttribute('data-show-when')) || '';

  /* ---------- saving ---------- */
  var mem = {};
  function lsGet(k){ try { return window.localStorage.getItem('hg:' + k); } catch (e) { return null; } }
  function lsSet(k, v){ try { window.localStorage.setItem('hg:' + k, v); return true; } catch (e) { return false; } }
  function lsDel(k){ try { window.localStorage.removeItem('hg:' + k); } catch (e) {} }
  if (!window.storage) {
    window.storage = {
      get: function(k){
        var v = lsGet(k); if (v === null && Object.prototype.hasOwnProperty.call(mem, k)) v = mem[k];
        return Promise.resolve(v === null || v === undefined ? null : { key:k, value:v });
      },
      set: function(k, v){ v = String(v); mem[k] = v; lsSet(k, v); return Promise.resolve({ key:k, value:v }); },
      delete: function(k){ delete mem[k]; lsDel(k); return Promise.resolve({ key:k, deleted:true }); }
    };
  }

  /* ---------- all-games button ---------- */
  function addButton(){
    try {
      var b = document.createElement('a');
      b.href = homeUrl; b.setAttribute('aria-label', 'All games');
      b.style.cssText = 'position:fixed;top:10px;left:12px;z-index:9999;width:52px;height:52px;border-radius:50%;' +
        'background:#f6e7c8;display:grid;place-items:center;box-shadow:0 4px 0 rgba(0,0,0,.35),0 8px 18px rgba(0,0,0,.3);' +
        'text-decoration:none;-webkit-tap-highlight-color:transparent';
      b.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="#2a1d12">' +
        '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/>' +
        '<rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>';
      document.body.appendChild(b);
      if (!showWhen) return;
      var sync = function(){
        try { var el = document.querySelector(showWhen); b.style.display = (el && !el.hidden && el.offsetParent !== null) ? 'grid' : 'none'; } catch (e) {}
      };
      sync(); setInterval(sync, 300);
    } catch (e) {}
  }
  if (document.body) addButton(); else document.addEventListener('DOMContentLoaded', addButton);
})();
