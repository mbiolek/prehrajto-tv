/*
 * Přehraj.to TV - neoficiální ovládání webu Přehraj.to dálkovým ovladačem.
 * TizenBrew tento soubor vkládá do stránek webu. Televize z roku 2019 má starý
 * prohlížeč, proto je kód záměrně psaný v ES5 a CSS bez novějších vlastností.
 */
(function () {
  'use strict';

  if (window.top !== window) return;
  if (!/(^|\.)(prehrajto\.cz|prehraj\.to)$/.test(location.hostname)) return;
  if (window.__ptv) return;
  window.__ptv = true;

  var KEY = {
    LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, ESC: 27, BACK: 10009,
    PLAY: 415, PAUSE: 19, PLAYPAUSE: 10252, STOP: 413, REW: 412, FF: 417,
    IME_DONE: 65376, IME_CANCEL: 65385
  };
  var HISTORY_KEY = 'ptv-history';
  var SEARCH_KEY = 'ptv-searches';
  var WEB_KEY = 'ptv-web';
  var LOG_KEY = 'ptv-log';
  var VERSION = '0.3.0'; // stejná jako v package.json
  var VOICE_URL = 'http://127.0.0.1:8199/tv';
  var LOG_URL = 'http://127.0.0.1:8199/log';
  // Stránky webu, které umíme ukázat jako TV mřížku.
  var LISTS = {
    '/nejsledovanejsi-online-videa': 'Právě sledované uživateli',
    '/profil/prehrana-videa': 'Historie přehrávání',
    '/oblibena-videa': 'Oblíbená videa'
  };

  var CSS = [
    '.ptv-focus{outline:.3vw solid #ff3b3b!important;outline-offset:.15vw!important}',
    'html.ptv-lock,html.ptv-lock body{overflow:hidden!important}',
    '#ptv-app{position:fixed;top:0;left:0;right:0;bottom:0;z-index:100000;background:#14161a;color:#f2f2f2;overflow:hidden;font-family:"Open Sans",Arial,sans-serif;font-size:1.5vw;line-height:1.35}',
    '#ptv-app *{box-sizing:border-box}',
    '#ptv-head{display:flex;align-items:center;padding:1.6vw 2.5vw;height:7.5vw}',
    '#ptv-body{position:absolute;top:7.5vw;left:0;right:0;bottom:0;overflow-y:auto;padding:.6vw 2.5vw 4vw}',
    '#ptv-body::-webkit-scrollbar{display:none}',
    '.ptv-btn{display:inline-block;background:#2a2e36;color:#f2f2f2;border:0;border-radius:.5vw;padding:.8vw 1.5vw;margin:0 1vw 0 0;font-size:1.5vw;line-height:1.35;font-family:inherit;text-decoration:none;cursor:pointer;white-space:nowrap}',
    '.ptv-btn.ptv-focus{background:#c62828;color:#fff}',
    '#ptv-q{flex:1;min-width:0;height:3.8vw;margin:0 1vw 0 0;padding:0 1.4vw;border:0;border-radius:.5vw;background:#fff;color:#111;font-size:1.7vw}',
    '.ptv-h{font-size:1.9vw;font-weight:600;margin:1.2vw 0 1vw;color:#f2f2f2}',
    '.ptv-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-gap:1.8vw}',
    '.ptv-card{display:block;color:#f2f2f2;text-decoration:none;background:#20242b;border-radius:.5vw;overflow:hidden;cursor:pointer}',
    '.ptv-card.ptv-focus{background:#3a1f22}',
    '.ptv-img{position:relative;padding-top:56.25%;background:#000 center/cover no-repeat}',
    '.ptv-tag{position:absolute;bottom:.4vw;background:rgba(0,0,0,.8);border-radius:.3vw;padding:.1vw .5vw;font-size:1.15vw}',
    '.ptv-bar{position:absolute;left:0;bottom:0;height:.45vw;background:#ff3b3b}',
    '.ptv-t{height:4.9vw;padding:.5vw .7vw;overflow:hidden;font-size:1.35vw;word-wrap:break-word}',
    '.ptv-more{display:flex;align-items:center;justify-content:center;min-height:10vw;font-size:1.7vw}',
    '.ptv-chips .ptv-btn{margin-bottom:1vw}',
    '.ptv-hint{color:#a9afb9;font-size:1.3vw;margin:1.5vw 0}',
    '#ptv-exitweb{position:fixed;left:1vw;bottom:1vw;z-index:99990;margin:0;box-shadow:0 0 1vw rgba(0,0,0,.6)}',
    /* Dialogy webu (přihlášení, limit přehrávání...) musí být nad naší vrstvou. */
    '.reveal-overlay,.dialog-overlay{z-index:100010!important}',
    '.dialog:not(.hidden){z-index:100011!important;zoom:1.5}',
    /* Přehrávač přes celou obrazovku. */
    'html.ptv-player #video-wrap{position:fixed!important;top:0!important;left:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;margin:0!important;z-index:99999!important;background:#000!important}',
    'html.ptv-player #video-wrap .video-js,html.ptv-player #video-wrap .jwplayer{width:100%!important;height:100%!important;max-width:none!important;padding:0!important;margin:0!important}',
    'html.ptv-player #video-wrap .vjs-control-bar,html.ptv-player #video-wrap .vjs-big-play-button{display:none!important}',
    '#ptv-osd{position:fixed;left:0;right:0;bottom:0;z-index:100001;padding:5vw 4vw 2.2vw;color:#fff;font-family:"Open Sans",Arial,sans-serif;font-size:1.6vw;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.88));opacity:0;transition:opacity .2s}',
    '#ptv-osd.on{opacity:1}',
    '#ptv-title{font-size:2vw;margin-bottom:1vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ptv-track{position:relative;height:.8vw;background:rgba(255,255,255,.28);border-radius:.4vw}',
    '#ptv-buf,#ptv-fill{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:.4vw}',
    '#ptv-buf{background:rgba(255,255,255,.3)}#ptv-fill{background:#ff3b3b}',
    '#ptv-times{display:flex;justify-content:space-between;margin-top:.7vw}',
    '#ptv-help{color:#c4c8cf;font-size:1.2vw;margin-top:.5vw}',
    '#ptv-center{position:fixed;top:42%;left:50%;transform:translate(-50%,-50%);z-index:100001;background:rgba(0,0,0,.78);color:#fff;border-radius:.8vw;padding:1.2vw 2.4vw;font:600 2.8vw "Open Sans",Arial,sans-serif;text-align:center;display:none}',
    '#ptv-center.on{display:block}',
    '#ptv-menu{position:fixed;left:0;right:0;bottom:0;z-index:100003;background:rgba(18,20,24,.96);color:#fff;padding:1.8vw 4vw 2.4vw;font-family:"Open Sans",Arial,sans-serif;font-size:1.5vw}',
    '.ptv-say{font-size:1.8vw;line-height:1.6;margin-bottom:1.2vw}.ptv-say b{color:#ff8a80;font-size:2.4vw}',
    '.ptv-row{margin-top:.9vw}.ptv-row>span{display:inline-block;width:9vw;color:#c4c8cf}',
    '.ptv-on{box-shadow:inset 0 -.3vw 0 #ff3b3b}'
  ].join('\n');

  /* ---------- pomocné funkce ---------- */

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

  function note(text) {
    var d = new Date();
    function two(n) { return (n < 10 ? '0' : '') + n; }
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
    return openDialog() || $('#ptv-menu') || (mode === 'app' ? $('#ptv-app') : document.body);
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
      node.scrollIntoView({ block: 'center', inline: 'nearest' });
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
    location.href = '/hledej/' + encodeURIComponent(query);
  }

  function card(item) {
    var image = el('div', { 'class': 'ptv-img' });
    if (item.img) image.style.backgroundImage = 'url("' + item.img.replace(/["\\]/g, '') + '")';
    if (item.left) image.appendChild(el('span', { 'class': 'ptv-tag', style: 'left:.4vw', text: item.left }));
    if (item.right) image.appendChild(el('span', { 'class': 'ptv-tag', style: 'right:.4vw', text: item.right }));
    if (item.progress) image.appendChild(el('div', { 'class': 'ptv-bar', style: 'width:' + item.progress + '%' }));
    return el('a', { 'class': 'ptv-card', href: item.url }, [image, el('div', { 'class': 'ptv-t', text: item.title })]);
  }

  function readCards(doc) {
    var watched = {};
    load(HISTORY_KEY).forEach(function (h) { watched[h.url] = Math.round(h.pos / h.dur * 100); });
    return $all('a.video--link', doc).map(function (a) {
      var img = $('img.thumb', a), length = $('.video__tag--time', a), size = $('.video__tag--size', a);
      var bytes = size ? size.textContent : (a.textContent.match(/\d+(?:[.,]\d+)?\s*[MG]B/) || [''])[0];
      return card({
        url: a.getAttribute('href'),
        title: a.getAttribute('title') || a.textContent.trim(),
        img: img && img.getAttribute('src'),
        left: length && length.textContent.trim(),
        right: bytes.trim(),
        progress: watched[a.getAttribute('href')]
      });
    });
  }

  function nextPage(doc) {
    var a = $('a.pagination-item[rel=next]', doc);
    return a && a.getAttribute('href');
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

  // Na úvodní obrazovku načte prvních osm videí z dané stránky webu.
  function addSection(body, url) {
    var box = el('div', {}, [el('div', { 'class': 'ptv-h', text: LISTS[url] }), el('div', { 'class': 'ptv-hint', text: 'Načítám…' })]);
    body.appendChild(box);
    fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (html) {
      var cards = readCards(new DOMParser().parseFromString(html, 'text/html'));
      note(LISTS[url] + ': ' + cards.length + ' filmů');
      if (!cards.length) { box.lastChild.textContent = 'Zatím tu nic není.'; return; }
      box.removeChild(box.lastChild);
      box.appendChild(el('div', { 'class': 'ptv-grid' }, cards.slice(0, 8)));
      box.appendChild(el('a', { 'class': 'ptv-btn', style: 'margin-top:1.4vw', href: url, text: 'Zobrazit vše' }));
      // Po návratu z filmu znovu označí poslední vybraný, pokud uživatel mezitím nikam nepřešel.
      var last = session('ptv-last');
      if (current === body.__firstFocus) {
        var match = cards.slice(0, 8).filter(function (c) { return c.getAttribute('href') === last; })[0];
        if (match) setFocus(match);
      }
    }).catch(function (e) {
      note('CHYBA načtení, ' + LISTS[url] + ': ' + e.message);
      box.lastChild.textContent = 'Nepodařilo se načíst.';
    });
  }

  function buildHome(body) {
    var watched = load(HISTORY_KEY);
    if (watched.length) {
      body.appendChild(el('div', { 'class': 'ptv-h', text: 'Pokračovat ve sledování' }));
      body.appendChild(el('div', { 'class': 'ptv-grid' }, watched.slice(0, 4).map(function (h) {
        return card({
          url: h.url, title: h.title, img: h.img,
          left: time(h.pos) + ' / ' + time(h.dur),
          progress: Math.round(h.pos / h.dur * 100)
        });
      })));
    }
    var searches = load(SEARCH_KEY);
    if (searches.length) {
      body.appendChild(el('div', { 'class': 'ptv-h', text: 'Poslední hledání' }));
      body.appendChild(el('div', { 'class': 'ptv-chips' }, searches.map(function (q) {
        return el('button', { 'class': 'ptv-btn', text: q, onclick: function () { search(q); } });
      })));
    }
    if (signedIn()) {
      addSection(body, '/nejsledovanejsi-online-videa');
      addSection(body, '/profil/prehrana-videa');
    } else {
      body.appendChild(el('div', { 'class': 'ptv-hint', text: 'Po přihlášení tu uvidíte historii přehrávání a videa, která právě sledují ostatní.' }));
    }
    if (!watched.length && !searches.length) {
      body.appendChild(el('div', { 'class': 'ptv-hint', text: 'Stiskněte OK na poli nahoře a napište název filmu.' }));
    }
  }

  // Odkaz na přihlášení zůstává ve stránce skrytý i po přihlášení,
  // proto se nejdřív ptáme, jestli web nabízí účet.
  function signedIn() { return !!$('a[href="/profil"]'); }
  function loginLink() { return signedIn() ? null : $('a[data-dialog-open="login"]'); }

  // Televize aplikacím nedává volný přepis řeči, proto se diktuje do telefonu (viz service.js).
  function openVoice() {
    openMenu([['', [['Zavřít', function () {}]]]]);
    var menu = $('#ptv-menu');
    var info = el('div', { 'class': 'ptv-say', text: 'Připravuji…' });
    var shown = '';
    menu.insertBefore(info, menu.firstChild);

    (function poll() {
      if (!document.contains(menu)) return;
      fetch(VOICE_URL).then(function (r) { return r.json(); }).then(function (data) {
        if (!document.contains(menu)) return;
        if (data.text) { note('hledání z telefonu přijato'); closeMenu(); search(data.text); return; }
        var address = data.addresses.join(' nebo ');
        if (address !== shown) {
          shown = address;
          info.textContent = 'V telefonu na stejné Wi-Fi otevřete ';
          info.appendChild(el('b', { text: address || '(televize není v síti)' }));
          info.appendChild(document.createTextNode(' , klepněte na mikrofon na klávesnici a řekněte název filmu.'));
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
    else location.href = '/profil';
  }

  function startApp(isSearch) {
    mode = 'app';
    document.documentElement.classList.add('ptv-lock');
    var input = el('input', { id: 'ptv-q', type: 'text', placeholder: 'Hledat film nebo seriál', autocomplete: 'off' });
    if (isSearch) {
      try { input.value = decodeURIComponent(location.pathname.split('/')[2] || ''); } catch (e) { /* neplatná adresa */ }
    }
    input.__submit = function () { search(input.value); };

    var head = el('div', { id: 'ptv-head' }, [
      location.pathname !== '/' ? el('a', { 'class': 'ptv-btn', href: '/', text: 'Domů' }) : null,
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
    document.body.appendChild(el('div', { id: 'ptv-app' }, [head, body]));
    var list = LISTS[location.pathname];
    if (list) body.appendChild(el('div', { 'class': 'ptv-h', text: list }));
    if (isSearch || list) buildGrid(body); else buildHome(body);
    if (isSearch || list) note('zobrazeno filmů: ' + $all('a.ptv-card', body).length);

    var last = session('ptv-last');
    var cards = $all('a.ptv-card', body);
    setFocus(cards.filter(function (c) { return c.getAttribute('href') === last; })[0] || cards[0] || input);
    body.__firstFocus = current;
    body.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.ptv-card');
      if (a) session('ptv-last', a.getAttribute('href'));
    });
  }

  function appBack() {
    // Ze seznamu filmů vede Zpět nejdřív rovnou k hledání, teprve z lišty dál.
    if (current && current.closest('#ptv-body')) {
      leftAt = current;
      setFocus($('#ptv-q'));
      return;
    }
    if (location.pathname !== '/') { location.href = '/'; return; }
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
        location.href = '/';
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
    player.started = true;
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
    if (document.referrer.indexOf(location.origin) === 0 && history.length > 1) history.back();
    else location.href = '/';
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

  /* ---------- start ---------- */

  function start() {
    document.head.appendChild(el('style', { text: CSS }));
    watchErrors();
    note('verze ' + VERSION + ', stránka: ' + pageName() + ', ' + (signedIn() ? 'přihlášen' : 'nepřihlášen'));
    if ($('#video-wrap')) startPlayer();
    else if (session(WEB_KEY)) startWeb();
    else if (location.pathname === '/' || LISTS[location.pathname]) startApp(false);
    else if (/^\/hledej\//.test(location.pathname)) startApp(true);
    else startWeb();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
