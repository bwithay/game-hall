/* Hall voice: plays the family's recorded voice clips from the Game Hall audio folder.
   Each game loads this before its own script and asks it to say a line. A line plays from
   recordings only when every part of it has a clip; otherwise the game uses its other voices.
   Shared clips: numbers, letter names, letter sounds and words. Each game passes its own
   table of lines and sentence pieces. Everything here is best effort and can never block a game. */
(function(){
  'use strict';
  var me = document.currentScript, BASE = (me && me.getAttribute('data-audio')) || '../../audio/', EXT = '.mp3';
  var WORDLIST = 'air am an are arm art as at bad bag bash bat bath bed beg bet bib bid big bin bit box bud bug bun bus but cab came can cap cash cat chap chat chin chip chop chug chum cob cod come cop cot cub cup cut dad dash den dig dip dish do does dog dogs done dose dot drab dug ear fan farm fat fax fed fig fin fish fit fix fog for form fox from fun gap get goes gosh gum gun gut had ham has hat hem hen her here hid hip hit hog hop hot hub hug hum hush hut if in inch it jam jet job jog jug keg kid kit lab lap led leg let lid lip lit log lot lug mad man map mash mass mat mate math men met mid mop moss moth much mud mug mush nap net nip nod nose not nut of on or our out ox pad pan pane pat path peg pen pet pig pin pit pod pop pot pug pun pup rag ram ran rash rat red rib rich rid rip ripe rob robe rod rode rub rug run rush sad said sail sat saw set shed shin ship shop shut sip sit site six skim slid slop sob some step stop sub such suck sum sun swam swum tab tag tan tap ten than that the them then there they thin this thud tin tip to too top tub tug up us van vet wag wait want was wash way web wed were wet wham what when where whip whiz wig win wish with yam yes yet you your yum zap zip';
  var SOUNDLIST = 'a a_ b ch d e e_ f g h i i_ j k l m n o o_ p r s sh t th th2 u u_ v w x y z';
  var SAME = { c:'k', ck:'k', q:'k', wh:'w', ll:'l', ss:'s', ff:'f', zz:'z' };      /* spellings that share one recorded sound */
  /* after one of these, the next word is a reading word, even if it is also a sentence piece (hop, yes) */
  var CARRIER = { 'find':1, 'catch':1, 'now catch':1, 'yes':1, 'nice catch':1, 'you got it':1, 'turbo shark':1, 'that one says':1, 'we want':1,
                  'this word is':1, 'build it':1, 'you built it':1, 'try saying the word again':1 };
  var W = {}, S = {}, ok = false, bad = {}, cache = {}, cur = null, chain = 0, i, a;
  a = WORDLIST.split(' '); for (i = 0; i < a.length; i++) W[a[i]] = 1;
  a = SOUNDLIST.split(' '); for (i = 0; i < a.length; i++) S[a[i]] = 1;

  function word(w){ w = String(w).toLowerCase(); return W[w] === 1 ? 'shared/w/' + w : null; }
  function sound(g){ var k = SAME[g] || g; return S[k] === 1 ? 'shared/c/' + k : null; }
  function letter(ch){ ch = String(ch).toLowerCase(); return /^[a-z]$/.test(ch) ? 'shared/b/' + ch : null; }
  function num(n){
    if (!(n >= 0 && n <= 120) || n !== Math.floor(n)) return null;
    if (n <= 20 || n % 10 === 0) return ['shared/n/' + n];
    if (n < 100) return ['shared/n/t' + (n - n % 10), 'shared/n/' + (n % 10)];      /* forty- then seven */
    return null;
  }
  function audio(f){
    var el = cache[f]; if (el) return el;
    el = new window.Audio(); el.preload = 'auto'; el.addEventListener('error', function(){ bad[f] = 1; }); el.src = BASE + f + EXT; cache[f] = el; return el;
  }
  function compile(phrases){
    if (phrases.__list) return phrases.__list;
    var list = [], k; for (k in phrases) if (k.charAt(0) !== '^' && k.charAt(0) !== '_') list.push({ k:k, t:k.split(' '), f:phrases[k] });
    list.sort(function(x, y){ return y.t.length - x.t.length; });
    try { Object.defineProperty(phrases, '__list', { value:list, enumerable:false }); } catch (e) {}
    return list;
  }
  /* the clip files that say this line, in order, or null when any part has no clip */
  function plan(text, phrases){
    if (!ok) return null;
    phrases = phrases || {};
    var list = compile(phrases), raw = String(text).replace(/['\u2019]/g, '').match(/[A-Za-z]+|\d+|[.!?]/g) || [], toks = [], start = true, j, k, out = [], f;
    for (i = 0; i < raw.length; i++) { if (/[.!?]/.test(raw[i])) { start = true; continue; }
      toks.push({ t:raw[i].toLowerCase(), s:start, cap:raw[i].length === 1 && raw[i] !== raw[i].toLowerCase() }); start = false; }
    var wordNext = toks.length === 1, x = 0;
    while (x < toks.length) {
      var tk = toks[x], hit = null;
      if (wordNext && word(tk.t)) { out.push(word(tk.t)); wordNext = false; x++; continue; }
      for (j = 0; j < list.length && !hit; j++) { var ph = list[j].t; if (x + ph.length > toks.length) continue;
        for (k = 0; k < ph.length; k++) if (toks[x + k].t !== ph[k]) break;
        if (k === ph.length) hit = list[j]; }
      if (hit) { f = hit.f; if (tk.s && phrases['^' + hit.k]) f = phrases['^' + hit.k]; out.push(f); wordNext = CARRIER[hit.k] === 1; x += hit.t.length; continue; }
      wordNext = false;
      if (/^\d+$/.test(tk.t)) { var ns = num(+tk.t); if (!ns) return null; out = out.concat(ns); x++; continue; }
      if (tk.cap) { out.push(letter(tk.t)); x++; continue; }                        /* a capital alone is a letter name: S. A. I. D. */
      if (word(tk.t)) { out.push(word(tk.t)); x++; continue; }
      return null;
    }
    for (i = 0; i < out.length; i++) if (!out[i] || bad[out[i]]) return null;
    return out.length ? out : null;
  }
  function stop(){ chain++; try { if (cur) { cur.onended = null; cur.onerror = null; cur.pause(); } } catch (e) {} cur = null; }
  /* play clips back to back, then call done once. A newer play or a stop cancels this one without calling done. */
  function play(files, done, gapMs){
    stop(); var my = chain, n = 0, gap = gapMs === undefined ? 70 : gapMs;
    (function next(){
      if (my !== chain) return;
      if (n >= files.length) { cur = null; if (done) { try { done(); } catch (e) {} } return; }
      var f = files[n++], el;
      try { el = audio(f); cur = el; try { el.currentTime = 0; } catch (e1) {}
        el.onended = function(){ setTimeout(next, f.indexOf('shared/n/t') === 0 ? 0 : gap); };
        el.onerror = function(){ bad[f] = 1; setTimeout(next, 0); };
        var p = el.play(); if (p && p.catch) p.catch(function(){ setTimeout(next, 0); });
      } catch (e2) { setTimeout(next, 0); }
    })();
  }
  /* recordings switch on only after one clip has really loaded, so a copy of a game with no audio folder is unaffected */
  function boot(){
    try { if (!window.Audio) return; var probe = audio('shared/n/1'), went = false;
      var on = function(){ if (went) return; went = true; ok = true; };
      probe.addEventListener('canplaythrough', on); probe.addEventListener('loadeddata', on); probe.load();
    } catch (e) {}
  }
  /* fetch a game's own clips ahead of time so the first line has no delay */
  function warm(files){ var n = 0; (function go(){ if (!ok) { setTimeout(go, 500); return; } for (var j = 0; j < 6 && n < files.length; j++, n++) { try { audio(files[n]).load(); } catch (e) {} } if (n < files.length) setTimeout(go, 250); })(); }
  window.HallVoice = { ready:function(){ return ok; }, plan:plan, play:play, stop:stop, audio:audio, warm:warm, word:word, sound:sound, letter:letter, num:num,
    _test:function(v){ ok = v; } };
  boot();
})();
