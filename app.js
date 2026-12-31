/*
 * Přehraj.to TV - neoficiální ovládání webu Přehraj.to dálkovým ovladačem.
 * Do stránek webu ho vkládá zavaděč main.js. Televize z roku 2019 má starý
 * prohlížeč, proto je kód záměrně psaný v ES5 a CSS bez novějších vlastností.
 */
(function () {
  'use strict';

  if (window.top !== window) return;
  if (!/(^|\.)(prehrajto\.cz|prehraj\.to)$/.test(location.hostname)) return;
  if (window.__ptv) return;
  window.__ptv = true;

  /* ---------- zakrytí webu při načítání ---------- */

  // Než se aplikace postaví, je místo stránky webu vidět jen logo.
  var LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M30 8L50 27L70 8" fill="none" stroke="#ffb52e" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="9.5" y="33.5" width="81" height="57" rx="15" fill="none" stroke="#fff" stroke-width="9"/><path d="M43 51.5V72.5L61 62Z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>';
  var cover = document.createElement('style'), coverTimer = 0;
  cover.textContent = 'html{background:#0b0d12 url("data:image/svg+xml,' + encodeURIComponent(LOGO) + '") center/9vw no-repeat fixed!important}body{opacity:0!important}';

  function showCover() {
    clearTimeout(coverTimer);
    // Pojistka, kdyby se stránka nenačetla celá.
    coverTimer = setTimeout(hideCover, 12000);
    if (document.documentElement) { document.documentElement.appendChild(cover); return; }
    new MutationObserver(function (changes, observer) {
      if (!document.documentElement) return;
      observer.disconnect();
      if (coverTimer) document.documentElement.appendChild(cover);
    }).observe(document, { childList: true });
  }
  function hideCover() {
    clearTimeout(coverTimer);
    coverTimer = 0;
    if (cover.parentNode) cover.parentNode.removeChild(cover);
  }
  // Přechod na jinou stránku webu, která se musí načíst celá.
  function go(url) {
    showCover();
    location.href = url;
  }
  if (document.readyState === 'loading') showCover();

  var KEY = {
    LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, ESC: 27, BACK: 10009,
    PLAY: 415, PAUSE: 19, PLAYPAUSE: 10252, STOP: 413, REW: 412, FF: 417,
    IME_DONE: 65376, IME_CANCEL: 65385
  };
  var HISTORY_KEY = 'ptv-history';
  var SEARCH_KEY = 'ptv-searches';
  var WEB_KEY = 'ptv-web';
  var WANT_KEY = 'ptv-want';   // film, na který se kliklo na úvodní stránce
  var SERIES_KEY = 'ptv-series'; // dohledané díly otevřeného seriálu
  var GROUP_KEY = 'ptv-group'; // naposledy zobrazený film ve výsledcích
  var INFO_KEY = 'ptv-info3';
  var FIT_KEY = 'ptv-fit';
  var TMDB_KEY = 'ptv-tmdb';
  var POSTERS = 'https://prehrajto-plakaty.martin-biolek-cz.workers.dev'; // adresa prostředníka, který má klíč k databázi TMDB (složka prehrajto-plakaty)
  var LOG_KEY = 'ptv-log';
  var VERSION = '0.7.0'; // stejná jako v package.json
  var VOICE_URL = 'http://127.0.0.1:8199/tv';
  var LOG_URL = 'http://127.0.0.1:8199/log';
  // Stránky webu, které umíme ukázat jako TV mřížku.
  var LISTS = {
    '/nejsledovanejsi-online-videa': 'Právě sledované uživateli',
    '/profil/prehrana-videa': 'Historie přehrávání',
    '/oblibena-videa': 'Oblíbená videa'
  };

  var CSS = [
    '.ptv-focus{outline:.3vw solid #ffb52e!important;outline-offset:.15vw!important}',
    'html.ptv-lock,html.ptv-lock body{overflow:hidden!important}',
    '#ptv-app{position:fixed;top:0;left:0;right:0;bottom:0;z-index:100000;background:#0b0d12;color:#fff;overflow:hidden;font-family:"Open Sans",Arial,sans-serif;font-size:1.4vw;line-height:1.42}',
    '#ptv-app *{box-sizing:border-box}',
    '#ptv-bg{position:absolute;top:0;left:0;right:0;bottom:0;background:#0b0d12 center top/cover no-repeat}',
    '#ptv-bg:after{content:"";position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(90deg,#0b0d12 8%,rgba(11,13,18,.82) 45%,rgba(11,13,18,.25)),linear-gradient(0deg,#0b0d12 18%,rgba(11,13,18,0) 65%)}',
    '#ptv-bg.plain{background-image:radial-gradient(circle at 80% 18%,#4a3a78 0,#231d3d 30%,#0b0d12 62%)}#ptv-bg.plain:after{display:none}',
    '#ptv-head{position:relative;display:flex;align-items:center;padding:0 4.7vw;height:7vw}',
    '#ptv-logo{display:flex;align-items:center;font-size:2.1vw;font-weight:700;letter-spacing:-.02em;margin-right:2.6vw;white-space:nowrap}#ptv-logo svg{width:2.8vw;height:2.8vw;margin-right:.8vw}#ptv-logo b{color:#ffb52e}',
    '#ptv-body{position:absolute;top:7vw;left:0;right:0;bottom:0;overflow-y:auto;overflow-x:hidden;padding:.8vw 4.7vw 4vw}',
    '#ptv-body::-webkit-scrollbar,.ptv-line::-webkit-scrollbar{display:none}',
    '.ptv-btn{display:inline-block;background:rgba(255,255,255,.14);color:#fff;border:0;border-radius:.6vw;padding:.75vw 1.5vw;margin:0 1vw 0 0;font-size:1.4vw;font-weight:600;line-height:1.35;font-family:inherit;text-decoration:none;cursor:pointer;white-space:nowrap}',
    '.ptv-btn.ptv-focus{background:#fff;color:#111;outline:0!important}',
    '#ptv-q{flex:1;min-width:0;height:3.4vw;margin:0 1vw 0 0;padding:0 1.6vw;border:0;border-radius:1.7vw;background:rgba(255,255,255,.14);color:#fff;font-size:1.5vw}',
    '#ptv-q::-webkit-input-placeholder{color:#c9ced8}',
    '#ptv-q.ptv-focus,#ptv-q:focus{background:#fff;color:#111}#ptv-q.ptv-focus::-webkit-input-placeholder{color:#555}',
    '.ptv-h{font-size:1.65vw;font-weight:600;margin:1.6vw 0 .9vw;color:#fff}',
    '.ptv-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-gap:1.6vw}',
    // Řada, která se posouvá do stran. Okraje nechávají místo zvětšené kartě.
    '.ptv-line{display:flex;overflow-x:auto;margin:0 -4.7vw;padding:.9vw 4.7vw}',
    '.ptv-line .ptv-card{flex:none;width:17.5vw;margin-right:1.3vw}.ptv-line .ptv-poster{width:11.2vw}',
    '.ptv-card{display:block;color:#fff;text-decoration:none;background:#1a1e27;border:0;border-radius:.8vw;overflow:hidden;cursor:pointer;font-family:inherit;transition:transform .12s}',
    '.ptv-card.ptv-focus{outline:0!important;box-shadow:0 0 0 .3vw #fff;transform:scale(1.05)}',
    '.ptv-poster .ptv-img{padding-top:150%}',
    '.ptv-poster .ptv-t{height:auto;max-height:4.4vw}',
    '.ptv-hero{min-height:21vw;max-width:52vw;padding-top:2.2vw}',
    '.ptv-hero h1,.ptv-film h1{font-size:4.2vw;line-height:1.08;margin:0 0 .9vw;font-weight:700;color:#fff;letter-spacing:-.02em;font-family:inherit}',
    '.ptv-meta{color:#c9ced8;font-size:1.4vw;margin-bottom:.9vw}.ptv-meta b{color:#ffb52e;margin-right:1vw}',
    '.ptv-about{max-width:52vw;margin:0 0 1.5vw;font-size:1.4vw;color:#e8ebf0}',
    // Film zabere první obrazovku, zbytek se ukáže šipkou dolů.
    '.ptv-film{display:flex;align-items:flex-start;padding-top:1.6vw;min-height:calc(100vh - 11vw)}.ptv-info{flex:1;min-width:0;max-width:66vw}',
    '.ptv-film h1{font-size:4.6vw;line-height:1.2;margin:0 0 1vw}.ptv-film h1.ptv-long{font-size:3.3vw}.ptv-film .ptv-meta{font-size:1.6vw;margin-bottom:1.1vw}.ptv-film .ptv-about{max-width:none;font-size:1.6vw;line-height:1.5;margin:0 0 2.4vw}',
    '.ptv-film .ptv-opts{margin-bottom:2.6vw}.ptv-film .ptv-h{margin:0 0 1.3vw}.ptv-foot{margin-top:2.6vw}',
    '#ptv-wait{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100005;background:rgba(11,13,18,.92);color:#fff;border-radius:.9vw;padding:1.3vw 2.8vw;font:600 2vw "Open Sans",Arial,sans-serif}',
    '#ptv-family{position:absolute;top:0;left:0;right:0;bottom:0;overflow-y:auto;overflow-x:hidden;padding:3vw 4.7vw 4vw;background:#0b0d12}#ptv-family::-webkit-scrollbar{display:none}#ptv-family h1{font-size:3.4vw;line-height:1.15;margin:0;color:#fff;font-family:inherit}',
    '.ptv-cover{flex:none;width:27vw;height:40.5vw;border-radius:.9vw;margin-right:3.4vw;background:#1a1e27 center/cover no-repeat;display:flex;align-items:flex-end;padding:1.6vw;font-size:2.2vw;font-weight:700;line-height:1.15;overflow:hidden}',
    '.ptv-opts{display:flex}',
    '.ptv-opt{position:relative;flex:1;min-width:0;max-width:17vw;text-align:left;border:0;border-radius:.9vw;background:rgba(255,255,255,.12);color:#fff;padding:1vw 1.3vw;margin-right:1.1vw;font-family:inherit;cursor:pointer;line-height:1.35}',
    '.ptv-opt b{display:block;font-size:1.75vw}.ptv-opt span{display:block;font-size:1.15vw;color:#c9ced8;white-space:nowrap}',
    '.ptv-opt em{position:absolute;right:.8vw;top:-.8vw;font-style:normal;font-size:.95vw;font-weight:700;background:#ffb52e;color:#111;border-radius:.35vw;padding:.1vw .55vw}',
    '.ptv-opt.ptv-focus{outline:0!important;background:#fff;color:#111}.ptv-opt.ptv-focus span{color:#444}',
    '.ptv-credit{color:#8b93a1;font-size:1.05vw;margin-top:2.4vw}',
    '.ptv-img{position:relative;padding-top:56.25%;background:#000 center/cover no-repeat}',
    '.ptv-tag{position:absolute;bottom:.4vw;background:rgba(0,0,0,.8);border-radius:.3vw;padding:.1vw .5vw;font-size:1.15vw}',
    '.ptv-bar{position:absolute;left:0;bottom:0;height:.45vw;background:#ffb52e}',
    '.ptv-t{height:4.6vw;padding:.5vw .7vw;overflow:hidden;font-size:1.25vw;word-wrap:break-word}',
    '.ptv-more{display:flex;align-items:center;justify-content:center;min-height:10vw;font-size:1.7vw}',
    '.ptv-line .ptv-btn{flex:none}',
    '.ptv-chips .ptv-btn{margin-bottom:1vw}',
    '.ptv-hint{color:#a9afb9;font-size:1.3vw;margin:1.5vw 0}',
    '#ptv-exitweb{position:fixed;left:1vw;bottom:1vw;z-index:99990;margin:0;box-shadow:0 0 1vw rgba(0,0,0,.6)}',
    /* Dialogy webu (přihlášení, limit přehrávání...) musí být nad naší vrstvou. */
    '.reveal-overlay,.dialog-overlay{z-index:100010!important}',
    '.dialog:not(.hidden){z-index:100011!important;zoom:1.5}',
    /* Přehrávač přes celou obrazovku. */
    'html.ptv-player #video-wrap{position:fixed!important;top:0!important;left:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;margin:0!important;z-index:99999!important;background:#000!important}',
    'html.ptv-player #video-wrap .video-js,html.ptv-player #video-wrap .jwplayer{width:100%!important;height:100%!important;max-width:none!important;padding:0!important;margin:0!important}',
    'html.ptv-player #video-wrap,html.ptv-player #video-wrap .video-js{overflow:hidden!important}',
    'html.ptv-player #video-wrap .vjs-control-bar,html.ptv-player #video-wrap .vjs-big-play-button{display:none!important}',
    '#ptv-osd{position:fixed;left:0;right:0;bottom:0;z-index:100001;padding:5vw 4vw 2.2vw;color:#fff;font-family:"Open Sans",Arial,sans-serif;font-size:1.6vw;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.88));opacity:0;transition:opacity .2s}',
    '#ptv-osd.on{opacity:1}',
    '#ptv-title{font-size:2vw;margin-bottom:1vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ptv-track{position:relative;height:.8vw;background:rgba(255,255,255,.28);border-radius:.4vw}',
    '#ptv-buf,#ptv-fill{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:.4vw}',
    '#ptv-buf{background:rgba(255,255,255,.3)}#ptv-fill{background:#ffb52e}',
    '#ptv-times{display:flex;justify-content:space-between;margin-top:.7vw}',
    '#ptv-help{color:#c4c8cf;font-size:1.2vw;margin-top:.5vw}',
    '#ptv-center{position:fixed;top:42%;left:50%;transform:translate(-50%,-50%);z-index:100001;background:rgba(0,0,0,.78);color:#fff;border-radius:.8vw;padding:1.2vw 2.4vw;font:600 2.8vw "Open Sans",Arial,sans-serif;text-align:center;display:none}',
    '#ptv-center.on{display:block}',
    '#ptv-menu{position:fixed;left:0;right:0;bottom:0;z-index:100003;background:rgba(18,20,24,.96);color:#fff;padding:1.8vw 4vw 2.4vw;font-family:"Open Sans",Arial,sans-serif;font-size:1.5vw}',
    '.ptv-say{font-size:1.8vw;line-height:1.6;margin-bottom:1.2vw}.ptv-say b{color:#ffb52e;font-size:2.4vw}',
    '.ptv-row{margin-top:.9vw}.ptv-row>span{display:inline-block;width:9vw;color:#c4c8cf}',
    '.ptv-on{box-shadow:inset 0 -.3vw 0 #ffb52e}'
  ].join('\n');

  /* ---------- pomocné funkce ---------- */

  var WATCHING = '/nejsledovanejsi-online-videa';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') node.textContent = props[k];
      else if (k === 'onclick') node.onclick = props[k];
      else node.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function load(key) {
    try {
      var value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : [];
    } catch (e) { return []; }
  }
  function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* plné úložiště */ }
  }
  function session(key, value) {
    try {
      if (value === undefined) return sessionStorage.getItem(key);
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, value);
    } catch (e) { /* nedostupné úložiště */ }
    return null;
  }

  /* ---------- záznam činnosti ---------- */

  // Záznam vidí každý v domácí síti: nepatří do něj názvy filmů, hledaná slova ani údaje o účtu.
  var logTimer = 0;

  function two(n) { return (n < 10 ? '0' : '') + n; }

  function note(text) {
    var d = new Date();
    var stamp = d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' +
      two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds());
    var list = load(LOG_KEY);
    list.push(stamp + '  ' + text);
    store(LOG_KEY, list.slice(-100));
    if (!logTimer) logTimer = setTimeout(sendLog, 1000);
  }

  // Co se nepodaří odeslat, zůstane v úložišti a odešle se příště.
  function sendLog() {
    var list = load(LOG_KEY);
    logTimer = 0;
    if (!list.length) return;
    logTimer = -1;
    fetch(LOG_URL, { method: 'POST', body: list.join('\n') }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      var sent = list[list.length - 1], now = load(LOG_KEY);
      store(LOG_KEY, now.slice(now.lastIndexOf(sent) + 1));
      logTimer = load(LOG_KEY).length ? setTimeout(sendLog, 1000) : 0;
    }).catch(function () { logTimer = setTimeout(sendLog, 30000); });
  }

  function pageName() {
    var path = location.pathname;
    if (path === '/') return 'úvod';
    if (LISTS[path]) return LISTS[path];
    if (/^\/hledej\//.test(path)) return 'výsledky hledání';
    return $('#video-wrap') ? 'film' : 'jiná stránka webu';
  }

  function watchErrors() {
    var count = 0;
    function report(kind, error) {
      if (++count > 5) return;
      var text = String(error && error.message || error).replace(/https?:\/\/\S+|\/\S*\/\S*/g, '(adresa)').slice(0, 200);
      note('CHYBA ' + kind + ': ' + text);
    }
    window.addEventListener('error', function (e) {
      if (e.message) report(e.filename && e.filename !== location.href ? 've skriptu webu' : 've stránce', e.message + ' (řádek ' + e.lineno + ')');
    });
    window.addEventListener('unhandledrejection', function (e) { report('na pozadí', e.reason); });
  }

  function watchVideo() {
    var waiting = 0, seeking = 0;
    function on(name, fn) {
      // Události videa nebublají, ale na dokumentu je jde zachytit cestou dolů.
      document.addEventListener(name, function (e) { if (e.target === video()) fn(e.target); }, true);
    }
    function at(v) { return time(v.currentTime) + (duration() ? ' / ' + time(duration()) : ''); }
    on('playing', function (v) {
      note('video hraje, ' + at(v) + (waiting ? ', načítalo se ' + ((Date.now() - waiting) / 1000).toFixed(1) + ' s' : ''));
      waiting = 0;
    });
    on('waiting', function (v) { if (!waiting) { waiting = Date.now(); note('video čeká na data, ' + at(v)); } });
    on('pause', function (v) { note('video stojí, ' + at(v)); });
    on('ended', function () { note('video skončilo'); });
    on('seeking', function (v) { seeking = Date.now(); note('skok na ' + at(v)); });
    on('seeked', function (v) { note('skok hotov za ' + ((Date.now() - seeking) / 1000).toFixed(1) + ' s, ' + at(v)); });
    on('loadedmetadata', function (v) {
      note('rozlišení videa ' + v.videoWidth + 'x' + v.videoHeight);
      applyFit();
      if (player.osd) $('#ptv-title').textContent = player.title + (v.videoWidth ? '   ' + v.videoWidth + ' × ' + v.videoHeight : '');
    });
    on('resize', applyFit);
    on('error', function (v) { note('CHYBA videa, kód ' + (v.error ? v.error.code : '?') + ', ' + at(v)); });
  }

  function time(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function visible(node) {
    var r = node.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var s = getComputedStyle(node);
    return s.visibility !== 'hidden' && s.display !== 'none' && !node.disabled;
  }

  function isTextInput(node) {
    if (!node) return false;
    if (node.tagName === 'TEXTAREA') return true;
    return node.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|hidden|file|image|reset)$/.test(node.type);
  }

  /* ---------- pohyb zvýraznění šipkami ---------- */

  var FOCUSABLE = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button]';
  var current = null;
  var leftAt = null; // film, od kterého se odskočilo k hledání
  var mode = null; // 'app' | 'player' | 'web'

  function openDialog() {
    return $all('.dialog').filter(function (d) {
      return !d.classList.contains('hidden') && visible(d);
    })[0] || null;
  }

  function scope() {
    return openDialog() || $('#ptv-menu') || (mode === 'app' ? $('#ptv-family') || $('#ptv-app') : document.body);
  }

  function candidates() {
    return $all(FOCUSABLE, scope()).filter(visible);
  }

  function setFocus(node) {
    if (current && current !== node) current.classList.remove('ptv-focus');
    current = node || null;
    if (!node) return;
    node.classList.add('ptv-focus');
    if (node.scrollIntoView && !(node.closest && node.closest('#ptv-head,#ptv-menu,#ptv-exitweb'))) {
      node.scrollIntoView({ block: 'center', inline: 'center' });
      // U výběru kvality je vidět film celý od začátku.
      if (node.closest && node.closest('.ptv-opts')) $('#ptv-body').scrollTop = 0;
    }
  }

  function ensureFocus() {
    if (current && document.contains(current) && scope().contains(current) && visible(current)) return true;
    var list = candidates();
    var preferred = list.filter(isTextInput)[0];
    setFocus(openDialog() && preferred ? preferred : list[0]);
    return false;
  }

  function move(key) {
    if (!ensureFocus()) return;
    // Šipka dolů z horní lišty vrací k filmu, od kterého jsme odskočili tlačítkem Zpět.
    if (key === KEY.DOWN && leftAt && current.closest('#ptv-head')) {
      var target = leftAt;
      leftAt = null;
      if (document.contains(target)) { setFocus(target); return; }
    }
    var a = current.getBoundingClientRect();
    var horizontal = key === KEY.LEFT || key === KEY.RIGHT;
    var sign = key === KEY.RIGHT || key === KEY.DOWN ? 1 : -1;
    var best = null, bestScore = Infinity;
    candidates().forEach(function (node) {
      if (node === current) return;
      var b = node.getBoundingClientRect();
      var along = horizontal
        ? (b.left + b.width / 2 - a.left - a.width / 2) * sign
        : (b.top + b.height / 2 - a.top - a.height / 2) * sign;
      if (along <= 4) return;
      var gap = horizontal
        ? Math.max(0, b.top - a.bottom, a.top - b.bottom)
        : Math.max(0, b.left - a.right, a.left - b.right);
      // Vlevo a vpravo zůstáváme ve stejném řádku.
      if (horizontal && gap > 0) return;
      // Pod horní lištou mohou být odrolované filmy, do stran na ně nepřeskakujeme.
      if (horizontal && !node.closest('#ptv-head') !== !current.closest('#ptv-head')) return;
      var side = horizontal
        ? Math.abs(b.top + b.height / 2 - a.top - a.height / 2)
        : Math.abs(b.left + b.width / 2 - a.left - a.width / 2);
      var score = along + gap * 0.8 + side * 0.1;
      if (score < bestScore) { bestScore = score; best = node; }
    });
    if (best) setFocus(best);
  }

  function activate() {
    if (!ensureFocus()) return;
    if (isTextInput(current)) current.focus(); // otevře klávesnici televize
    else current.click();
  }

  /* ---------- úvodní obrazovka a výsledky hledání ---------- */

  function search(query) {
    query = query.replace(/[\/\\]+/g, ' ').trim();
    if (!query) return;
    var list = load(SEARCH_KEY).filter(function (q) { return q !== query; });
    list.unshift(query);
    store(SEARCH_KEY, list.slice(0, 8));
    visit('/hledej/' + encodeURIComponent(query));
  }

  function card(item) {
    var image = el('div', { 'class': 'ptv-img' });
    if (item.img) image.style.backgroundImage = 'url("' + item.img.replace(/["\\]/g, '') + '")';
    if (item.left) image.appendChild(el('span', { 'class': 'ptv-tag', style: 'left:.4vw', text: item.left }));
    if (item.right) image.appendChild(el('span', { 'class': 'ptv-tag', style: 'right:.4vw', text: item.right }));
    if (item.progress) image.appendChild(el('div', { 'class': 'ptv-bar', style: 'width:' + item.progress + '%' }));
    return el('a', { 'class': 'ptv-card', href: item.url }, [image, el('div', { 'class': 'ptv-t', text: item.title })]);
  }

  function readItems(doc) {
    return $all('a.video--link', doc).map(function (a) {
      var img = $('img.thumb', a), length = $('.video__tag--time', a), size = $('.video__tag--size', a), like = $('.video__tag--like', a);
      return {
        t: (a.getAttribute('title') || a.textContent).trim(),
        u: a.getAttribute('href'),
        i: img && img.getAttribute('src') || '',
        d: length ? length.textContent.trim() : '',
        s: size ? size.textContent.trim() : (a.textContent.match(/\d+(?:[.,]\d+)?\s*[MG]B/) || [''])[0],
        h: /\/\w*hd\w*\.svg/i.test(a.innerHTML) ? 1 : 0,
        l: like ? parseInt(like.textContent, 10) || 0 : 0
      };
    });
  }

  function watchedPart(url) {
    var h = load(HISTORY_KEY).filter(function (x) { return x.url === url; })[0];
    return h ? Math.round(h.pos / h.dur * 100) : 0;
  }

  function readCards(doc) {
    return readItems(doc).map(function (f) {
      return card({ url: f.u, title: f.t, img: f.i, left: f.d, right: f.s, progress: watchedPart(f.u) });
    });
  }

  function nextPage(doc) {
    var a = $('a.pagination-item[rel=next]', doc);
    return a && a.getAttribute('href');
  }

  /* ---------- rozpoznání filmů z názvů souborů ---------- */

  // Od těchto slov dál už v názvu souboru není název filmu, ale jazyk, kvalita a podpisy.
  var STOP = /^(cz\d*|czsk|cze|sk|svk|en|eng|dab|dabing\w*|dabovane|cesk[ye]|tit|titulk\w*|sub|subs|\d{3,4}p|[48]k|uhd\w*|hdr\d*|sdr|hd|fullhd|fhd|bluray|blu|bdrip|brrip|webrip|webdl|dvdrip|dvd|hdtv|tvrip|x26[45]|h26[45]|hevc|avc|xvid|divx|top\d*|topp?kvalita|kvalita|kinorip|hdcam|hdtc|nejlepsi|remaster\w*|remux|extended|mkv|avi|mp4|mov|ac3|eac3|dts|aac|dd|dv|dovi|dolby|atmos|novinka|hraji)$/;
  var STOP_PAIR = /^(full hd|ultra hd|web dl|cely film|(komedie|pohadka) cesko|ceska (komedie|pohadka|film)|cesky film)$/;
  var ROMAN = { ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8', ix: '9' };

  function plain(text) {
    return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function seconds(text) {
    return (text || '').split(':').reduce(function (sum, part) { return sum * 60 + (+part || 0); }, 0);
  }
  function megabytes(text) {
    var m = /([\d.,]+)\s*([MG])B/.exec(text || '');
    return m ? parseFloat(m[1].replace(',', '.')) * (m[2] === 'G' ? 1024 : 1) : 0;
  }
  function isYear(word) { return /^(19[2-9]\d|20[0-2]\d)$/.test(word || ''); }

  // Číslo série a dílu v různých zápisech: S05E03, S05 E03, 5x03, 5. série 3. díl, série 5 díl 3.
  function episodeAt(text) {
    return /^s(\d{1,2}) ?(?:e|ep) ?(\d{1,3})/.exec(text) || /^(\d{1,2})x(\d{2})(?= |$)/.exec(text) ||
      /^(\d{1,2}) (?:serie|rada|sezona) (\d{1,3}) (?:dil|epizoda|cast)(?= |$)/.exec(text) ||
      /^(?:serie|rada|sezona|season) (\d{1,2}) (?:dil|epizoda|cast|episode) (\d{1,3})(?= |$)/.exec(text);
  }

  // Název dílu bývá hned za jeho číslem. Krátké zbytky jsou podpisy, ne názvy.
  function partName(words) {
    for (var n = 0; n < words.length; n++) {
      var w = plain(words[n]);
      if (/^\d/.test(w) || STOP.test(w) || STOP_PAIR.test(w + ' ' + plain(words[n + 1] || ''))) break;
    }
    var name = words.slice(0, n).join(' ');
    return name.length > 4 ? name : '';
  }

  // Z názvu souboru získá název filmu, rok a u seriálu číslo dílu.
  function parseName(name) {
    var words = name.replace(/['’`]/g, '').split(/[^0-9A-Za-z\u00c0-\u024f]+/).filter(Boolean).map(function (w) {
      // Nahrávající píšou nulu místo písmene o a naopak: P0tter, 2O26.
      if (/^2[o0]\d\d$/i.test(w)) return w.replace(/o/i, '0');
      if (!/0/.test(w) || /[1-9]/.test(w) || w.length < 3 || /^0+$/.test(w)) return w;
      return w === w.toUpperCase() ? w.replace(/0/g, 'O') : w.replace(/^0/, 'O').replace(/0/g, 'o');
    });
    var low = words.map(plain), end = words.length, info = { year: 0, season: 0, episode: 0 };
    for (var i = 0; i < words.length; i++) {
      var ep = episodeAt(low.slice(i, i + 4).join(' '));
      if (ep) {
        info.season = +ep[1]; info.episode = +ep[2]; end = Math.min(end, i);
        info.part = partName(words.slice(i + ep[0].split(' ').length));
        break;
      }
      if (i >= end || !i) continue;
      if (STOP.test(low[i]) || STOP_PAIR.test(low[i] + ' ' + low[i + 1]) || (isYear(low[i]) && !isYear(low[i + 1]))) end = i;
    }
    for (i = Math.max(1, end); i < words.length && !info.year; i++) {
      var year = /(?:^|\D)(19[2-9]\d|20[0-2]\d)$/.exec(low[i]);
      if (year) info.year = +year[1];
    }
    var key = low.slice(0, end).map(function (w, n) { return n && ROMAN[w] || w; });
    // První díl lidé označují různě: Matrix, Matrix 1, Matrix I.
    if (key.length > 1 && /^(1|i)$/.test(key[key.length - 1])) {
      key.pop(); end--; info.first = true;
      if (key.length > 1 && /^(cast|dil|epizoda|part)$/.test(key[key.length - 1])) { key.pop(); end--; }
    }
    info.key = key.join(' ');
    info.title = words.slice(0, end).join(' ');
    return info;
  }

  function quality(item) {
    var name = plain(item.t).replace(/[^a-z0-9]+/g, ' ');
    var tier = /\b(2160p?|4k|uhd|ultra hd)\b/.test(name) ? 4
      : /\b(1080p?|1440p?|full ?hd|fhd)\b/.test(name) ? 3
      : /\b720p?\b/.test(name) ? 2 : item.h ? 3 : 1;
    var subs = /\b(tit|titulky|titulkami|sub|subs)\b/.test(name), cz = /\bcz(sk|e|dab\w*)?\d*\b|\bcesk/.test(name);
    var dub = /dab/.test(name);
    var lang = dub && (cz || !/\bsk\b/.test(name)) ? [4, 'český dabing'] : cz && subs ? [2, 'české titulky'] : cz ? [4, 'česky']
      : /\bsk\b/.test(name) ? [3, dub ? 'slovenský dabing' : 'slovensky'] : subs ? [1, 'titulky'] : [1, 'jazyk neuveden'];
    return { tier: tier, label: ['', 'Základní', 'HD', 'Full HD', '4K'][tier], rank: lang[0], lang: lang[1] };
  }

  function sameFilm(group, item) {
    if (group.season !== item.season || group.episode !== item.episode) return 0;
    var a = group.key, b = item.key;
    // U seriálu píšou někteří rok první série, jiní rok vysílání dílu.
    if (group.season) return a === b ? 3 : 0;
    if (group.year && item.year && Math.abs(group.year - item.year) > 1) return 0;
    var close = !!item.sec && Math.abs(group.sec - item.sec) <= 90;
    // Ukázky a rozhovory mají stejný název, ale jsou krátké.
    if (item.sec && group.sec && Math.min(item.sec, group.sec) < 0.6 * Math.max(item.sec, group.sec)) return 0;
    if (a === b) return close ? 3 : 2;
    var rest = b.indexOf(a + ' ') === 0 ? b.slice(a.length + 1) : a.indexOf(b + ' ') === 0 ? a.slice(b.length + 1) : '';
    if (!rest) return 0;
    // Harry Potter a Harry Potter 6 jsou různé díly, i když trvají skoro stejně.
    if (/^[2-9]\b/.test(rest)) return 0;
    if (close && Math.abs(group.sec - item.sec) <= 45) return 1;
    return !/^\d+\b/.test(rest) && group.year && group.year === item.year ? 1 : 0;
  }

  // Desítky nahrání téhož filmu spojí do jednoho.
  function groupItems(items) {
    var groups = [];
    items.map(function (item, order) {
      var info = parseName(item.t);
      return { file: item, order: order, key: info.key, title: info.title, first: info.first, year: info.year, season: info.season, episode: info.episode, sec: seconds(item.d) };
    }).sort(function (a, b) {
      return (b.year ? 1 : 0) - (a.year ? 1 : 0) || a.key.length - b.key.length || a.order - b.order;
    }).forEach(function (item) {
      var best = null, score = 0;
      groups.forEach(function (g) { var s = sameFilm(g, item); if (s > score) { score = s; best = g; } });
      if (!best) {
        best = { key: item.key, year: item.year, season: item.season, episode: item.episode, sec: item.sec, order: item.order, titles: {}, all: {}, files: [] };
        groups.push(best);
      }
      if (item.key.length < best.key.length) { best.key = item.key; best.titles = {}; }
      if (!best.year) best.year = item.year;
      if (item.first) best.first = true;
      best.order = Math.min(best.order, item.order);
      best.files.push(item.file);
      best.all[item.title] = (best.all[item.title] || 0) + 1;
      if (item.key === best.key) best.titles[item.title] = (best.titles[item.title] || 0) + 1;
    });
    groups.forEach(function (g) {
      // Nejhezčí zápis: s háčky, ne celý velkými ani malými písmeny.
      function rate(t) { return (plain(t) !== t.toLowerCase() ? 1000 : 0) + (t !== t.toUpperCase() ? 200 : 0) + (t !== t.toLowerCase() ? 100 : 0) + g.titles[t]; }
      g.title = Object.keys(g.titles).sort(function (a, b) { return rate(b) - rate(a); })[0] || g.key;
      // Delší název (Matrix 2 Reloaded) má přednost, když ho používá víc lidí a není to jen podpis.
      var longer = Object.keys(g.all).filter(function (t) { return t.length > g.title.length + 3 && g.all[t] >= 2 && g.all[t] >= g.files.length * 0.25; })
        .sort(function (a, b) { return g.all[b] - g.all[a]; })[0];
      g.name = longer || g.title;
    });
    return groups.sort(function (a, b) { return a.order - b.order; });
  }

  // Díly jednoho seriálu popořadě.
  function episodesOf(groups, key) {
    return groups.filter(function (g) { return g.season && g.key === key; }).sort(function (a, b) { return a.season - b.season || a.episode - b.episode; });
  }

  // Nejčastější zápis názvu seriálu, přednost má ten s háčky.
  function showTitle(parts) {
    var count = {};
    parts.forEach(function (g) { count[g.title] = (count[g.title] || 0) + g.files.length; });
    function rate(t) { return (plain(t) !== t.toLowerCase() ? 2e5 : 0) + (t !== t.toLowerCase() && t !== t.toUpperCase() ? 1e5 : 0) + count[t]; }
    return Object.keys(count).sort(function (a, b) { return rate(b) - rate(a); })[0] || '';
  }

  function episodeName(g) {
    var count = {};
    g.files.forEach(function (f) { var name = parseName(f.t).part; if (name) count[name] = (count[name] || 0) + 1; });
    var best = Object.keys(count).sort(function (a, b) { return count[b] - count[a] || (plain(b) !== b.toLowerCase() ? 1 : 0) - (plain(a) !== a.toLowerCase() ? 1 : 0); })[0];
    return g.episode + '. díl' + (best ? ' – ' + best : '');
  }

  function episodesLabel(n) { return n + (n === 1 ? ' díl' : n > 1 && n < 5 ? ' díly' : ' dílů'); }

  // Z každého seriálu nechá jen první položku, filmy všechny.
  function oncePerShow(list, infoOf) {
    var seen = {};
    return list.filter(function (x) {
      var info = infoOf ? infoOf(x) : x;
      if (!info.season) return true;
      if (seen['k' + info.key]) return false;
      return (seen['k' + info.key] = true);
    });
  }

  // Společný začátek názvů dvou dílů jedné série (počet slov), nebo 0.
  function sharedWords(a, b) {
    var x = a.split(' '), y = b.split(' '), n = 0;
    if (a === b) return x.length;
    while (n < x.length && n < y.length && x[n] === y[n]) n++;
    var strong = x.slice(0, n).filter(function (w) { return w.length > 2 && !/^\d+$/.test(w); });
    if (strong.length > 1) return n;
    // Jediné společné slovo stačí jen u řad jako Shrek, Shrek 2. Princezna ze mlejna a Princezna stokrát jinak spolu nesouvisí.
    var plainName = function (w) { return w.length === n || /^\d$/.test(w[n]); };
    return strong.length && strong[0].length > 3 && (plainName(x) || plainName(y)) ? n : 0;
  }

  // Ve společné sérii pozná stejný film i pod jinak zapsaným názvem (Harry Potter 6 = Harry Potter a Princ dvojí krve).
  function samePart(a, b, n) {
    if (a.season || b.season) return a.season === b.season && a.episode === b.episode;
    if (!a.sec || Math.abs(a.sec - b.sec) > 60 || (a.year && b.year && Math.abs(a.year - b.year) > 1)) return false;
    var x = a.key.split(' ').slice(n), y = b.key.split(' ').slice(n), num = /^\d$/;
    if (num.test(x[0]) && num.test(y[0]) && x[0] !== y[0]) return false;
    if ((x.length === 1 && num.test(x[0]) && y.length) || (y.length === 1 && num.test(y[0]) && x.length)) return true;
    return x.some(function (w) { return w.length > 3 && y.indexOf(w) >= 0; });
  }

  // Všechny díly série nebo seriálu spojí pod jeden titul.
  function groupFamilies(items) {
    var list = [];
    groupItems(items).forEach(function (g) {
      var hits = list.filter(function (f) { return f.parts.some(function (p) { return sharedWords(p.key, g.key); }); });
      var home = hits[0];
      if (!home) { list.push({ parts: [g] }); return; }
      hits.slice(1).forEach(function (f) { home.parts = home.parts.concat(f.parts); list.splice(list.indexOf(f), 1); });
      home.parts.push(g);
    });
    list.forEach(function (f) {
      var first = f.parts[0], n = first.key.split(' ').length;
      f.parts.forEach(function (p) { n = Math.min(n, sharedWords(first.key, p.key) || 1); });
      var parts = [];
      f.parts.forEach(function (g) {
        var twin = parts.filter(function (p) { return samePart(p, g, n); })[0];
        if (!twin) { parts.push(g); return; }
        twin.files = twin.files.concat(g.files);
        twin.year = twin.year || g.year;
        if (g.name.length > twin.name.length) { twin.name = g.name; twin.key = g.key; }
      });
      f.cover = parts[0].files[0];
      f.count = parts.length;
      if (parts.length === 1) { f.title = parts[0].name; f.year = parts[0].year; }
      else {
        // Z více zápisů vybere ten s háčky a velkým písmenem.
        f.title = f.parts.map(function (p) { return p.title.split(' ').slice(0, n).join(' '); }).sort(function (a, b) {
          function rate(t) { return (plain(t) !== t.toLowerCase() ? 2 : 0) + (t !== t.toLowerCase() && t !== t.toUpperCase() ? 1 : 0); }
          return rate(b) - rate(a);
        })[0];
        parts.sort(function (a, b) {
          return a.season - b.season || a.episode - b.episode || (a.year && b.year ? a.year - b.year : 0) || (a.key < b.key ? -1 : 1);
        });
      }
      f.parts = parts;
    });
    return list;
  }

  function partsLabel(f) {
    var series = f.parts.filter(function (p) { return p.season; }).length, few = f.count < 5;
    return f.count + ' ' + (series === f.count ? (few ? 'díly' : 'dílů') : series ? (few ? 'tituly' : 'titulů') : few ? 'filmy' : 'filmů');
  }

  function pickGroup(groups, query, want) {
    var q = parseName(query);
    function rate(g) {
      if (want && want.u && g.files.some(function (f) { return f.u === want.u; })) return 1e6;
      return (g.key === q.key ? 1000 : (g.key + ' ').indexOf(q.key + ' ') === 0 ? 500 : g.key.indexOf(q.key) >= 0 ? 200 : 0) +
        (q.year && g.year === q.year ? 600 : 0) + (q.season && g.season === q.season && g.episode === q.episode ? 600 : 0) +
        (g.sec > 3000 && !g.season ? 100 : 0) + Math.min(g.files.length, 40);
    }
    return groups.slice().sort(function (a, b) { return rate(b) - rate(a); })[0] || null;
  }

  // Z mnoha souborů vybere nejvýš čtyři rozumné volby, první je nejlepší.
  function pickOptions(files) {
    var all = files.map(function (f) {
      var q = quality(f);
      return { file: f, tier: q.tier, label: q.label, lang: q.lang, rank: q.rank, mb: megabytes(f.s), likes: +f.l || 0 };
    });
    var result = [];
    [4, 3, 2, 1].forEach(function (tier) {
      var list = all.filter(function (o) { return o.tier === tier; }).sort(function (a, b) { return b.rank - a.rank || b.mb - a.mb || b.likes - a.likes; });
      if (!list.length) return;
      result.push(list[0]);
      var small = list.filter(function (o) { return o.mb && o.rank === list[0].rank && o.mb < list[0].mb * 0.6; }).sort(function (a, b) { return b.mb - a.mb; })[0];
      if (small && tier > 2) { small.label += ' úsporné'; result.push(small); }
      var other = list.filter(function (o) { return o.lang !== list[0].lang && o.rank > 1; })[0];
      if (other && !small) result.push(other);
    });
    var top = Math.max.apply(null, result.map(function (o) { return o.rank; }));
    result.sort(function (a, b) { return (b.rank === top ? 1 : 0) - (a.rank === top ? 1 : 0) || b.tier - a.tier || b.mb - a.mb; });
    return result.slice(0, 4);
  }

  /* ---------- údaje o filmu ---------- */

  function tmdbKey() { return load(TMDB_KEY)[0] || ''; }

  // Plakáty dodává prostředník společný pro všechna zařízení. Když nejde, použije se klíč uložený v zařízení.
  var postersDown = false;
  function hasTmdb() { return !!(POSTERS && !postersDown || tmdbKey()); }

  function askPosters(url) {
    return Promise.race([getJson(url), new Promise(function (done, fail) {
      setTimeout(function () { fail(new Error('neodpovídá')); }, 8000);
    })]);
  }

  function getJson(url, headers) {
    return fetch(url, headers ? { headers: headers } : {}).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  // Databáze TMDB: https://developer.themoviedb.org. Klíč je buď krátký (v3), nebo dlouhý (v4).
  function tmdb(path, params, key) {
    var query = Object.keys(params || {}).filter(function (k) { return params[k]; }).map(function (k) { return k + '=' + encodeURIComponent(params[k]); });
    if (!key && POSTERS && !postersDown) {
      return askPosters(POSTERS + '/3/' + path + '?' + query.join('&')).catch(function (e) {
        if (e.message === '404') throw e; // film v databázi není, prostředník je v pořádku
        if (!postersDown) note('CHYBA prostředníka plakátů: ' + e.message);
        postersDown = true;
        if (!tmdbKey()) throw e;
        return tmdb(path, params);
      });
    }
    key = key || tmdbKey();
    var long = key.length > 40;
    query.push('language=cs-CZ');
    if (!long) query.push('api_key=' + encodeURIComponent(key));
    return getJson('https://api.themoviedb.org/3/' + path + '?' + query.join('&'), long ? { Authorization: 'Bearer ' + key } : null);
  }

  function tmdbItem(m) {
    return {
      id: m.id, tv: !m.title && !!m.name, title: m.title || m.name,
      year: +(m.release_date || m.first_air_date || '').slice(0, 4) || 0,
      text: m.overview || '', rating: m.vote_count > 5 ? m.vote_average : 0,
      poster: m.poster_path ? 'https://image.tmdb.org/t/p/w500' + m.poster_path : '',
      back: m.backdrop_path ? 'https://image.tmdb.org/t/p/w1280' + m.backdrop_path : ''
    };
  }

  // Z nalezených článků vybere ten, který k filmu opravdu patří. Radši žádný popis než popis jiného dílu.
  function rightOne(film, list) {
    function starts(a, b) { return a.indexOf(b + ' ') === 0; }
    list = list.filter(function (x) { return !film.year || !x.year || film.season || Math.abs(x.year - film.year) <= 1; });
    var exact = list.filter(function (x) { return x.keys.indexOf(film.key) >= 0; });
    if (exact.length) return exact[0];
    // „Harry Potter 3 Vězeň z Azkabanu“ a „Harry Potter a vězeň z Azkabanu“ je totéž.
    function core(k) { return k.split(' ').filter(function (w) { return w.length > 2 && !/^\d+$/.test(w); }).join(' '); }
    var words = core(film.key), alike = list.filter(function (x) { return x.keys.some(function (k) { return core(k) === words; }); });
    if (alike.length && words.split(' ').length > 2) return alike[0];
    var longer = list.filter(function (x) { return x.keys.some(function (k) { return starts(k, film.key); }); });
    if (longer.length === 1 && (film.year || film.key.indexOf(' ') > 0 && !film.first)) return longer[0];
    if (longer.length && film.year) return longer[0];
    // „Harry Potter 1“ je nejstarší film řady.
    if (longer.length && film.first) return longer.filter(function (x) { return x.year; }).sort(function (a, b) { return a.year - b.year; })[0] || null;
    if (longer.length) return null;
    return list.filter(function (x) { return (film.season || film.year && x.year) && x.keys.some(function (k) { return starts(film.key, k); }); })[0] || null;
  }

  function tmdbFind(film) {
    var type = film.season ? 'tv' : 'movie';
    return (film.id ? Promise.resolve({ results: [{ id: film.id }] }) : tmdb('search/' + type, film.season ? { query: film.title } : { query: film.title, year: film.year })).then(function (found) {
      var results = found.results || [];
      var best = film.id ? results[0] : (rightOne(film, results.map(function (m) {
        return {
          m: m, year: +(m.release_date || m.first_air_date || '').slice(0, 4) || 0,
          keys: [m.title, m.name, m.original_title, m.original_name].filter(Boolean).map(function (n) { return parseName(n).key; })
        };
      })) || {}).m;
      if (!best) return null;
      return tmdb(type + '/' + best.id, { append_to_response: 'credits' }).then(function (m) {
        var info = tmdbItem(m);
        info.genres = (m.genres || []).slice(0, 3).map(function (g) { return g.name.toLowerCase(); }).join(', ');
        info.cast = (m.credits && m.credits.cast || []).slice(0, 4).map(function (c) { return c.name; }).join(', ');
        // Kolik má seriál sérií a dílů: [číslo série, počet dílů].
        if (m.seasons) info.seasons = m.seasons.filter(function (s) { return s.season_number > 0 && s.episode_count > 0; }).map(function (s) { return [s.season_number, s.episode_count]; });
        info.source = 'Údaje o filmu: TMDB. Aplikace používá TMDB API, ale TMDB ji neschválila ani nepodporuje.';
        return info;
      });
    });
  }

  function wikiSearch(query, series) {
    return getJson('https://cs.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=20&prop=extracts|description|langlinks&exintro=1&explaintext=1&exchars=420&exlimit=20&lllang=en&lllimit=50&format=json&formatversion=2&origin=*&gsrsearch=' + encodeURIComponent(query)).then(function (data) {
      return (data.query && data.query.pages || []).sort(function (a, b) { return a.index - b.index; }).filter(function (p) {
        var about = p.description || '';
        return (series ? /seriál|sitcom/i : /\bfilm\b|pohádka|komedie/i).test(about) && (series || !/seriál/i.test(about)) && !/seznam|rozcestník|filmov\S* s[ée]ri|série .*film|postava|knih|knižní|herec|hereč|režis|žánr/i.test(about + ' ' + p.title);
      }).map(function (p) {
        return { p: p, year: +((p.description || '').match(/\b(19|20)\d\d\b/) || [0])[0], keys: [parseName(p.title.replace(/\s*\(.*/, '')).key] };
      });
    });
  }

  // Plakát bývá jen u anglického článku.
  function wikiPoster(page) {
    var link = page.langlinks && page.langlinks[0];
    if (!link) return Promise.resolve('');
    return getJson('https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=600&pilicense=any&redirects=1&format=json&formatversion=2&origin=*&titles=' + encodeURIComponent(link.title)).then(function (data) {
      var image = data.query.pages[0].thumbnail;
      return image ? image.source : '';
    }).catch(function (e) { note('CHYBA plakátu: ' + e.message); return ''; });
  }

  function wikiFind(film) {
    // Číslo dílu ani krátká slova hledání nepomáhají.
    var words = film.title.normalize('NFC').split(' '), main = words.filter(function (w) { return w.length > 2 && !/^\d$/.test(w); });
    var kind = film.season ? ' seriál' : ' film';
    var byTitle = (main.length ? main : words).slice(0, 2).map(function (w) { return 'intitle:' + w; }).join(' ') + kind;
    // Překlep v jednom slově obejde první a nejdelší slovo názvu.
    var rest = main.slice(1).sort(function (a, b) { return b.length - a.length; })[0];
    return wikiSearch(main.length > 2 ? main.join(' ') + kind : byTitle, film.season).then(function (list) {
      return rightOne(film, list) || (main.length > 2 ? wikiSearch('intitle:' + main[0] + ' intitle:' + rest + kind, film.season).then(function (more) { return rightOne(film, more); }) : null);
    }).then(function (found) {
      if (!found) return null;
      return wikiPoster(found.p).then(function (poster) {
        return {
          title: found.p.title.replace(/\s*\(.*/, ''), year: film.year || found.year,
          text: found.p.extract || '', poster: poster, back: '', rating: 0, genres: '', cast: '',
          source: 'Popis: Wikipedie, licence CC BY-SA 4.0.' + (poster ? ' Plakát: anglická Wikipedie.' : '')
        };
      });
    });
  }

  // Vrátí údaje o filmu, nebo null. Výsledky si pamatuje, aby se neptal pořád dokola.
  function findInfo(film) {
    var base = hasTmdb();
    var id = (base ? 't:' : 'w:') + (film.id || film.key + '|' + (film.year || '') + (film.season ? '|s2' : '') + (film.first ? '|1' : ''));
    var cached = load(INFO_KEY).filter(function (x) { return x.id === id; })[0];
    if (cached) return Promise.resolve(cached.info);
    return (base ? tmdbFind(film).then(function (info) { return info || wikiFind(film); }) : wikiFind(film)).then(function (info) {
      var list = load(INFO_KEY).filter(function (x) { return x.id !== id; });
      list.unshift({ id: id, info: info });
      store(INFO_KEY, list.slice(0, 80));
      return info;
    }).catch(function (e) {
      if (base && !hasTmdb()) return findInfo(film); // prostředník vypadl, zbývá Wikipedie
      note('CHYBA údajů o filmu: ' + e.message);
      return null;
    });
  }

  function setBackground(url) {
    var bg = $('#ptv-bg');
    bg.className = url ? '' : 'plain';
    bg.style.backgroundImage = url ? 'url("' + url.replace(/["\\]/g, '') + '")' : '';
  }

  function hours(sec) {
    var h = Math.floor(sec / 3600), m = Math.round(sec % 3600 / 60);
    return sec ? (h ? h + ' h ' : '') + m + ' min' : '';
  }

  function metaLine(info, year, sec) {
    var rest = [year, hours(sec), info && info.genres].filter(Boolean).join('  ·  ');
    return el('div', { 'class': 'ptv-meta' }, [
      info && info.rating ? el('b', { text: '★ ' + info.rating.toFixed(1).replace('.', ',') }) : null,
      el('span', { text: rest })
    ]);
  }

  function filmName(g) {
    return g.name + (g.season ? ' ' + g.season + '×' + (g.episode < 10 ? '0' : '') + g.episode : '');
  }

  /* ---------- stránka filmu ---------- */

  function buildFilm(body, query) {
    var want = null, items = readItems(source), next = nextPage(source), showAll = false, chosen = null;
    try { want = JSON.parse(session(WANT_KEY)); } catch (e) { /* nic nečeká */ }
    if (want && want.q !== query) want = null;
    if (want && want.u && !items.some(function (f) { return f.u === want.u; })) items.unshift(want);
    note('nalezeno souborů: ' + items.length);

    // Díly dohledané po sériích zůstanou i po návratu z přehrávání. next[série] = adresa další stránky, '' = víc jich není.
    var found = null, open = null, started = false;
    try { found = JSON.parse(session(SERIES_KEY)); } catch (e) { /* nic uloženého */ }
    if (!found || found.q !== query) found = { q: query, items: [], next: {} };
    items = items.concat(fresh(found.items));
    render(true);

    function fresh(list) { return list.filter(function (f) { return !items.some(function (x) { return x.u === f.u; }); }); }
    function groupId(g) { return g.key + '|' + (g.season ? '' : g.year) + '|' + g.season + '|' + g.episode; }

    // Hledání seriálu bez čísla dílu otevře přehled sérií.
    function startSeries(groups, saved) {
      var back = saved.indexOf(query + '|seriál|') === 0 ? saved.slice(query.length + 8).split('|') : null;
      if (back) return { season: +back[0], key: back[1] };
      if (!chosen || !chosen.season || !chosen.key || parseName(query).season || want && want.u || saved === query + '|' + groupId(chosen)) return null;
      var asked = /(?:^| )s(\d{1,2})$|(?:^| )(\d{1,2})\.? (?:serie|rada|sezona)$/.exec(plain(query).trim());
      return { key: chosen.key, season: asked ? +(asked[1] || asked[2]) : 0 };
    }

    function openSeries(key, season, from) {
      open = { key: key, season: season, from: from };
      render();
    }

    function openGroup(x) {
      open = null;
      session(GROUP_KEY, query + '|' + groupId(x));
      render();
    }

    // Ostatní nálezy: film je jedna karta a seriál taky jedna.
    function otherCards(list) {
      return oncePerShow(list).map(function (x) {
        var c = card({ url: '#', title: x.season ? x.title + ' (seriál)' : filmName(x) + (x.year ? ' (' + x.year + ')' : ''), img: x.files[0].i, left: x.season ? '' : x.files[0].d });
        c.setAttribute('data-film', x.files[0].u);
        c.onclick = function (e) { e.preventDefault(); if (x.season) openSeries(x.key, 0); else openGroup(x); };
        return c;
      });
    }

    function episodeCard(g) {
      var c = card({
        url: '#', title: episodeName(g), img: g.files[0].i, left: g.files[0].d,
        progress: Math.max.apply(null, g.files.map(function (f) { return watchedPart(f.u); }))
      });
      c.setAttribute('data-film', g.files.map(function (f) { return f.u; }).join('\n'));
      c.setAttribute('data-episode', g.season + 'x' + g.episode);
      c.onclick = function (e) { e.preventDefault(); openGroup(g); };
      return c;
    }

    function renderSeries(groups) {
      var key = open.key, parts = episodesOf(groups, key), title = showTitle(parts), known = [], busy = false, failed = false;
      if (!open.season) {
        // Začne tam, kde se naposledy skončilo.
        var last = load(HISTORY_KEY).map(function (h) { return parseName(h.title); }).filter(function (i) { return i.season && i.key === key; })[0];
        open.season = last ? last.season : parts[0].season;
      }
      var heading = el('h1', { text: title }), facts = el('div', {}), about = el('p', { 'class': 'ptv-about' });
      var tabs = el('div', { 'class': 'ptv-line' }), label = el('div', { 'class': 'ptv-h' }), grid = el('div', { 'class': 'ptv-grid' });
      var foot = el('div', { 'class': 'ptv-foot' }), rest = el('div', {}), credit = el('div', { 'class': 'ptv-credit' });
      setBackground('');
      body.appendChild(el('div', { 'class': 'ptv-hero', style: 'min-height:0' }, [heading, facts, about]));
      [tabs, label, grid, foot, rest, credit].forEach(function (n) { body.appendChild(n); });
      var others = otherCards(groups.filter(function (x) { return x.key !== key || !x.season; }));
      if (others.length) {
        rest.appendChild(el('div', { 'class': 'ptv-h', text: 'Další nalezené' }));
        rest.appendChild(el('div', { 'class': 'ptv-line' }, others));
      }
      draw();
      setFocus($all('[data-episode]', grid).filter(function (c) { return c.getAttribute('data-episode') === open.from; })[0] || $('.ptv-on', tabs));
      if (!open.from) body.scrollTop = 0;
      searchSeason();

      findInfo({ title: title, key: key, year: 0, season: 1 }).then(function (info) {
        if (!info || !document.contains(tabs)) return;
        about.textContent = shorten(info.text || '', 240);
        facts.appendChild(metaLine(info, info.year, 0));
        credit.textContent = info.source || '';
        setBackground(info.back);
        known = info.seasons || [];
        draw();
      });

      // Překreslí série a díly, zvýraznění nechá na stejném místě.
      function draw() {
        var n = open.season, at = current && document.contains(current) && current.getAttribute('data-keep');
        parts = episodesOf(groupItems(items), key);
        var seasons = parts.map(function (g) { return g.season; }).concat(known.map(function (s) { return s[0]; }), n)
          .filter(function (s, i, all) { return all.indexOf(s) === i; }).sort(function (a, b) { return a - b; });
        var here = parts.filter(function (g) { return g.season === n; }), total = (known.filter(function (s) { return s[0] === n; })[0] || [0, 0])[1];
        session(GROUP_KEY, query + '|seriál|' + n + '|' + key);

        [tabs, grid, foot].forEach(function (x) { x.textContent = ''; });
        seasons.forEach(function (s) {
          tabs.appendChild(el('button', {
            'class': 'ptv-btn' + (s === n ? ' ptv-on' : ''), 'data-keep': 's' + s, text: s + '. série', onclick: function () {
              if (busy || s === open.season) return;
              open.season = s; failed = false;
              draw();
              searchSeason();
            }
          }));
        });
        // Řada sérií zůstane u té otevřené.
        var on = $('.ptv-on', tabs).getBoundingClientRect(), row = tabs.getBoundingClientRect();
        tabs.scrollLeft += on.left + on.width / 2 - row.left - row.width / 2;
        label.textContent = n + '. série: ' + (here.length ? episodesLabel(here.length) + (total > here.length ? ' z ' + total : '') : busy ? 'hledám díly…' : 'žádný díl se nenašel');
        here.forEach(function (g) {
          var c = episodeCard(g);
          c.setAttribute('data-keep', 'e' + g.episode);
          grid.appendChild(c);
        });
        if (busy || failed || found.next[n]) {
          foot.appendChild(el('button', {
            'class': 'ptv-btn', 'data-keep': 'more', onclick: function () { searchSeason(true); },
            text: busy ? 'Hledám další díly…' : failed ? 'Hledání se nepovedlo, zkusit znovu' : 'Hledat další díly ' + n + '. série'
          }));
        }
        foot.appendChild(el('button', { 'class': 'ptv-btn', 'data-keep': 'all', text: 'Všechny nalezené soubory (' + items.length + ')', onclick: function () { showAll = true; render(); } }));
        if (at) setFocus($('[data-keep="' + at + '"]', body) || $('.ptv-on', tabs));
      }

      // Web vrací díly napřeskáčku po malých částech, proto se každá série dohledá zvlášť.
      function searchSeason(more) {
        var n = open.season, url = found.next[n];
        if (busy || url === '' || url && !more) return;
        busy = true; failed = false;
        draw();
        fetch(url || '/hledej/' + encodeURIComponent(title + ' S' + two(n)), { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.text();
        }).then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html'), all = readItems(doc), added = fresh(all);
          items = items.concat(added);
          found.items = found.items.concat(added);
          // Když už na stránce nic z této série není, další stránky nemá smysl zkoušet.
          found.next[n] = all.some(function (f) { var i = parseName(f.t); return i.season === n && i.key === key; }) && nextPage(doc) || '';
          session(SERIES_KEY, JSON.stringify(found));
          note(n + '. série: dohledáno souborů ' + added.length);
        }).catch(function (e) {
          failed = true;
          note('CHYBA hledání dílů: ' + e.message);
        }).then(function () {
          busy = false;
          if (document.contains(tabs)) draw();
        });
      }
    }

    function render(first) {
      var groups = groupItems(items);
      var saved = session(GROUP_KEY) || '';
      chosen = groups.filter(function (g) { return query + '|' + groupId(g) === saved; })[0] || pickGroup(groups, want && want.q === query && want.year ? query + ' ' + want.year : query, want);
      if (!started) { started = true; open = startSeries(groups, saved); }
      if (open && !episodesOf(groups, open.key).length) open = null;
      stepBack = null;
      body.textContent = '';
      body.scrollTop = 0;
      if (!chosen) {
        setBackground('');
        body.appendChild(el('div', { 'class': 'ptv-hint', text: 'Nic se nenašlo. Zkuste jiný název.' }));
        if (first) setFocus($('#ptv-q'));
        return;
      }
      if (showAll) renderAll(); else if (open) renderSeries(groups); else renderFilm(groups);
    }

    function renderAll() {
      var back = el('button', { 'class': 'ptv-btn', text: open ? 'Zpět na seriál' : 'Zpět na film', onclick: function () { showAll = false; render(); } });
      stepBack = back.onclick;
      body.appendChild(el('div', { style: 'margin-bottom:1.6vw' }, [back]));
      body.appendChild(el('div', { 'class': 'ptv-grid' }, items.map(function (f) {
        return card({ url: f.u, title: f.t, img: f.i, left: f.d, right: f.s, progress: watchedPart(f.u) });
      })));
      setFocus($('a.ptv-card', body) || back);
    }

    function renderFilm(groups) {
      var g = chosen, options = pickOptions(g.files);
      var cover = el('div', { 'class': 'ptv-cover', text: g.title });
      var title = el('h1', { text: filmName(g) });
      var facts = el('div', {}, [metaLine(null, g.year, g.sec)]);
      var about = el('p', { 'class': 'ptv-about', text: 'Hledám popis…' });
      var credit = el('div', { 'class': 'ptv-credit' });
      var opts = options.map(function (o, i) {
        return el('button', {
          'class': 'ptv-opt', 'data-url': o.file.u, onclick: function () {
            session(GROUP_KEY, query + '|' + groupId(g));
            session('ptv-last', o.file.u);
            note('vybrána kvalita ' + o.label + ', ' + o.lang + ', ' + (o.file.s || 'velikost neznámá'));
            go(o.file.u);
          }
        }, [
          i === 0 && options.length > 1 ? el('em', { text: 'NEJLEPŠÍ' }) : null,
          el('b', { text: o.label }), el('span', { text: o.lang }),
          el('span', { text: o.file.s || o.file.d }),
          watchedPart(o.file.u) ? el('span', { text: 'zhlédnuto ' + watchedPart(o.file.u) + ' %' }) : null
        ]);
      });
      var fit = el('div', {});
      function drawFit(focusId) {
        fit.textContent = '';
        FITS.forEach(function (f) {
          var b = el('button', { 'class': 'ptv-btn' + (fitMode() === f[0] ? ' ptv-on' : ''), text: f[1], onclick: function () { store(FIT_KEY, [f[0]]); drawFit(f[0]); } });
          fit.appendChild(b);
          if (focusId === f[0]) setFocus(b);
        });
      }
      drawFit();

      body.appendChild(el('div', { 'class': 'ptv-film' }, [cover, el('div', { 'class': 'ptv-info' }, [
        title, facts, about,
        el('div', { 'class': 'ptv-h', text: 'V jaké kvalitě přehrát' }), el('div', { 'class': 'ptv-opts' }, opts),
        el('div', { 'class': 'ptv-h', text: 'Obraz' }), fit
      ])]));

      var others = groups.filter(function (x) { return x !== g; });
      if (g.season && g.key) {
        var toSeries = function () { openSeries(g.key, g.season, g.season + 'x' + g.episode); };
        stepBack = toSeries;
        body.appendChild(el('div', {}, [el('button', { 'class': 'ptv-btn', text: 'Všechny série a díly', onclick: toSeries })]));
        var after = episodesOf(groups, g.key).filter(function (x) { return x.season > g.season || x.season === g.season && x.episode > g.episode; }).slice(0, 20);
        if (after.length) {
          body.appendChild(el('div', { 'class': 'ptv-h', text: 'Následující díly' }));
          body.appendChild(el('div', { 'class': 'ptv-line' }, after.map(function (x) {
            var c = episodeCard(x);
            $('.ptv-t', c).textContent = x.season + '. série, ' + episodeName(x);
            return c;
          })));
        }
        others = others.filter(function (x) { return !x.season || x.key !== g.key; });
      }
      if (others.length) {
        body.appendChild(el('div', { 'class': 'ptv-h', text: 'Další nalezené' }));
        body.appendChild(el('div', { 'class': 'ptv-line' }, otherCards(others)));
      }
      var more = next ? el('button', { 'class': 'ptv-btn', text: 'Hledat dál', onclick: function () { loadMore(more); } }) : null;
      body.appendChild(el('div', { 'class': 'ptv-foot' }, [
        more, el('button', { 'class': 'ptv-btn', text: 'Všechny nalezené soubory (' + items.length + ')', onclick: function () { showAll = true; render(); } })
      ]));
      body.appendChild(credit);

      var last = session('ptv-last');
      setFocus(opts.filter(function (b) { return b.getAttribute('data-url') === last; })[0] || opts[0]);
      body.scrollTop = 0;
      setBackground('');

      title.classList.toggle('ptv-long', title.textContent.length > 26);

      findInfo({ title: g.name, key: parseName(g.name).key, first: g.first, year: g.year, season: g.season, id: want && want.id && !g.season && want.year === g.year ? want.id : 0 }).then(function (info) {
        if (!document.contains(about)) return;
        about.textContent = info && info.text ? shorten(info.text, 380) : 'Popis se nepodařilo najít.';
        if (!info || !info.poster) { cover.style.display = 'none'; setBackground(info && info.back || g.files[0].i); }
        if (!info) return;
        if (info.title && !g.season) title.textContent = info.title;
        title.classList.toggle('ptv-long', title.textContent.length > 26);
        facts.textContent = '';
        facts.appendChild(metaLine(info, g.year || info.year, g.sec));
        if (info.cast) facts.appendChild(el('div', { 'class': 'ptv-meta', text: 'Hrají: ' + info.cast }));
        credit.textContent = info.source || '';
        if (info.poster) {
          cover.textContent = '';
          cover.style.backgroundImage = 'url("' + info.poster.replace(/["\\]/g, '') + '")';
          // Vedle plakátu by rozmazaný snímek z filmu jen rušil.
          setBackground(info.back);
        }
      });
    }

    function loadMore(button) {
      if (button.textContent === 'Hledám…') return;
      button.textContent = 'Hledám…';
      fetch(next, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var added = readItems(doc).filter(function (f) { return !items.some(function (x) { return x.u === f.u; }); });
        note('další stránka: ' + added.length + ' souborů');
        if (!added.length) { button.textContent = loginLink() ? 'Víc ukáže web až po přihlášení' : 'Víc už toho není'; return; }
        items = items.concat(added);
        next = nextPage(doc);
        session(GROUP_KEY, query + '|' + groupId(chosen));
        render();
      }).catch(function (e) { note('CHYBA načtení další stránky: ' + e.message); button.textContent = 'Nepovedlo se, zkusit znovu'; });
    }
  }

  function shorten(text, max) {
    text = text.replace(/\s+/g, ' ').trim();
    if (text.length <= max) return text;
    var cut = text.slice(0, max), stop = cut.lastIndexOf('. ');
    return stop > max * 0.5 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…';
  }

  // Otevře stránku filmu; konkrétní soubor přidá do výsledků, i kdyby ho hledání nenašlo.
  function openFilm(film) {
    var query = film.title.replace(/[\/\\]+/g, ' ').trim();
    var want = { q: query };
    ['t', 'u', 'i', 'd', 's', 'h', 'l', 'id', 'year'].forEach(function (k) { if (film[k]) want[k] = film[k]; });
    session(WANT_KEY, JSON.stringify(want));
    session(GROUP_KEY, null);
    session('ptv-last', film.u || film.title);
    visit('/hledej/' + encodeURIComponent(query));
  }

  function filmCard(film) {
    var c = card({ url: '#', title: film.title + (film.year ? ' (' + film.year + ')' : ''), img: film.poster || film.i });
    if (film.poster) c.classList.add('ptv-poster');
    c.setAttribute('data-film', film.u || film.title);
    c.onclick = function (e) { e.preventDefault(); openFilm(film); };
    return c;
  }

  /* ---------- seznamy webu ---------- */

  function groupCard(g) {
    var f = g.files[0];
    var c = filmCard({ title: g.name + (g.season ? ' S' + two(g.season) + 'E' + two(g.episode) : ''), year: g.year, t: f.t, u: f.u, i: f.i, d: f.d, s: f.s, h: f.h, l: f.l });
    addPoster(c, g);
    return c;
  }

  function addPoster(c, film) {
    if (hasTmdb()) findInfo(film).then(function (info) { if (info && info.poster) $('.ptv-img', c).style.backgroundImage = 'url("' + (info.back || info.poster) + '")'; });
  }

  // Jeden titul = jedna karta. Série se otevře na výběr dílu.
  function familyCard(f) {
    if (f.count === 1) return groupCard(f.parts[0]);
    var c = card({ url: '#', title: f.title, img: f.cover.i, right: partsLabel(f) });
    c.setAttribute('data-film', f.parts.map(function (p) { return p.files.map(function (x) { return x.u; }).join('\n'); }).join('\n'));
    c.onclick = function (e) { e.preventDefault(); openFamily(f, c); };
    addPoster(c, f.parts[0]);
    return c;
  }

  function openFamily(f, from) {
    var cards = f.parts.map(groupCard), series = f.parts.filter(function (p) { return p.season && p.key; });
    var blocks = [];
    if (series.length) {
      // Díly seriálu se rozdělí podle sérií, filmy zůstanou nahoře.
      var seasons = f.parts.map(function (p) { return p.season; }).filter(function (s, i, all) { return all.indexOf(s) === i; });
      seasons.forEach(function (s) {
        if (s) blocks.push(el('div', { 'class': 'ptv-h', text: s + '. série' }));
        blocks.push(el('div', { 'class': 'ptv-grid' }, cards.filter(function (c, i) { return f.parts[i].season === s; })));
      });
      blocks.push(el('div', { 'class': 'ptv-foot' }, [el('button', { 'class': 'ptv-btn', text: 'Všechny série a díly', onclick: function () {
        openFilm({ title: showTitle(series.filter(function (p) { return p.key === series[0].key; })) });
        session('ptv-last', series[0].files[0].u);
      } })]));
    } else blocks.push(el('div', { 'class': 'ptv-grid' }, cards));
    var view = el('div', { id: 'ptv-family' }, [
      el('h1', { text: f.title }),
      el('div', { 'class': 'ptv-hint', text: partsLabel(f) + '. Tlačítko Zpět vás vrátí na seznam.' })
    ].concat(blocks));
    view.__from = from;
    $('#ptv-app').appendChild(view);
    setFocus(cards[0]);
    view.scrollTop = 0;
  }

  function closeFamily() {
    var view = $('#ptv-family');
    if (!view) return false;
    view.parentNode.removeChild(view);
    setFocus(view.__from);
    return true;
  }

  // Celý seznam právě sledovaných, další stránky webu se přidávají do stejných titulů.
  function buildFamilies(body) {
    var items = readItems(document), next = nextPage(document), busy = false;
    var grid = el('div', { 'class': 'ptv-grid' });
    body.appendChild(grid);
    draw();

    function draw(focusNew) {
      var known = $all('[data-film]', grid).map(function (c) { return c.getAttribute('data-film').split('\n')[0]; });
      var all = groupFamilies(items), cards = all.map(familyCard);
      grid.textContent = '';
      cards.forEach(function (c) { grid.appendChild(c); });
      if (!cards.length) body.appendChild(el('div', { 'class': 'ptv-hint', text: 'Zatím tu nic není.' }));
      var more = next ? el('button', { 'class': 'ptv-card ptv-more', text: 'Zobrazit další', onclick: function () { loadNext(more); } }) : null;
      if (more) grid.appendChild(more);
      if (focusNew) {
        setFocus(cards.filter(function (c) {
          var files = c.getAttribute('data-film').split('\n');
          return !known.some(function (u) { return files.indexOf(u) >= 0; });
        })[0] || more || cards[cards.length - 1]);
      }
    }

    function loadNext(more) {
      if (busy) return;
      busy = true;
      more.textContent = 'Načítám…';
      fetch(next, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var added = readItems(doc).filter(function (f) { return !items.some(function (x) { return x.u === f.u; }); });
        note('další stránka: ' + added.length + ' filmů');
        busy = false;
        items = items.concat(added);
        next = added.length ? nextPage(doc) : null;
        draw(true);
      }).catch(function (e) {
        note('CHYBA načtení další stránky: ' + e.message);
        busy = false;
        more.textContent = 'Nepodařilo se načíst, zkusit znovu';
      });
    }
  }

  function buildGrid(body) {
    var grid = el('div', { 'class': 'ptv-grid' });
    var cards = readCards(document);
    cards.forEach(function (c) { grid.appendChild(c); });
    if (!cards.length) body.appendChild(el('div', { 'class': 'ptv-hint', text: LISTS[location.pathname] ? 'Zatím tu nic není.' : 'Nic se nenašlo. Zkuste jiný název.' }));

    function addMore(url) {
      if (!url) return;
      var busy = false;
      var more = el('button', { 'class': 'ptv-card ptv-more', text: 'Zobrazit další' });
      more.onclick = function () {
        if (busy) return;
        busy = true;
        more.textContent = 'Načítám…';
        fetch(url, { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.text();
        }).then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var added = readCards(doc);
          note('další stránka: ' + added.length + ' filmů');
          if (!added.length) {
            busy = false;
            more.textContent = loginLink() ? 'Další výsledky ukáže web až po přihlášení' : 'Další výsledky už nejsou';
            return;
          }
          grid.removeChild(more);
          added.forEach(function (c) { grid.appendChild(c); });
          // Po návratu z filmu se otevře stránka, na které jsme skončili.
          history.replaceState(null, '', url);
          addMore(nextPage(doc));
          if (added[0]) setFocus(added[0]);
        }).catch(function (e) {
          note('CHYBA načtení další stránky: ' + e.message);
          busy = false;
          more.textContent = 'Nepodařilo se načíst, zkusit znovu';
        });
      };
      grid.appendChild(more);
    }
    addMore(nextPage(document));
    body.appendChild(grid);
  }

  function addLine(body, title, cards) {
    body.appendChild(el('div', { 'class': 'ptv-h', text: title }));
    body.appendChild(el('div', { 'class': 'ptv-line' }, cards));
  }

  function hasFilm(c, url) { return (c.getAttribute('data-film') || '').split('\n').indexOf(url) >= 0; }

  // Po návratu z filmu znovu označí poslední vybraný, pokud uživatel mezitím nikam nepřešel.
  function restoreFocus(cards) {
    var body = $('#ptv-body'), last = session('ptv-last');
    if (!last || !cards[0] || !document.contains(cards[0]) || current !== body.__firstFocus) return;
    var match = cards.filter(function (c) { return hasFilm(c, last); })[0];
    if (match) { setFocus(match); body.__firstFocus = null; }
  }

  // Seznam z webu: stejné filmy spojí a ukáže je v jedné řadě.
  function addSection(body, url) {
    var box = el('div', {}, [el('div', { 'class': 'ptv-h', text: LISTS[url] }), el('div', { 'class': 'ptv-hint', text: 'Načítám…' })]);
    body.appendChild(box);
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (html) {
      var files = readItems(new DOMParser().parseFromString(html, 'text/html'));
      note(LISTS[url] + ': ' + files.length + ' filmů');
      if (!files.length) { box.lastChild.textContent = 'Zatím tu nic není.'; return; }
      var cards = url === WATCHING ? groupFamilies(files).map(familyCard) : oncePerShow(groupItems(files)).slice(0, 14).map(groupCard);
      cards.push(el('a', { 'class': 'ptv-card ptv-more', href: url, text: 'Zobrazit vše' }));
      box.removeChild(box.lastChild);
      box.appendChild(el('div', { 'class': 'ptv-line' }, cards));
      restoreFocus(cards);
    }).catch(function (e) {
      note('CHYBA načtení, ' + LISTS[url] + ': ' + e.message);
      box.lastChild.textContent = 'Nepodařilo se načíst.';
    });
  }

  function hero(film, buttons) {
    setBackground(film.back || '');
    return el('div', { 'class': 'ptv-hero' }, [
      el('h1', { text: film.title }), metaLine(film, film.year, 0),
      el('p', { 'class': 'ptv-about', text: shorten(film.text || '', 240) }), el('div', {}, buttons)
    ]);
  }

  function buildHome(body) {
    var watched = load(HISTORY_KEY), searches = load(SEARCH_KEY);
    var top = el('div', {}), lines = el('div', {}), rest = el('div', {});
    [top, lines, rest].forEach(function (n) { body.appendChild(n); });

    if (watched.length) {
      addLine(lines, 'Pokračovat ve sledování', oncePerShow(watched, function (h) { return parseName(h.title); }).slice(0, 12).map(function (h) {
        var info = parseName(h.title);
        var c = card({ url: h.url, title: info.season ? info.title + ' S' + two(info.season) + 'E' + two(info.episode) : info.title || h.title, img: h.img, left: time(h.pos) + ' / ' + time(h.dur), progress: Math.round(h.pos / h.dur * 100) });
        if (hasTmdb()) findInfo(info).then(function (i) { if (i && i.back) $('.ptv-img', c).style.backgroundImage = 'url("' + i.back + '")'; });
        return c;
      }));
    }

    function welcome() {
      setBackground('');
      top.appendChild(el('div', { 'class': 'ptv-hero', style: 'min-height:0;padding-bottom:1.4vw' }, [
        el('h1', { text: watched.length ? 'Vítejte zpátky' : 'Co si dnes pustíte?' }),
        el('p', { 'class': 'ptv-about', text: 'Napište nebo řekněte název filmu. Plakáty, hodnocení a tipy na filmy se ukážou, až připojíte databázi TMDB.' }),
        el('button', { 'class': 'ptv-btn', text: 'Připojit plakáty', onclick: openKeySetup })
      ]));
    }

    if (hasTmdb()) {
      tmdb('trending/movie/week').then(function (data) {
        if (!document.contains(top)) return null;
        var films = data.results.map(tmdbItem).filter(function (f) { return f.poster; });
        var main = films.filter(function (f) { return f.back && f.text; })[0];
        if (main) {
          var play = el('button', { 'class': 'ptv-btn', text: 'Najít film', onclick: function () { openFilm(main); } });
          var focusHero = !watched.length && current === body.__firstFocus && !session('ptv-last');
          top.appendChild(hero(main, [play]));
          if (focusHero) setFocus(play);
          if (focusHero || current === body.__firstFocus) body.scrollTop = 0;
        }
        var cards = films.slice(0, 18).map(filmCard);
        addLine(rest, 'Oblíbené filmy tento týden', cards);
        restoreFocus(cards);
        return tmdb('movie/top_rated').then(function (best) {
          cards = best.results.map(tmdbItem).filter(function (f) { return f.poster; }).slice(0, 18).map(filmCard);
          addLine(rest, 'Nejlépe hodnocené filmy', cards);
          restoreFocus(cards);
        });
      }).catch(function (e) {
        note('CHYBA databáze filmů: ' + e.message);
        if (!hasTmdb()) { if (document.contains(top) && !top.firstChild) welcome(); return; }
        if (e.message === '401') { store(TMDB_KEY, []); rest.appendChild(el('div', { 'class': 'ptv-hint', text: 'Klíč k databázi filmů přestal platit, zadejte ho prosím znovu.' })); }
      });
    } else welcome();

    if (searches.length) {
      addLine(lines, 'Poslední hledání', searches.map(function (q) {
        return el('button', { 'class': 'ptv-btn', text: q, onclick: function () { search(q); } });
      }));
    }
    if (signedIn()) {
      addSection(lines, '/nejsledovanejsi-online-videa');
      addSection(lines, '/profil/prehrana-videa');
    } else {
      lines.appendChild(el('div', { 'class': 'ptv-hint', text: 'Po přihlášení tu uvidíte historii přehrávání a videa, která právě sledují ostatní.' }));
    }
  }

  // Odkaz na přihlášení zůstává ve stránce skrytý i po přihlášení,
  // proto se nejdřív ptáme, jestli web nabízí účet.
  function signedIn() { return !!$('a[href="/profil"]'); }
  function loginLink() { return signedIn() ? null : $('a[data-dialog-open="login"]'); }

  // Televize aplikacím nedává volný přepis řeči, proto se diktuje do telefonu (viz service.js).
  function openVoice() {
    openPhone(' , klepněte na mikrofon na klávesnici a řekněte název filmu.', function (data) {
      if (!data.text) return false;
      note('hledání z telefonu přijato');
      closeMenu();
      search(data.text);
      return true;
    });
  }

  function openKeySetup() {
    var checking = false;
    openPhone(' a dole na stránce vložte klíč z databáze TMDB. Návod je tam taky.', function (data, info) {
      if (!data.key || checking) return checking;
      checking = true;
      info.textContent = 'Ověřuji klíč…';
      tmdb('configuration', null, data.key).then(function () {
        store(TMDB_KEY, [data.key]);
        store(INFO_KEY, []);
        note('databáze filmů připojena');
        location.reload();
      }).catch(function (e) {
        note('CHYBA klíče k databázi filmů: ' + e.message);
        info.textContent = e.message === '401' ? 'Tento klíč databáze nepřijala. Zkontrolujte ho a pošlete znovu.' : 'Databáze teď neodpovídá, zkuste to znovu.';
        checking = false;
      });
      return true;
    });
  }

  // Ukáže adresu pro telefon a čeká, co z něj přijde.
  function openPhone(hint, receive) {
    openMenu([['', [['Zavřít', function () {}]]]]);
    var menu = $('#ptv-menu');
    var info = el('div', { 'class': 'ptv-say', text: 'Připravuji…' });
    var shown = '';
    menu.insertBefore(info, menu.firstChild);

    (function poll() {
      if (!document.contains(menu)) return;
      fetch(VOICE_URL).then(function (r) { return r.json(); }).then(function (data) {
        if (!document.contains(menu)) return;
        if (receive(data, info)) { if (document.contains(menu)) setTimeout(poll, 700); return; }
        if (data.key) { setTimeout(poll, 700); return; }
        var address = data.addresses.join(' nebo ');
        if (address !== shown) {
          shown = address;
          info.textContent = 'V telefonu na stejné Wi-Fi otevřete ';
          info.appendChild(el('b', { text: address || '(televize není v síti)' }));
          info.appendChild(document.createTextNode(hint));
        }
        setTimeout(poll, 700);
      }).catch(function (e) {
        note('CHYBA hlasového hledání: ' + e.message);
        shown = '';
        info.textContent = 'Hlasové hledání teď neběží. Ukončete aplikaci a spusťte ji znovu z TizenBrew.';
        setTimeout(poll, 3000);
      });
    })();
  }

  function openWeb() {
    session(WEB_KEY, '1');
    if (loginLink()) location.reload();
    else go('/profil');
  }

  var source = document; // stránka webu, ze které se berou výsledky hledání
  var visiting = false;

  // Úvod a stránku filmu vymění přímo v aplikaci, web se kvůli tomu nenačítá.
  function visit(path) {
    if (visiting) return;
    if (path === '/') { show(document); return; }
    visiting = true;
    var wait = el('div', { id: 'ptv-wait', text: 'Hledám…' });
    document.body.appendChild(wait);
    fetch(path, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (html) {
      done();
      show(new DOMParser().parseFromString(html, 'text/html'));
    }).catch(function (e) {
      note('CHYBA hledání: ' + e.message);
      done();
      go(path);
    });

    function done() {
      visiting = false;
      if (wait.parentNode) wait.parentNode.removeChild(wait);
    }
    function show(doc) {
      var app = $('#ptv-app');
      source = doc;
      if ($('#ptv-menu')) closeMenu();
      if (document.activeElement) document.activeElement.blur();
      history.pushState(null, '', path);
      if (app) app.parentNode.removeChild(app);
      current = leftAt = null;
      note('stránka: ' + pageName());
      startApp(path !== '/');
    }
  }

  function startApp(isSearch) {
    mode = 'app';
    stepBack = null;
    document.documentElement.classList.add('ptv-lock');
    var input = el('input', { id: 'ptv-q', type: 'text', placeholder: 'Hledat film nebo seriál', autocomplete: 'off' });
    if (isSearch) {
      try { input.value = decodeURIComponent(location.pathname.split('/')[2] || ''); } catch (e) { /* neplatná adresa */ }
    }
    input.__submit = function () { search(input.value); };

    var logo = el('div', { id: 'ptv-logo' });
    logo.innerHTML = LOGO + '<span>přehraj<b>-</b>to</span>';
    var head = el('div', { id: 'ptv-head' }, [
      logo,
      location.pathname !== '/' ? el('button', { 'class': 'ptv-btn', text: 'Domů', onclick: function () { visit('/'); } }) : null,
      input,
      el('button', { 'class': 'ptv-btn', text: 'Hledat', onclick: input.__submit }),
      el('button', { 'class': 'ptv-btn', text: 'Hlasem', onclick: openVoice }),
      loginLink() ? el('button', {
        'class': 'ptv-btn', text: 'Přihlásit se', onclick: function () {
          var link = loginLink();
          if (link) link.click();
          $all('input[name=remember_login]').forEach(function (c) { c.checked = true; });
          setTimeout(ensureFocus, 400);
        }
      }) : null,
      el('button', { 'class': 'ptv-btn', style: 'margin-right:0', text: loginLink() ? 'Celý web' : 'Můj účet', onclick: openWeb })
    ]);
    var body = el('div', { id: 'ptv-body' });
    document.body.appendChild(el('div', { id: 'ptv-app' }, [el('div', { id: 'ptv-bg', 'class': 'plain' }), head, body]));
    var list = LISTS[location.pathname];
    if (list) body.appendChild(el('div', { 'class': 'ptv-h', text: list }));
    if (isSearch) { buildFilm(body, input.value); return; }
    if (list) { if (location.pathname === WATCHING) buildFamilies(body); else buildGrid(body); note('zobrazeno filmů: ' + $all('a.ptv-card', body).length); } else buildHome(body);

    var last = session('ptv-last');
    var cards = $all('a.ptv-card', body);
    setFocus(cards.filter(function (c) { return c.getAttribute('href') === last || hasFilm(c, last); })[0] || cards[0] || input);
    body.__firstFocus = current;
    if (!list) body.scrollTop = 0;
    body.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.ptv-card');
      if (a && !a.hasAttribute('data-film')) { session('ptv-last', a.getAttribute('href')); showCover(); }
    });
  }

  var stepBack = null; // kam vede Zpět uvnitř stránky hledání, třeba z dílu na přehled sérií

  function appBack() {
    if (closeFamily()) return;
    if (stepBack && current && current.closest('#ptv-body')) { stepBack(); return; }
    // Ze seznamu filmů vede Zpět nejdřív rovnou k hledání, teprve z lišty dál.
    if (current && current.closest('#ptv-body')) {
      leftAt = current;
      setFocus($('#ptv-q'));
      return;
    }
    if (location.pathname !== '/') { visit('/'); return; }
    try {
      window.tizen.application.getCurrentApplication().exit();
    } catch (e) {
      history.back();
    }
  }

  /* ---------- původní web ovládaný šipkami ---------- */

  function startWeb() {
    mode = 'web';
    document.body.appendChild(el('button', {
      id: 'ptv-exitweb', 'class': 'ptv-btn', text: 'Zpět na TV zobrazení', onclick: function () {
        session(WEB_KEY, null);
        go('/');
      }
    }));
    setFocus($('#ptv-exitweb'));
  }

  /* ---------- přehrávač ---------- */

  var player = {
    url: location.pathname, title: '', img: '', osd: null, center: null,
    target: null, presses: 0, lastPress: 0, commitTimer: 0, hideTimer: 0,
    startAt: null, lastSave: 0, started: false
  };

  function video() {
    return $('#video-wrap video.vjs-tech') || $('#video-wrap video');
  }
  function vjs() {
    try { return window.videojs.getPlayers().content_video || null; } catch (e) { return null; }
  }
  function inAd() {
    var p = vjs();
    try { return !!(p && p.ads && p.ads.isInAdMode && p.ads.isInAdMode()); } catch (e) { return false; }
  }
  function duration() {
    var v = video();
    return v && isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
  }

  // Jak film vyplní obrazovku. Třetí volba je pro filmy, které mají pruhy přímo v obrazu.
  var FITS = [['vyplnit', 'Vyplnit obrazovku'], ['cely', 'Celý film s pruhy'], ['zvetsit', 'Zvětšit ještě víc']];
  function fitMode() { return load(FIT_KEY)[0] || 'vyplnit'; }

  function applyFit() {
    var v = video(), mode = fitMode();
    if (!v || !v.videoWidth) return;
    var w = window.innerWidth / v.videoWidth, h = window.innerHeight / v.videoHeight;
    var scale = mode === 'cely' ? Math.min(w, h) : Math.max(w, h) * (mode === 'zvetsit' ? 1.34 : 1);
    var width = Math.round(v.videoWidth * scale), height = Math.round(v.videoHeight * scale);
    if (v.__ptvFit !== width + mode) {
      v.__ptvFit = width + mode;
      note('obraz: ' + mode + ', obrazovka ' + window.innerWidth + 'x' + window.innerHeight + ', film ' + width + 'x' + height);
    }
    var box = { position: 'absolute', width: width, height: height, left: Math.round((window.innerWidth - width) / 2), top: Math.round((window.innerHeight - height) / 2) };
    Object.keys(box).forEach(function (k) { v.style.setProperty(k, typeof box[k] === 'number' ? box[k] + 'px' : box[k], 'important'); });
    v.style.setProperty('max-width', 'none', 'important');
    v.style.setProperty('max-height', 'none', 'important');
  }

  function setFit(id) {
    store(FIT_KEY, [id]);
    applyFit();
  }

  function sourceSize(s) { return parseInt(s.label, 10) || 0; }

  // Web začíná na své kvalitě, my chceme nejvyšší, kterou nabízí.
  function useBestSource() {
    var p = vjs(), list = p && p.currentSources ? p.currentSources().filter(sourceSize) : [];
    if (list.length < 2) return;
    var best = list.slice().sort(function (a, b) { return sourceSize(b) - sourceSize(a); })[0];
    note('web nabízí kvalitu ' + list.map(function (s) { return s.label; }).join(', '));
    if (best.src !== p.currentSrc()) p.trigger('qualityRequested', best);
  }

  function startPlayer() {
    mode = 'player';
    document.documentElement.classList.add('ptv-player', 'ptv-lock');
    var name = $('#video-wrap meta[itemprop=name]'), h1 = $('h1'), thumb = $('#video-wrap meta[itemprop=thumbnailUrl]');
    player.title = (name && name.getAttribute('content')) || (h1 ? h1.textContent.trim() : document.title);
    player.img = thumb ? thumb.getAttribute('content') : '';
    player.osd = el('div', { id: 'ptv-osd' }, [
      el('div', { id: 'ptv-title', text: player.title }),
      el('div', { id: 'ptv-track' }, [el('div', { id: 'ptv-buf' }), el('div', { id: 'ptv-fill' })]),
      el('div', { id: 'ptv-times' }, [el('span', { id: 'ptv-now' }), el('span', { id: 'ptv-end' })]),
      el('div', { id: 'ptv-help', text: '◀ ▶ posun (podržením rychleji)   •   OK pauza   •   ▼ nabídka   •   Zpět ukončí film' })
    ]);
    player.center = el('div', { id: 'ptv-center' });
    document.body.appendChild(player.osd);
    document.body.appendChild(player.center);

    watchVideo();
    waitForVideo(0);
  }

  function waitForVideo(tries) {
    if (video()) {
      setInterval(tick, 500);
      window.addEventListener('pagehide', savePosition);
      // Web sám nabízí pokračování přihlášeným; vlastní dotaz jen když to neudělá.
      setTimeout(function () {
        if (!openDialog()) offerResume();
        else { note('web ukázal své okno u filmu'); setFocus($('#video-resume-yes') || candidates()[0]); }
      }, 700);
    } else if (tries < 24) {
      setTimeout(function () { waitForVideo(tries + 1); }, 250);
    } else {
      // Web místo filmu ukazuje vlastní sdělení (třeba limit bez předplatného).
      note('CHYBA: web u filmu neposkytl video');
      document.documentElement.classList.remove('ptv-player', 'ptv-lock');
      player.osd.classList.remove('on');
      startWeb();
      message('Web film nepřehrál, podívejte se na jeho sdělení');
    }
  }

  function offerResume() {
    var saved = load(HISTORY_KEY).filter(function (h) { return h.url === player.url; })[0];
    if (!saved || saved.pos < 60) { play(); return; }
    openMenu([['Film', [
      ['Pokračovat od ' + time(saved.pos), function () { player.startAt = saved.pos; play(); }],
      ['Od začátku', play]
    ]]]);
  }

  function play() {
    var p = vjs(), v = video();
    if (!v) return;
    if (!player.started) { player.started = true; useBestSource(); applyFit(); }
    var result = p ? p.play() : v.play();
    if (result && result.catch) {
      result.catch(function (e) {
        note('přehrání se nespustilo: ' + (e && e.name));
        if (!inAd() && v.paused) message('Stiskněte OK pro přehrání', true);
      });
    }
    message('');
    showOsd();
  }

  function pause() {
    var p = vjs(), v = video();
    if (p) p.pause(); else if (v) v.pause();
    savePosition();
    showOsd(true);
  }

  function togglePlay() {
    var v = video();
    if (!v) return;
    if (v.paused) play(); else pause();
  }

  function message(text, sticky) {
    clearTimeout(player.messageTimer);
    player.center.textContent = text;
    player.center.classList.toggle('on', !!text);
    if (text && !sticky) player.messageTimer = setTimeout(function () { message(''); }, 1500);
  }

  function showOsd(stay) {
    player.osd.classList.add('on');
    clearTimeout(player.hideTimer);
    if (!stay) player.hideTimer = setTimeout(function () {
      var v = video();
      if (v && !v.paused && player.target === null) player.osd.classList.remove('on');
    }, 4000);
    drawOsd();
  }

  function drawOsd() {
    var v = video(), d = duration();
    if (!v) return;
    var pos = player.target !== null ? player.target : v.currentTime;
    var buffered = 0;
    for (var i = 0; i < v.buffered.length; i++) {
      if (v.buffered.start(i) <= v.currentTime + 1) buffered = Math.max(buffered, v.buffered.end(i));
    }
    $('#ptv-fill').style.width = (d ? pos / d * 100 : 0) + '%';
    $('#ptv-buf').style.width = (d ? buffered / d * 100 : 0) + '%';
    $('#ptv-now').textContent = time(pos);
    $('#ptv-end').textContent = d ? time(d) : '';
  }

  function canSeek() {
    if (inAd()) { message('Během reklamy nelze posouvat'); return false; }
    if (!duration()) { message('Film se ještě načítá'); return false; }
    return true;
  }

  // Jednotlivé stisky posouvají o 10 s, držení nebo rychlé mačkání zrychluje.
  // Skutečný skok se provede až po uvolnění, aby se film nenačítal pořád dokola.
  function seekBy(direction) {
    if (!canSeek()) return;
    var now = Date.now();
    player.presses = now - player.lastPress < 700 ? player.presses + 1 : 1;
    player.lastPress = now;
    var step = player.presses <= 5 ? 10 : player.presses <= 15 ? 30 : player.presses <= 30 ? 60 : 180;
    var from = player.target !== null ? player.target : video().currentTime;
    seekTo(from + direction * step);
  }

  function seekTo(pos) {
    player.target = Math.max(0, Math.min(pos, duration() - 5));
    message((player.target < video().currentTime ? '◀◀ ' : '▶▶ ') + time(player.target), true);
    showOsd(true);
    clearTimeout(player.commitTimer);
    player.commitTimer = setTimeout(function () {
      var v = video();
      if (v) v.currentTime = player.target;
      player.target = null;
      message('');
      showOsd();
      savePosition();
    }, 700);
  }

  function savePosition() {
    var v = video(), d = duration();
    if (!v || !d || inAd() || player.startAt !== null || v.currentTime < 5) return;
    player.lastSave = Date.now();
    var list = load(HISTORY_KEY).filter(function (h) { return h.url !== player.url; });
    if (v.currentTime < d * 0.95) {
      list.unshift({ url: player.url, title: player.title, img: player.img, pos: Math.floor(v.currentTime), dur: Math.floor(d) });
    }
    store(HISTORY_KEY, list.slice(0, 30));
  }

  function tick() {
    var v = video();
    if (!v) return;
    var ad = inAd();
    if (ad !== player.ad) {
      if (ad || player.ad) note(ad ? 'začala reklama' : 'reklama skončila');
      player.ad = ad;
    }
    if (!ad && document.activeElement && document.activeElement.tagName === 'IFRAME') {
      // Po reklamě vrátíme ovládání z jejího rámce zpět filmu.
      document.activeElement.blur();
      window.focus();
    }
    if (!ad && player.startAt !== null && duration() && !v.paused) {
      v.currentTime = player.startAt;
      player.startAt = null;
    }
    if (player.osd.classList.contains('on')) drawOsd();
    if (!v.paused && Date.now() - player.lastSave > 10000) savePosition();
  }

  function closeMenu() {
    var menu = $('#ptv-menu');
    if (menu) menu.parentNode.removeChild(menu);
    setFocus(menu && mode === 'app' ? menu.__back : null);
  }

  // rows: [[název řádku, [[popisek, akce, vybráno], ...]], ...]
  function openMenu(rows) {
    var back = current;
    closeMenu();
    document.body.appendChild(el('div', { id: 'ptv-menu' }, rows.map(function (row) {
      return el('div', { 'class': 'ptv-row' }, [el('span', { text: row[0] })].concat(row[1].map(function (item) {
        return el('button', {
          'class': 'ptv-btn' + (item[2] ? ' ptv-on' : ''), text: item[0],
          onclick: function () { closeMenu(); item[1](); }
        });
      })));
    })));
    $('#ptv-menu').__back = back;
    setFocus($('#ptv-menu button'));
  }

  function openPlayerMenu() {
    var p = vjs(), v = video(), rows = [];
    if (!v) return;
    rows.push(['Film', [
      ['Od začátku', function () { if (canSeek()) seekTo(0); }],
      ['Ukončit film', leavePlayer]
    ]]);
    var sources = p && p.currentSources ? p.currentSources().filter(function (s) { return s.label; }) : [];
    if (sources.length > 1 && !inAd()) {
      rows.push(['Kvalita', sources.map(function (s) {
        return [s.label, function () { p.trigger('qualityRequested', s); }, s.src === p.currentSrc()];
      })]);
    }
    rows.push(['Obraz', FITS.map(function (f) { return [f[1], function () { setFit(f[0]); }, fitMode() === f[0]]; })]);
    var tracks = Array.prototype.slice.call(v.textTracks || []).filter(function (t) {
      return t.kind === 'subtitles' || t.kind === 'captions';
    });
    if (tracks.length) {
      var choose = function (selected) {
        tracks.forEach(function (t) { t.mode = t === selected ? 'showing' : 'disabled'; });
      };
      var any = tracks.some(function (t) { return t.mode === 'showing'; });
      rows.push(['Titulky', [['Vypnout', function () { choose(null); }, !any]].concat(tracks.map(function (t) {
        return [t.label || t.language || 'Titulky', function () { choose(t); }, t.mode === 'showing'];
      }))]);
    }
    openMenu(rows);
  }

  function leavePlayer() {
    savePosition();
    if (document.referrer.indexOf(location.origin) === 0 && history.length > 1) { showCover(); history.back(); }
    else go('/');
  }

  function playerKey(code) {
    if (code >= 48 && code <= 57) {
      if (canSeek()) seekTo(duration() * (code - 48) / 10);
      return true;
    }
    switch (code) {
      case KEY.LEFT: case KEY.REW: seekBy(-1); return true;
      case KEY.RIGHT: case KEY.FF: seekBy(1); return true;
      case KEY.UP: showOsd(); return true;
      case KEY.DOWN: openPlayerMenu(); return true;
      case KEY.OK:
        if (inAd()) {
          // Zaměří reklamu, aby šlo OK použít na její vlastní tlačítko.
          try { vjs().ima.getAdsManager().focus(); } catch (e) { /* bez tlačítka */ }
        } else togglePlay();
        return true;
      case KEY.PLAYPAUSE: togglePlay(); return true;
      case KEY.PLAY: play(); return true;
      case KEY.PAUSE: pause(); return true;
      case KEY.STOP: case KEY.BACK: case KEY.ESC: leavePlayer(); return true;
    }
    return false;
  }

  /* ---------- klávesy ovladače ---------- */

  function typingKey(code, input) {
    if (code === KEY.IME_CANCEL || code === KEY.BACK || code === KEY.ESC) { input.blur(); return true; }
    if (code === KEY.IME_DONE || code === KEY.OK) {
      input.blur();
      if (input.__submit) input.__submit();
      else { setFocus(input); move(KEY.DOWN); }
      return true;
    }
    if (code === KEY.UP || code === KEY.DOWN) { input.blur(); setFocus(input); move(code); return true; }
    return false; // písmena a pohyb kurzoru patří poli
  }

  function closeDialog(dialog) {
    var close = $('[data-dialog-close],.close-button', dialog);
    if (close) close.click();
    if (mode === 'player') { setFocus(null); if (!player.started) offerResume(); }
    else setTimeout(ensureFocus, 400);
  }

  function handle(code) {
    var active = document.activeElement;
    if (isTextInput(active)) return typingKey(code, active);

    var back = code === KEY.BACK || code === KEY.ESC;
    var dialog = openDialog();
    var menu = $('#ptv-menu');
    if (mode === 'player' && !dialog && !menu) return playerKey(code);

    if (code >= KEY.LEFT && code <= KEY.DOWN) { move(code); return true; }
    if (code === KEY.OK) { activate(); return true; }
    if (back) {
      if (dialog) closeDialog(dialog);
      else if (menu) { closeMenu(); if (mode === 'player' && !player.started) leavePlayer(); }
      else if (mode === 'app') appBack();
      else history.back();
      return true;
    }
    return false;
  }

  window.addEventListener('keydown', function (e) {
    if (!mode) return;
    if (handle(e.keyCode)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  // Zavaděč hledá novou verzi jednou od spuštění, jenže televize aplikaci při vypnutí jen uspí.
  // Po hodině proto značku smaže a zavaděč se na další stránce podívá znovu.
  function recheckVersion() {
    var last = +session('ptv-checked-at') || 0;
    if (last && Date.now() - last < 3600000) return;
    session('ptv-checked-at', String(Date.now()));
    if (last) session('ptv-checked', null);
  }

  /* ---------- start ---------- */

  function start() {
    document.head.appendChild(el('style', { text: CSS }));
    watchErrors();
    recheckVersion();
    note('verze ' + VERSION + ', stránka: ' + pageName() + ', ' + (signedIn() ? 'přihlášen' : 'nepřihlášen'));
    try {
      if ($('#video-wrap')) startPlayer();
      else if (session(WEB_KEY)) startWeb();
      else if (location.pathname === '/' || LISTS[location.pathname]) startApp(false);
      else if (/^\/hledej\//.test(location.pathname)) startApp(true);
      else startWeb();
    } finally { hideCover(); }
    window.addEventListener('popstate', function () { if (mode === 'app') { showCover(); location.reload(); } });
    window.addEventListener('pageshow', function (e) { if (e.persisted) hideCover(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
