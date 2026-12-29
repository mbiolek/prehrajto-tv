/*
 * Hledání z telefonu. Tuto službu spouští TizenBrew přímo v televizi (Node 4+, proto ES5).
 * Telefon ve stejné síti otevře http://IP-TELEVIZE:8199 a text nadiktuje klávesnicí.
 * Text se přijímá jen ve chvíli, kdy má televize otevřené okno hlasového hledání.
 */
(function () {
  'use strict';

  var http = require('http');
  var os = require('os');

  var PORT = 8199;
  var MAX_LENGTH = 200;
  var lastPoll = 0;
  var pending = '';

  var PAGE = '<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Hledat na televizi</title><style>' +
    'body{font:18px/1.45 system-ui,sans-serif;background:#14161a;color:#f2f2f2;margin:0;padding:24px;max-width:560px}' +
    'h1{font-size:24px;margin:0 0 8px}p{color:#c4c8cf}input,button{box-sizing:border-box;width:100%;font:inherit;font-size:20px;padding:14px;border:0;border-radius:8px;margin-top:12px}' +
    'button{background:#c62828;color:#fff;font-weight:600}#s{min-height:28px}</style></head><body>' +
    '<h1>Hledat na televizi</h1><p>Klepněte do pole, na klávesnici telefonu zvolte mikrofon a řekněte název filmu.</p>' +
    '<form id="f"><input id="q" maxlength="200" autocomplete="off" aria-label="Název filmu" placeholder="Název filmu" autofocus>' +
    '<button>Hledat na televizi</button></form><p id="s" role="status"></p><script>' +
    'var f=document.getElementById("f"),q=document.getElementById("q"),s=document.getElementById("s");' +
    'f.onsubmit=function(e){e.preventDefault();if(!q.value.trim())return;s.textContent="Odesílám…";' +
    'var x=new XMLHttpRequest();x.open("POST","/say");x.onload=function(){' +
    'if(x.status===200){s.textContent="Odesláno, televize hledá.";q.value=""}' +
    'else if(x.status===409)s.textContent="Na televizi nejdřív zvolte tlačítko Hlasem.";' +
    'else s.textContent="Odeslání se nepovedlo, zkuste to znovu."};' +
    'x.onerror=function(){s.textContent="Televize neodpovídá. Je zapnutá a ve stejné síti?"};x.send(q.value)}' +
    '</script></body></html>';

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

  var server = http.createServer(function (req, res) {
    var origin = req.headers.origin;

    // Čtení nadiktovaného textu: jen aplikace v televizi.
    if (req.url === '/tv' && req.method === 'GET') {
      if (!isLocal(req)) return reply(res, 403, 'text/plain', '');
      if (origin && /^https:\/\/([a-z0-9-]+\.)?(prehrajto\.cz|prehraj\.to)$/.test(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
      }
      // Text poslaný před otevřením okna už neplatí.
      if (Date.now() - lastPoll > 5000) pending = '';
      lastPoll = Date.now();
      reply(res, 200, 'application/json', JSON.stringify({ text: pending, addresses: addresses() }));
      pending = '';
      return;
    }

    if (req.url === '/say' && req.method === 'POST') {
      // Cizí weby otevřené v telefonu sem nesmějí nic posílat.
      if (origin !== 'http://' + req.headers.host) return reply(res, 403, 'text/plain', '');
      if (Date.now() - lastPoll > 5000) return reply(res, 409, 'text/plain', '');
      var chunks = [], size = 0;
      req.on('data', function (chunk) {
        size += chunk.length;
        if (size > MAX_LENGTH * 4) req.destroy(); else chunks.push(chunk);
      });
      req.on('end', function () {
        pending = Buffer.concat(chunks).toString('utf8').replace(/\s+/g, ' ').trim().slice(0, MAX_LENGTH);
        reply(res, 200, 'text/plain', 'ok');
      });
      return;
    }

    if (req.url === '/' && req.method === 'GET') return reply(res, 200, 'text/html', PAGE);
    reply(res, 404, 'text/plain', '');
  });

  server.on('error', function (e) { console.log('prehrajto-tv: ' + e.message); });
  server.listen(PORT, '0.0.0.0');
})();
