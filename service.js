/*
 * Hledání z telefonu. Tuto službu spouští TizenBrew přímo v televizi (Node 4+, proto ES5).
 * Telefon ve stejné síti otevře http://IP-TELEVIZE:8199 a text nadiktuje klávesnicí.
 * Text se přijímá jen ve chvíli, kdy má televize otevřené okno hlasového hledání.
 */
(function () {
  'use strict';

  var http = require('http');
  var os = require('os');
  var fs = require('fs');

  var PORT = 8199;
  var MAX_LENGTH = 200;
  var LOG_FILE = '/home/owner/share/prehrajto-tv.log';
  var LOG_SIZE = 200000; // znaků, starší záznamy se mažou
  var lastPoll = 0;
  var pending = '';
  var pendingKey = '';

  var PAGE = '<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Hledat na televizi</title><style>' +
    'body{font:18px/1.45 system-ui,sans-serif;background:#14161a;color:#f2f2f2;margin:0;padding:24px;max-width:560px}' +
    'h1{font-size:24px;margin:0 0 8px}p{color:#c4c8cf}input,button{box-sizing:border-box;width:100%;font:inherit;font-size:20px;padding:14px;border:0;border-radius:8px;margin-top:12px}' +
    'button{background:#ffb52e;color:#111;font-weight:600}#s{min-height:28px}</style></head><body>' +
    '<h1>Hledat na televizi</h1><p>Klepněte do pole, na klávesnici telefonu zvolte mikrofon a řekněte název filmu.</p>' +
    '<form id="f"><input id="q" maxlength="200" autocomplete="off" aria-label="Název filmu" placeholder="Název filmu" autofocus>' +
    '<button>Hledat na televizi</button></form><p id="s" role="status"></p>' +
    '<details style="margin:28px 0"><summary>Připojit plakáty a hodnocení (TMDB)</summary>' +
    '<p>1. Na <a href="https://www.themoviedb.org/signup" style="color:#ffb52e">themoviedb.org</a> si založte bezplatný účet.<br>' +
    '2. V nastavení účtu otevřete <a href="https://www.themoviedb.org/settings/api" style="color:#ffb52e">API</a> a požádejte o klíč pro osobní použití.<br>' +
    '3. Na televizi zvolte <b>Připojit plakáty</b>, klíč zkopírujte sem a odešlete.</p>' +
    '<form id="g"><input id="k" maxlength="400" autocomplete="off" aria-label="Klíč TMDB" placeholder="Klíč TMDB"><button>Poslat klíč do televize</button></form></details>' +
    '<p><a href="/log" style="color:#c4c8cf">Záznam činnosti</a></p><script>' +
    'var f=document.getElementById("f"),q=document.getElementById("q"),s=document.getElementById("s");' +
    'function send(i,url,ok,wait){if(!i.value.trim())return;s.textContent="Odesílám…";' +
    'var x=new XMLHttpRequest();x.open("POST",url);x.onload=function(){' +
    'if(x.status===200){s.textContent=ok;i.value=""}' +
    'else if(x.status===409)s.textContent=wait;' +
    'else if(x.status===400)s.textContent="Tohle nevypadá jako klíč. Zkopírujte ho prosím celý.";' +
    'else s.textContent="Odeslání se nepovedlo, zkuste to znovu."};' +
    'x.onerror=function(){s.textContent="Televize neodpovídá. Je zapnutá a ve stejné síti?"};x.send(i.value)}' +
    'f.onsubmit=function(e){e.preventDefault();send(q,"/say","Odesláno, televize hledá.","Na televizi nejdřív zvolte tlačítko Hlasem.")};' +
    'document.getElementById("g").onsubmit=function(e){e.preventDefault();send(document.getElementById("k"),"/key","Odesláno, výsledek uvidíte na televizi.","Na televizi nejdřív zvolte tlačítko Připojit plakáty.")};' +
    '</script></body></html>';

  // Záznam se drží v paměti a ukládá do souboru, aby přežil vypnutí televize.
  var log = '', logError = '';
  try { log = fs.readFileSync(LOG_FILE, 'utf8'); } catch (e) { /* první spuštění */ }

  function addLog(text) {
    log += text + '\n';
    var fits = log.length <= LOG_SIZE;
    if (!fits) log = log.slice(log.indexOf('\n', log.length - LOG_SIZE / 2) + 1);
    var done = function (e) { logError = e ? e.message : ''; };
    if (fits) fs.appendFile(LOG_FILE, text + '\n', done); else fs.writeFile(LOG_FILE, log, done);
  }

  function fromSite(origin) {
    return /^https:\/\/([a-z0-9-]+\.)?(prehrajto\.cz|prehraj\.to)$/.test(origin || '');
  }

  function readBody(req, limit, done) {
    var chunks = [], size = 0;
    req.on('data', function (chunk) {
      size += chunk.length;
      if (size > limit) req.destroy(); else chunks.push(chunk);
    });
    req.on('end', function () { done(Buffer.concat(chunks).toString('utf8')); });
  }

  function addresses() {
    var result = [], all = os.networkInterfaces();
    Object.keys(all).forEach(function (name) {
      all[name].forEach(function (a) {
        if ((a.family === 'IPv4' || a.family === 4) && !a.internal) result.push(a.address + ':' + PORT);
      });
    });
    return result;
  }

  function isLocal(req) {
    return /^(::ffff:)?127\.0\.0\.1$|^::1$/.test(req.socket.remoteAddress || '');
  }

  function reply(res, status, type, body) {
    res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
  }

  // Televize zavírá aplikace příkazem na vlastním portu 8001, stejně jako z ovládání v telefonu.
  function closeApp(done) {
    var hosts = ['127.0.0.1'].concat(addresses().map(function (a) { return a.split(':')[0]; })), finished = false, id;
    try { id = tizen.application.getAppInfo().packageId + '.TizenBrewStandalone'; } catch (e) { id = 'PrehrajTo1.TizenBrewStandalone'; }
    function finish(result) {
      if (finished) return;
      finished = true;
      addLog('ukončení přes televizi: ' + result);
      done(result);
    }
    function ask(i, before) {
      if (i >= hosts.length) { finish(before); return; }
      var answered = false;
      function next(result) { if (!answered) { answered = true; if (result === 'ok') finish(result); else ask(i + 1, result); } }
      var req = http.request({ host: hosts[i], port: 8001, method: 'DELETE', path: '/api/v2/applications/' + id }, function (res) {
        res.resume();
        next(res.statusCode === 200 ? 'ok' : 'odpověď ' + res.statusCode);
      });
      req.on('error', function (e) { next('chyba ' + e.code); });
      req.setTimeout(3000, function () { next('bez odpovědi'); req.abort(); });
      req.end();
    }
    ask(0, 'bez odpovědi');
  }

  var server = http.createServer(function (req, res) {
    var origin = req.headers.origin;

    // Čtení nadiktovaného textu: jen aplikace v televizi.
    if (req.url === '/tv' && req.method === 'GET') {
      if (!isLocal(req)) return reply(res, 403, 'text/plain', '');
      if (fromSite(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
      // Text poslaný před otevřením okna už neplatí.
      if (Date.now() - lastPoll > 5000) pending = pendingKey = '';
      lastPoll = Date.now();
      reply(res, 200, 'application/json', JSON.stringify({ text: pending, key: pendingKey, addresses: addresses() }));
      pending = pendingKey = '';
      return;
    }

    if ((req.url === '/say' || req.url === '/key') && req.method === 'POST') {
      // Cizí weby otevřené v telefonu sem nesmějí nic posílat.
      if (origin !== 'http://' + req.headers.host) return reply(res, 403, 'text/plain', '');
      if (Date.now() - lastPoll > 5000) return reply(res, 409, 'text/plain', '');
      readBody(req, MAX_LENGTH * 4, function (text) {
        if (req.url === '/key') {
          // Klíč se jen předá aplikaci, služba ho nikam neukládá ani nezapisuje.
          if (!/^[\w.-]{20,400}$/.test(text.trim())) return reply(res, 400, 'text/plain', '');
          pendingKey = text.trim();
          return reply(res, 200, 'text/plain', 'ok');
        }
        pending = text.replace(/\s+/g, ' ').trim().slice(0, MAX_LENGTH);
        reply(res, 200, 'text/plain', 'ok');
      });
      return;
    }

    // Stránka webu nesmí aplikaci zavřít sama, udělá to televize na pokyn služby.
    if (req.url === '/exit' && req.method === 'POST') {
      if (!isLocal(req) || !fromSite(origin)) return reply(res, 403, 'text/plain', '');
      closeApp(function (result) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        reply(res, result === 'ok' ? 200 : 502, 'text/plain', result);
      });
      return;
    }

    // Zapisuje jen aplikace v televizi, číst jde i z telefonu a počítače.
    if (req.url === '/log' && req.method === 'POST') {
      if (!isLocal(req) || !fromSite(origin)) return reply(res, 403, 'text/plain', '');
      readBody(req, 60000, function (text) {
        addLog(text.replace(/[^\S\n]+/g, ' ').trim());
        res.setHeader('Access-Control-Allow-Origin', origin);
        reply(res, 200, 'text/plain', 'ok');
      });
      return;
    }
    if (req.url === '/log' && req.method === 'GET') {
      return reply(res, 200, 'text/plain', 'Záznam činnosti Přehraj.to TV, nejnovější nahoře' +
        (logError ? '\n(Soubor nejde uložit, záznam zmizí po vypnutí: ' + logError + ')' : '') +
        '\n\n' + (log.trim().split('\n').reverse().join('\n') || 'Zatím prázdný.'));
    }

    if (req.url === '/' && req.method === 'GET') return reply(res, 200, 'text/html', PAGE);
    reply(res, 404, 'text/plain', '');
  });

  server.on('error', function (e) { console.log('prehrajto-tv: ' + e.message); });
  server.listen(PORT, '0.0.0.0', function () {
    addLog('--- služba spuštěna, Node ' + process.version + ' ---');
  });
})();
