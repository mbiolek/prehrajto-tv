/*
 * Zavaděč. TizenBrew vkládá do stránek webu tento soubor, samotná aplikace je v app.js.
 * jsDelivr drží starou podobu souboru i půl dne. Proto se na GitHubu zjistí poslední
 * verze a app.js se stáhne z adresy, která patří jen jí. Mezi spuštěními zůstává uložená.
 */
(function () {
  'use strict';

  if (window.top !== window) return;
  if (!/(^|\.)(prehrajto\.cz|prehraj\.to)$/.test(location.hostname)) return;
  if (window.__ptvLoader) return;
  window.__ptvLoader = true;

  var CODE_KEY = 'ptv-code';
  var CHECKED_KEY = 'ptv-checked';
  var CDN = 'https://cdn.jsdelivr.net/gh/mbiolek/prehrajto-tv';
  var LATEST = 'https://api.github.com/repos/mbiolek/prehrajto-tv/commits/main';

  function run(code) {
    try { (0, eval)(code); return true; } catch (e) { return false; }
  }

  function text(url, headers) {
    return fetch(url, headers ? { headers: headers } : {}).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    });
  }

  var saved = null, running = false, checked = null;
  try { saved = JSON.parse(localStorage.getItem(CODE_KEY)); } catch (e) { /* poškozený záznam */ }
  try { checked = sessionStorage.getItem(CHECKED_KEY); } catch (e) { /* nedostupné úložiště */ }
  if (saved && saved.code) running = run(saved.code);
  // Stačí jedna kontrola za spuštění. Nová verze naběhne při přechodu na další stránku.
  if (running && checked) return;

  text(LATEST, { Accept: 'application/vnd.github.sha' }).then(function (version) {
    version = version.trim();
    if (!/^[0-9a-f]{40}$/.test(version)) throw new Error('verze');
    if (running && saved.version === version) return null;
    return text(CDN + '@' + version + '/app.js').then(function (code) {
      localStorage.setItem(CODE_KEY, JSON.stringify({ version: version, code: code }));
      return code;
    });
  }).then(function (code) {
    try { sessionStorage.setItem(CHECKED_KEY, '1'); } catch (e) { /* nevadí */ }
    if (code && !running) running = run(code);
  }).catch(function (e) {
    // Chybu odešle aplikace se svým záznamem činnosti.
    try {
      var log = JSON.parse(localStorage.getItem('ptv-log')) || [];
      log.push(new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC  CHYBA kontroly nové verze: ' + e.message);
      localStorage.setItem('ptv-log', JSON.stringify(log.slice(-100)));
    } catch (x) { /* bez záznamu */ }
    if (!running) text(CDN + '/app.js').then(run);
  });
})();
